/**
 * Remplit le journal d'audit avec un historique de DÉMONSTRATION, reconstitué à partir
 * des dossiers, panneaux, paiements et infractions déjà présents en base.
 *
 *   npm run db:seed-audit            # ajoute l'historique (ne fait rien s'il existe déjà)
 *   npm run db:seed-audit -- --reset # supprime l'historique de démonstration puis le recrée
 *   npm run db:seed-audit -- --clean # supprime uniquement l'historique de démonstration
 *
 * Toutes les lignes créées portent `"_demo": true` dans la colonne `apres`,
 * ce qui permet de les retirer sans toucher aux vraies entrées du journal.
 * Prérequis : la migration 0001_journal_audit doit être appliquée (voir docs/migrations.md).
 */
import { config } from 'dotenv'
config({ path: '.env.local' })

type Profil = 'admin' | 'direction' | 'instructeur' | 'inspecteur' | 'financier'
type Entite = 'dossier' | 'panneau' | 'paiement' | 'infraction'

interface Ligne {
  createdAt: Date
  profil: Profil
  action: 'creation' | 'modification' | 'statut'
  entite: Entite
  entiteId: string
  libelle: string
  avant: Record<string, unknown> | null
  apres: Record<string, unknown>
  statut?: { ancien: string | null; nouveau: string; motif?: string }
}

/** Heure de bureau déterministe (8h–17h, heure de Kinshasa = UTC+1) pour une date donnée. */
function aHeure(jour: string | Date, graine: number, decalageJours = 0) {
  const d = new Date(typeof jour === 'string' ? `${jour}T00:00:00Z` : jour)
  d.setUTCDate(d.getUTCDate() + decalageJours)
  d.setUTCHours(7 + (graine % 9), (graine * 17) % 60, (graine * 31) % 60, 0)
  const maintenant = new Date()
  return d > maintenant ? new Date(maintenant.getTime() - (graine % 50 + 1) * 60_000) : d
}

const MOTIFS_REFUS = ['Emplacement en zone protégée', 'Dossier incomplet', 'Dimensions non conformes à la grille']

