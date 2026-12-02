import { desc } from 'drizzle-orm'
import { db } from './db'
import * as t from './db/schema'
import type { Dossier, Panneau, Paiement, Infraction, StatCommune } from './types'

type DossierRow = typeof t.dossiers.$inferSelect
type PanneauRow = typeof t.panneaux.$inferSelect
type PaiementRow = typeof t.paiements.$inferSelect
type InfractionRow = typeof t.infractions.$inferSelect

export function toDossier({ createdAt, agent, responsable, ...r }: DossierRow): Dossier {
  return { ...r, agent: agent ?? undefined, responsable: responsable ?? undefined }
}

export function toPanneau({ createdAt, dossierId, ...r }: PanneauRow): Panneau {
  return { ...r, dossierId: dossierId ?? '' }
}

export function toPaiement({ createdAt, ...r }: PaiementRow): Paiement {
  return r
}

export function toInfraction({ createdAt, panneauId, photo, ...r }: InfractionRow): Infraction {
  return { ...r, panneauId: panneauId ?? undefined, photo: photo ?? undefined }
}

export async function getDossiers(): Promise<Dossier[]> {
  const rows = await db.select().from(t.dossiers).orderBy(desc(t.dossiers.createdAt))
  return rows.map(toDossier)
}

export async function getPanneaux(): Promise<Panneau[]> {
  const rows = await db.select().from(t.panneaux).orderBy(desc(t.panneaux.createdAt))
  return rows.map(toPanneau)
}

export async function getPaiements(): Promise<Paiement[]> {
  const rows = await db.select().from(t.paiements).orderBy(desc(t.paiements.createdAt))
  return rows.map(toPaiement)
}

export async function getInfractions(): Promise<Infraction[]> {
  const rows = await db.select().from(t.infractions).orderBy(desc(t.infractions.createdAt))
  return rows.map(toInfraction)
}

/** Agrège panneaux, revenus encaissés et infractions par commune. */
export function computeStatsParCommune(
  dossiers: Dossier[],
  panneaux: Panneau[],
  paiements: Paiement[],
  infractions: Infraction[]
): StatCommune[] {
  const map = new Map<string, StatCommune>()
  const get = (commune: string) => {
    if (!map.has(commune)) map.set(commune, { commune, panneaux: 0, revenus: 0, infractions: 0 })
    return map.get(commune)!
  }
  const communeByDossier = new Map(dossiers.map((d) => [d.id, d.commune]))

  for (const p of panneaux) get(p.commune).panneaux++
  for (const i of infractions) get(i.commune).infractions++
  for (const p of paiements) {
    const commune = communeByDossier.get(p.dossierId)
    if (commune && p.status === 'paye') get(commune).revenus += p.montant
  }
  return [...map.values()].sort((a, b) => b.revenus - a.revenus || b.panneaux - a.panneaux)
}
