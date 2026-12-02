'use server'

import { revalidatePath } from 'next/cache'
import { eq, like, desc } from 'drizzle-orm'
import { ZodError } from 'zod'
import { db } from './db'
import * as t from './db/schema'
import { toDossier, toPanneau, toPaiement, toInfraction } from './data'
import { logAudit, type AuditEntry } from './audit'
import { todayKinshasa, yearKinshasa } from './datetime'
import { PermissionError, requirePermission } from './profile-server'
import type { Permission, ProfileId } from './profiles'
import {
  dossierSchema,
  formatZodError,
  infractionSchema,
  paiementSchema,
  paiementUpdateSchema,
  panneauSchema
} from './validation'
import type { Dossier, DossierStatus, Panneau, Paiement, Infraction } from './types'

type Result<T> = { ok: true; data: T } | { ok: false; error: string }

function refresh() {
  // Les données apparaissent sur plusieurs pages (tableau de bord, stats...)
  revalidatePath('/', 'layout')
}

/**
 * Exécute une opération d'écriture :
 * vérifie la permission du profil, valide, exécute, journalise, rafraîchit.
 */
async function run<T>(
  permission: Permission,
  fn: (profile: ProfileId) => Promise<{ data: T; audit: AuditEntry }>
): Promise<Result<T>> {
  try {
    const profile = await requirePermission(permission)
    const { data, audit } = await fn(profile)
    await logAudit(profile, audit)
    refresh()
    return { ok: true, data }
  } catch (e) {
    if (e instanceof ZodError) return { ok: false, error: formatZodError(e) }
    if (e instanceof PermissionError) return { ok: false, error: e.message }
    console.error(e)
    return { ok: false, error: e instanceof Error ? e.message : 'Erreur inconnue' }
  }
}

function notFound(): never {
  throw new Error('Enregistrement introuvable')
}

/* ----------------------------- Dossiers ----------------------------- */

export type DossierInput = Omit<Dossier, 'id' | 'numero' | 'dateCreation' | 'dateModification'>

async function nextNumero() {
  const prefix = `ARGPK-${yearKinshasa()}-`
  const [last] = await db
    .select({ numero: t.dossiers.numero })
    .from(t.dossiers)
    .where(like(t.dossiers.numero, `${prefix}%`))
    .orderBy(desc(t.dossiers.numero))
    .limit(1)
  const n = last ? Number(last.numero.slice(prefix.length)) + 1 : 1
  return `${prefix}${String(n).padStart(4, '0')}`
}

async function findDossier(id: string) {
  const [row] = await db.select().from(t.dossiers).where(eq(t.dossiers.id, id))
  return row ?? notFound()
}

export async function createDossier(input: DossierInput) {
  return run('dossiers.ecrire', async () => {
    const values = dossierSchema.parse(input)
    const [row] = await db
      .insert(t.dossiers)
      .values({ ...values, numero: await nextNumero() })
      .returning()
    const data = toDossier(row)
    return {
      data,
      audit: { action: 'creation', entite: 'dossier', entiteId: data.id, libelle: data.numero, apres: data, statut: { ancien: null, nouveau: data.status } }
    }
  })
}

export async function updateDossier(id: string, input: Partial<DossierInput>) {
  return run('dossiers.ecrire', async () => {
    const values = dossierSchema.partial().parse(input)
    const before = await findDossier(id)
    const [row] = await db
      .update(t.dossiers)
      .set({ ...values, dateModification: todayKinshasa() })
      .where(eq(t.dossiers.id, id))
      .returning()
    const data = row ? toDossier(row) : notFound()
    return {
      data,
      audit: {
        action: 'modification',
        entite: 'dossier',
        entiteId: id,
        libelle: data.numero,
        avant: toDossier(before),
        apres: data,
        statut: { ancien: before.status, nouveau: data.status }
      }
    }
  })
}

export async function setDossierStatus(id: string, status: DossierStatus, agent?: string) {
  // Accepter ou refuser relève de la décision ; les autres statuts de l'instruction.
  const permission: Permission = status === 'accepte' || status === 'refuse' ? 'dossiers.decider' : 'dossiers.ecrire'
  return run(permission, async () => {
    const before = await findDossier(id)
    const [row] = await db
      .update(t.dossiers)
      .set({ status, ...(agent ? { agent } : {}), dateModification: todayKinshasa() })
      .where(eq(t.dossiers.id, id))
      .returning()
    const data = row ? toDossier(row) : notFound()
    return {
      data,
      audit: { action: 'statut', entite: 'dossier', entiteId: id, libelle: data.numero, statut: { ancien: before.status, nouveau: status } }
    }
  })
}

export async function deleteDossier(id: string) {
  return run('supprimer', async () => {
    const [row] = await db.delete(t.dossiers).where(eq(t.dossiers.id, id)).returning()
    const data = row ? toDossier(row) : notFound()
    return { data, audit: { action: 'suppression', entite: 'dossier', entiteId: id, libelle: data.numero, avant: data } }
  })
}

/* ----------------------------- Panneaux ----------------------------- */

export type PanneauInput = Omit<Panneau, 'id' | 'dossierId'> & { dossierId?: string }

const panneauLibelle = (p: Panneau) => p.qrCode || `${p.localisation} (${p.commune})`

export async function createPanneau(input: PanneauInput) {
  return run('panneaux.ecrire', async () => {
    const values = panneauSchema.parse(input)
    const [row] = await db
      .insert(t.panneaux)
      .values({ ...values, dossierId: values.dossierId || null })
      .returning()
    const data = toPanneau(row)
    return {
      data,
      audit: { action: 'creation', entite: 'panneau', entiteId: data.id, libelle: panneauLibelle(data), apres: data, statut: { ancien: null, nouveau: data.status } }
    }
  })
}

