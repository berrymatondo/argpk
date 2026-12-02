import { desc } from 'drizzle-orm'
import { db } from './db'
import * as t from './db/schema'
import type { ProfileId } from './profiles'

export type AuditEntite = 'dossier' | 'panneau' | 'paiement' | 'infraction'
export type AuditAction = 'creation' | 'modification' | 'suppression' | 'statut'

export interface AuditEntry {
  action: AuditAction
  entite: AuditEntite
  entiteId: string
  libelle: string
  avant?: unknown
  apres?: unknown
  /** Renseigné si le statut a changé : alimente l'historique des statuts. */
  statut?: { ancien: string | null; nouveau: string; motif?: string }
}

/**
 * Enregistre une opération dans le journal d'audit.
 * Une défaillance du journal n'annule pas l'opération métier déjà effectuée,
 * mais elle est signalée dans les logs serveur.
 */
export async function logAudit(profil: ProfileId, e: AuditEntry) {
  try {
    await db.insert(t.auditLog).values({
      profil,
      action: e.action,
      entite: e.entite,
      entiteId: e.entiteId,
      libelle: e.libelle,
      avant: e.avant ?? null,
      apres: e.apres ?? null
    })
    if (e.statut && e.statut.ancien !== e.statut.nouveau) {
      await db.insert(t.historiqueStatuts).values({
        profil,
        entite: e.entite,
        entiteId: e.entiteId,
        ancienStatut: e.statut.ancien,
        nouveauStatut: e.statut.nouveau,
        motif: e.statut.motif ?? null
      })
    }
  } catch (err) {
    console.error('[audit] Échec de l’enregistrement dans le journal :', err)
  }
}

export type AuditRow = typeof t.auditLog.$inferSelect

/** Dernières entrées du journal ; `null` si la table n'existe pas encore (migration non appliquée). */
export async function getAuditLog(limit = 200): Promise<AuditRow[] | null> {
  try {
    return await db.select().from(t.auditLog).orderBy(desc(t.auditLog.createdAt)).limit(limit)
  } catch (err) {
    console.error('[audit] Lecture du journal impossible :', err)
    return null
  }
}