async function main() {
  const { db } = await import('../lib/db')
  const t = await import('../lib/db/schema')
  const { sql } = await import('drizzle-orm')

  const reset = process.argv.includes('--reset')
  const clean = process.argv.includes('--clean')
  const estDemo = sql`${t.auditLog.apres} ->> '_demo' = 'true'`

  if (reset || clean) {
    const ids = await db.select({ e: t.auditLog.entite, id: t.auditLog.entiteId }).from(t.auditLog).where(estDemo)
    await db.delete(t.auditLog).where(estDemo)
    await db.delete(t.historiqueStatuts).where(sql`${t.historiqueStatuts.motif} like '[démo]%'`)
    console.log(`Historique de démonstration supprimé (${ids.length} entrées).`)
    if (clean) return
  } else {
    const deja = await db.select({ id: t.auditLog.id }).from(t.auditLog).where(estDemo).limit(1)
    if (deja.length) {
      console.log('Le journal contient déjà l’historique de démonstration. Relancez avec --reset pour le recréer.')
      return
    }
  }

  const [dossiers, panneaux, paiements, infractions] = await Promise.all([
    db.select().from(t.dossiers),
    db.select().from(t.panneaux),
    db.select().from(t.paiements),
    db.select().from(t.infractions)
  ])
  const numeroDossier = new Map(dossiers.map((d) => [d.id, d.numero]))

  const lignes: Ligne[] = []
  const demo = (o: Record<string, unknown>) => ({ ...o, _demo: true })

  dossiers.forEach((d, i) => {
    const { createdAt: _c, ...data } = d
    lignes.push({
      createdAt: aHeure(d.dateCreation, i),
      profil: 'instructeur',
      action: 'creation',
      entite: 'dossier',
      entiteId: d.id,
      libelle: d.numero,
      avant: null,
      apres: demo({ ...data, status: 'en_attente' }),
      statut: { ancien: null, nouveau: 'en_attente' }
    })
    if (d.status === 'en_attente') return
    // Prise en charge par l'instructeur
    lignes.push({
      createdAt: aHeure(d.dateCreation, i + 3, 1 + (i % 3)),
      profil: 'instructeur',
      action: 'statut',
      entite: 'dossier',
      entiteId: d.id,
      libelle: d.numero,
      avant: { status: 'en_attente' },
      apres: demo({ status: 'en_cours' }),
      statut: { ancien: 'en_attente', nouveau: 'en_cours', motif: '[démo] Instruction démarrée' }
    })
    if (d.status === 'en_cours') return
    // Décision de la direction
    const refuse = d.status === 'refuse'
    lignes.push({
      createdAt: aHeure(d.dateModification > d.dateCreation ? d.dateModification : d.dateCreation, i + 5, d.dateModification > d.dateCreation ? 0 : 6),
      profil: i % 4 === 0 ? 'admin' : 'direction',
      action: 'statut',
      entite: 'dossier',
      entiteId: d.id,
      libelle: d.numero,
      avant: { status: 'en_cours' },
      apres: demo({ status: d.status }),
      statut: {
        ancien: 'en_cours',
        nouveau: d.status,
        motif: `[démo] ${refuse ? MOTIFS_REFUS[i % MOTIFS_REFUS.length] : 'Avis favorable'}`
      }
    })
  })

  panneaux.forEach((p, i) => {
    const { createdAt: _c, ...data } = p
    const libelle = p.qrCode || `${p.localisation} (${p.commune})`
    const recenseParInspecteur = p.status === 'illegal'
    lignes.push({
      createdAt: aHeure(p.dateInstallation, i + 2),
      profil: recenseParInspecteur ? 'inspecteur' : 'instructeur',
      action: 'creation',
      entite: 'panneau',
      entiteId: p.id,
      libelle,
      avant: null,
      apres: demo({ ...data, status: recenseParInspecteur ? 'illegal' : 'actif' }),
      statut: { ancien: null, nouveau: recenseParInspecteur ? 'illegal' : 'actif' }
    })
    if (p.status === 'expire') {
      lignes.push({
        createdAt: aHeure(p.dateExpiration, i + 4, 1),
        profil: 'inspecteur',
        action: 'statut',
        entite: 'panneau',
        entiteId: p.id,
        libelle,
        avant: { status: 'actif' },
        apres: demo({ status: 'expire' }),
        statut: { ancien: 'actif', nouveau: 'expire', motif: '[démo] Autorisation arrivée à échéance' }
      })
    } else if (i % 5 === 1) {
      lignes.push({
        createdAt: aHeure(p.dateInstallation, i + 6, 10 + (i % 20)),
        profil: 'instructeur',
        action: 'modification',
        entite: 'panneau',
        entiteId: p.id,
        libelle,
        avant: { taille: p.taille },
        apres: demo({ taille: p.taille, champ: 'propriétaire mis à jour' })
      })
    }
  })

  paiements.forEach((p, i) => {
    const { createdAt: _c, ...data } = p
    lignes.push({
      createdAt: aHeure(p.date, i + 1),
      profil: 'financier',
      action: 'creation',
      entite: 'paiement',
      entiteId: p.id,
      libelle: p.reference,
      avant: null,
      apres: demo({ ...data, status: 'en_attente', dossier: numeroDossier.get(p.dossierId) }),
      statut: { ancien: null, nouveau: 'en_attente' }
    })
    if (p.status === 'en_attente') return
    lignes.push({
      createdAt: aHeure(p.date, i + 7, i % 2),
      profil: 'financier',
      action: 'statut',
      entite: 'paiement',
      entiteId: p.id,
      libelle: p.reference,
      avant: { status: 'en_attente' },
      apres: demo({ status: p.status }),
      statut: {
        ancien: 'en_attente',
        nouveau: p.status,
        motif: p.status === 'paye' ? '[démo] Encaissement confirmé' : '[démo] Transaction rejetée par l’opérateur'
      }
    })
  })

  const ETAPES = ['constate', 'notifie', 'paye'] as const
  infractions.forEach((inf, i) => {
    const { createdAt: _c, ...data } = inf
    const libelle = `${inf.localisation} (${inf.commune})`
    lignes.push({
      createdAt: aHeure(inf.dateConstat, i + 4),
      profil: 'inspecteur',
      action: 'creation',
      entite: 'infraction',
      entiteId: inf.id,
      libelle,
      avant: null,
      apres: demo({ ...data, status: 'constate' }),
      statut: { ancien: null, nouveau: 'constate' }
    })
    const chemin: string[] =
      inf.status === 'demolition' ? ['constate', 'notifie', 'demolition'] : ETAPES.slice(0, ETAPES.indexOf(inf.status as (typeof ETAPES)[number]) + 1)
    for (let k = 1; k < chemin.length; k++) {
      const nouveau = chemin[k]
      lignes.push({
        createdAt: aHeure(inf.dateConstat, i + k * 3, k * 4),
        profil: nouveau === 'paye' ? 'financier' : nouveau === 'demolition' ? 'direction' : 'inspecteur',
        action: 'statut',
        entite: 'infraction',
        entiteId: inf.id,
        libelle,
        avant: { status: chemin[k - 1] },
        apres: demo({ status: nouveau }),
        statut: {
          ancien: chemin[k - 1],
          nouveau,
          motif: `[démo] ${{ notifie: 'Mise en demeure remise au propriétaire', paye: 'Amende réglée', demolition: 'Délai de régularisation dépassé' }[nouveau] ?? ''}`
        }
      })
    }
  })

  lignes.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

  for (const l of lignes) {
    await db.insert(t.auditLog).values({
      createdAt: l.createdAt,
      profil: l.profil,
      action: l.action,
      entite: l.entite,
      entiteId: l.entiteId,
      libelle: l.libelle,
      avant: l.avant,
      apres: l.apres
    })
    if (l.statut) {
      await db.insert(t.historiqueStatuts).values({
        createdAt: l.createdAt,
        profil: l.profil,
        entite: l.entite,
        entiteId: l.entiteId,
        ancienStatut: l.statut.ancien,
        nouveauStatut: l.statut.nouveau,
        motif: l.statut.motif ?? '[démo]'
      })
    }
  }

  console.log(
    `Journal rempli : ${lignes.length} entrées (${dossiers.length} dossiers, ${panneaux.length} panneaux, ` +
      `${paiements.length} paiements, ${infractions.length} infractions).`
  )
}

main().catch((e) => {
  const msg = e instanceof Error ? e.message : String(e)
  if (/audit_log|historique_statuts/.test(msg) && /does not exist|n'existe pas/.test(msg)) {
    console.error('Les tables du journal n’existent pas : lancez d’abord npm run db:marquer-socle puis npm run db:migrate.')
  } else {
    console.error(msg)
  }
  process.exit(1)
})
