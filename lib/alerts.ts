import { and, count, eq, gte, lte } from 'drizzle-orm'
import { db } from './db'
import * as t from './db/schema'
import { todayKinshasa } from './datetime'
import type { ProfileId, Route } from './profiles'
import { canAccess } from './profiles'

export interface Alert {
  id: string
  title: string
  description: string
  href: Route
  tone: 'warning' | 'critical' | 'info'
  count: number
}

/** Alertes calculées depuis la base, limitées aux modules accessibles au profil. */
export async function getAlerts(profile: ProfileId): Promise<Alert[]> {
  const today = todayKinshasa()
  const in30 = todayKinshasa(new Date(Date.now() + 30 * 86400000))

  const [[dossiers], [paiements], [infractions], [expirations]] = await Promise.all([
    db.select({ n: count() }).from(t.dossiers).where(eq(t.dossiers.status, 'en_attente')),
    db.select({ n: count() }).from(t.paiements).where(eq(t.paiements.status, 'en_attente')),
    db.select({ n: count() }).from(t.infractions).where(eq(t.infractions.status, 'constate')),
    db
      .select({ n: count() })
      .from(t.panneaux)
      .where(and(eq(t.panneaux.status, 'actif'), gte(t.panneaux.dateExpiration, today), lte(t.panneaux.dateExpiration, in30)))
  ])

  const all: Alert[] = [
    { id: 'dossiers', title: 'Dossiers en attente', description: 'Demandes à instruire', href: '/dossiers', tone: 'warning', count: dossiers.n },
    { id: 'infractions', title: 'Infractions constatées', description: 'En attente de notification', href: '/inspections', tone: 'critical', count: infractions.n },
    { id: 'paiements', title: 'Paiements en attente', description: 'Transactions à confirmer', href: '/paiements', tone: 'info', count: paiements.n },
    { id: 'expirations', title: 'Autorisations à échéance', description: 'Expirent dans les 30 jours', href: '/cadastre', tone: 'warning', count: expirations.n }
  ]

  const relevant: Record<ProfileId, Alert['id'][]> = {
    admin: ['dossiers', 'infractions', 'paiements', 'expirations'],
    direction: ['dossiers', 'infractions', 'paiements', 'expirations'],
    instructeur: ['dossiers', 'expirations'],
    inspecteur: ['infractions', 'expirations'],
    financier: ['paiements'],
    lecteur: []
  }

  return all.filter((a) => a.count > 0 && relevant[profile].includes(a.id) && canAccess(profile, a.href))
}
