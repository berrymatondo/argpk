import type { AuditRow } from './audit'

/**
 * Exemples d'opérations affichés dans la page « Journal d'audit » tant que le journal
 * réel est indisponible (migration non appliquée) ou vide. Ils ne sont jamais écrits en base.
 */
type Exemple = Omit<AuditRow, 'id' | 'createdAt'> & { ilYa: number /* minutes */ }

const H = 60
const J = 24 * H

const EXEMPLES: Exemple[] = [
  { ilYa: 12, profil: 'direction', action: 'statut', entite: 'dossier', entiteId: 'ex-d1', libelle: 'ARGPK-2026-0005', avant: { status: 'en_cours' }, apres: { status: 'accepte' } },
  { ilYa: 47, profil: 'financier', action: 'statut', entite: 'paiement', entiteId: 'ex-p1', libelle: 'MM-2026-002345', avant: { status: 'en_attente' }, apres: { status: 'paye' } },
  { ilYa: 2 * H + 5, profil: 'inspecteur', action: 'creation', entite: 'infraction', entiteId: 'ex-i1', libelle: 'Avenue Sendwe (Kalamu)', avant: null, apres: { status: 'constate' } },
  { ilYa: 3 * H + 20, profil: 'instructeur', action: 'modification', entite: 'dossier', entiteId: 'ex-d2', libelle: 'ARGPK-2026-0002', avant: { taille: '4x3' }, apres: { taille: '6x4' } },
  { ilYa: 5 * H + 40, profil: 'instructeur', action: 'statut', entite: 'dossier', entiteId: 'ex-d2', libelle: 'ARGPK-2026-0002', avant: { status: 'en_attente' }, apres: { status: 'en_cours' } },
  { ilYa: J + 2 * H, profil: 'inspecteur', action: 'statut', entite: 'panneau', entiteId: 'ex-n1', libelle: 'ARGPK-P004-2025', avant: { status: 'actif' }, apres: { status: 'expire' } },
  { ilYa: J + 4 * H, profil: 'financier', action: 'creation', entite: 'paiement', entiteId: 'ex-p2', libelle: 'VIR-2026-000567', avant: null, apres: { status: 'en_attente' } },
  { ilYa: J + 6 * H, profil: 'direction', action: 'statut', entite: 'dossier', entiteId: 'ex-d3', libelle: 'ARGPK-2026-0004', avant: { status: 'en_cours' }, apres: { status: 'refuse' } },
  { ilYa: 2 * J + H, profil: 'inspecteur', action: 'statut', entite: 'infraction', entiteId: 'ex-i2', libelle: 'Avenue de la Libération (Lemba)', avant: { status: 'constate' }, apres: { status: 'notifie' } },
  { ilYa: 2 * J + 3 * H, profil: 'instructeur', action: 'creation', entite: 'panneau', entiteId: 'ex-n2', libelle: 'ARGPK-P002-2026', avant: null, apres: { status: 'actif' } },
  { ilYa: 3 * J, profil: 'admin', action: 'suppression', entite: 'paiement', entiteId: 'ex-p3', libelle: 'CB-2026-000891', avant: { status: 'echoue' }, apres: null },
  { ilYa: 3 * J + 2 * H, profil: 'instructeur', action: 'creation', entite: 'dossier', entiteId: 'ex-d4', libelle: 'ARGPK-2026-0006', avant: null, apres: { status: 'en_attente' } }
]

export function getAuditExemples(now = new Date()): AuditRow[] {
  return EXEMPLES.map(({ ilYa, ...e }, i) => ({
    ...e,
    id: `exemple-${i}`,
    createdAt: new Date(now.getTime() - ilYa * 60_000)
  }))
}