export async function updatePanneau(id: string, input: Partial<PanneauInput>) {
  return run('panneaux.ecrire', async () => {
    const parsed = panneauSchema.partial().parse(input)
    const values = 'dossierId' in input ? { ...parsed, dossierId: parsed.dossierId || null } : parsed
    const [before] = await db.select().from(t.panneaux).where(eq(t.panneaux.id, id))
    if (!before) notFound()
    const [row] = await db.update(t.panneaux).set(values).where(eq(t.panneaux.id, id)).returning()
    const data = row ? toPanneau(row) : notFound()
    return {
      data,
      audit: {
        action: 'modification',
        entite: 'panneau',
        entiteId: id,
        libelle: panneauLibelle(data),
        avant: toPanneau(before),
        apres: data,
        statut: { ancien: before.status, nouveau: data.status }
      }
    }
  })
}

export async function deletePanneau(id: string) {
  return run('supprimer', async () => {
    const [row] = await db.delete(t.panneaux).where(eq(t.panneaux.id, id)).returning()
    const data = row ? toPanneau(row) : notFound()
    return { data, audit: { action: 'suppression', entite: 'panneau', entiteId: id, libelle: panneauLibelle(data), avant: data } }
  })
}

/* ----------------------------- Paiements ---------------------------- */

export type PaiementInput = Pick<Paiement, 'dossierId' | 'montant' | 'methode'>

function generateReference(methode: Paiement['methode']) {
  const prefix = methode === 'mobile_money' ? 'MM' : methode === 'carte' ? 'CB' : 'VIR'
  const rand = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')
  return `${prefix}-${yearKinshasa()}-${rand}`
}

export async function createPaiement(input: PaiementInput) {
  return run('paiements.ecrire', async () => {
    const values = paiementSchema.parse(input)
    const [dossier] = await db.select().from(t.dossiers).where(eq(t.dossiers.id, values.dossierId))
    if (!dossier) throw new Error('Dossier introuvable')
    const [row] = await db
      .insert(t.paiements)
      .values({
        dossierId: dossier.id,
        numero: dossier.numero,
        montant: values.montant || dossier.montant,
        methode: values.methode,
        status: 'en_attente',
        reference: generateReference(values.methode)
      })
      .returning()
    const data = toPaiement(row)
    return {
      data,
      audit: { action: 'creation', entite: 'paiement', entiteId: data.id, libelle: data.reference, apres: data, statut: { ancien: null, nouveau: data.status } }
    }
  })
}

export async function updatePaiement(
  id: string,
  input: Partial<Pick<Paiement, 'montant' | 'methode' | 'status'>>
) {
  return run('paiements.ecrire', async () => {
    const values = paiementUpdateSchema.parse(input)
    const [before] = await db.select().from(t.paiements).where(eq(t.paiements.id, id))
    if (!before) notFound()
    const [row] = await db.update(t.paiements).set(values).where(eq(t.paiements.id, id)).returning()
    const data = row ? toPaiement(row) : notFound()
    return {
      data,
      audit: {
        action: values.status && values.status !== before.status ? 'statut' : 'modification',
        entite: 'paiement',
        entiteId: id,
        libelle: data.reference,
        avant: toPaiement(before),
        apres: data,
        statut: { ancien: before.status, nouveau: data.status }
      }
    }
  })
}

export async function deletePaiement(id: string) {
  return run('supprimer', async () => {
    const [row] = await db.delete(t.paiements).where(eq(t.paiements.id, id)).returning()
    const data = row ? toPaiement(row) : notFound()
    return { data, audit: { action: 'suppression', entite: 'paiement', entiteId: id, libelle: data.reference, avant: data } }
  })
}

/* ---------------------------- Infractions --------------------------- */

export type InfractionInput = Omit<Infraction, 'id' | 'dateConstat' | 'status'> &
  Partial<Pick<Infraction, 'dateConstat' | 'status'>>

const infractionLibelle = (i: Infraction) => `${i.localisation} (${i.commune})`

export async function createInfraction(input: InfractionInput) {
  return run('infractions.ecrire', async () => {
    const values = infractionSchema.parse(input)
    const [row] = await db
      .insert(t.infractions)
      .values({ ...values, panneauId: values.panneauId || null, dateConstat: values.dateConstat ?? todayKinshasa() })
      .returning()
    const data = toInfraction(row)
    return {
      data,
      audit: { action: 'creation', entite: 'infraction', entiteId: data.id, libelle: infractionLibelle(data), apres: data, statut: { ancien: null, nouveau: data.status } }
    }
  })
}

export async function updateInfraction(id: string, input: Partial<InfractionInput>) {
  return run('infractions.ecrire', async () => {
    const values = infractionSchema.partial().parse(input)
    const [before] = await db.select().from(t.infractions).where(eq(t.infractions.id, id))
    if (!before) notFound()
    const [row] = await db
      .update(t.infractions)
      .set(values)
      .where(eq(t.infractions.id, id))
      .returning()
    const data = row ? toInfraction(row) : notFound()
    return {
      data,
      audit: {
        action: values.status && values.status !== before.status ? 'statut' : 'modification',
        entite: 'infraction',
        entiteId: id,
        libelle: infractionLibelle(data),
        avant: toInfraction(before),
        apres: data,
        statut: { ancien: before.status, nouveau: data.status }
      }
    }
  })
}

export async function deleteInfraction(id: string) {
  return run('supprimer', async () => {
    const [row] = await db.delete(t.infractions).where(eq(t.infractions.id, id)).returning()
    const data = row ? toInfraction(row) : notFound()
    return { data, audit: { action: 'suppression', entite: 'infraction', entiteId: id, libelle: infractionLibelle(data), avant: data } }
  })
}
