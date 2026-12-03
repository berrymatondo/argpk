import { DatabaseZap, History, Info } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { getAuditLog, type AuditRow } from '@/lib/audit'
import { getAuditExemples } from '@/lib/audit-exemples'
import { formatDateTimeKinshasa } from '@/lib/datetime'
import { PROFILES, isProfileId } from '@/lib/profiles'
import { DOSSIER_STATUS, INFRACTION_STATUS, PAIEMENT_STATUS, PANNEAU_STATUS, type StatusDef } from '@/lib/reports/theme'

export const dynamic = 'force-dynamic'

const ACTIONS: Record<AuditRow['action'], { label: string; className: string }> = {
  creation: { label: 'Création', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
  modification: { label: 'Modification', className: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' },
  statut: { label: 'Changement de statut', className: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
  suppression: { label: 'Suppression', className: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300' }
}

const ENTITES: Record<AuditRow['entite'], string> = {
  dossier: 'Dossier',
  panneau: 'Panneau',
  paiement: 'Paiement',
  infraction: 'Infraction'
}

const STATUTS: Record<AuditRow['entite'], Record<string, StatusDef>> = {
  dossier: DOSSIER_STATUS,
  panneau: PANNEAU_STATUS,
  paiement: PAIEMENT_STATUS,
  infraction: INFRACTION_STATUS
}

/** Résumé lisible de l'opération : changement de statut, statut initial ou champs modifiés. */
function detail(row: AuditRow) {
  const avant = (row.avant ?? null) as Record<string, unknown> | null
  const apres = (row.apres ?? null) as Record<string, unknown> | null
  const lib = (s: unknown) => (typeof s === 'string' ? STATUTS[row.entite][s]?.label ?? s : '')
  if (avant?.status && apres?.status && avant.status !== apres.status) return `${lib(avant.status)} → ${lib(apres.status)}`
  if (row.action === 'creation' && apres?.status) return `Statut initial : ${lib(apres.status)}`
  if (row.action === 'suppression') return avant?.status ? `Supprimé (statut : ${lib(avant.status)})` : 'Élément supprimé'
  if (row.action === 'modification' && avant && apres) {
    const champs = Object.keys(avant).filter((k) => !k.startsWith('_') && JSON.stringify(avant[k]) !== JSON.stringify(apres[k]))
    if (champs.length) return champs.map((k) => `${k} : ${String(avant[k] ?? '—')} → ${String(apres[k] ?? '—')}`).join(', ')
  }
  return null
}

function AuditTable({ rows, exemple = false }: { rows: AuditRow[]; exemple?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Profil</TableHead>
            <TableHead>Opération</TableHead>
            <TableHead>Élément</TableHead>
            <TableHead>Détail</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className={exemple ? 'opacity-80' : undefined}>
          {rows.map((r) => {
            const a = ACTIONS[r.action]
            const change = detail(r)
            return (
              <TableRow key={r.id}>
                <TableCell className="whitespace-nowrap text-sm">{formatDateTimeKinshasa(r.createdAt)}</TableCell>
                <TableCell className="text-sm">{isProfileId(r.profil) ? PROFILES[r.profil].label : r.profil}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className={a.className}>{a.label}</Badge>
                </TableCell>
                <TableCell className="text-sm">
                  <span className="text-muted-foreground">{ENTITES[r.entite]} · </span>
                  <span className="font-medium">{r.libelle}</span>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{change ?? '—'}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

/** Exemples affichés tant que le journal réel est indisponible ou vide (jamais enregistrés en base). */
function ExemplesCard() {
  return (
    <Card className="border-dashed">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Exemples de traçabilité
          <Badge variant="outline" className="font-normal">Aperçu</Badge>
        </CardTitle>
        <CardDescription className="flex items-start gap-1.5">
          <Info className="h-4 w-4 mt-0.5 shrink-0" />
          Données d’illustration montrant ce que le journal enregistre : elles ne correspondent à aucune opération réelle
          et disparaîtront dès que de vraies opérations seront journalisées.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AuditTable rows={getAuditExemples()} exemple />
      </CardContent>
    </Card>
  )
}

export default async function JournalPage() {
  const rows = await getAuditLog()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-3">
          <History className="h-7 w-7 text-primary" />
          Journal d’audit
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Traçabilité des opérations : qui a fait quoi, quand, et sur quel enregistrement
        </p>
      </div>

      {rows === null ? (
        <>
          <Card className="border-amber-300 bg-amber-50 dark:bg-amber-950/30">
            <CardContent className="flex items-start gap-3 p-6">
              <DatabaseZap className="h-6 w-6 shrink-0 text-amber-600" />
              <div>
                <p className="font-medium">Journal indisponible</p>
                <p className="text-sm text-muted-foreground mt-1">
                  La table du journal n’existe pas encore dans la base. Appliquez la migration
                  <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">drizzle/0001_journal_audit.sql</code>
                  (voir <code className="rounded bg-muted px-1.5 py-0.5 text-xs">docs/migrations.md</code>).
                </p>
              </div>
            </CardContent>
          </Card>
          <ExemplesCard />
        </>
      ) : rows.length === 0 ? (
        <ExemplesCard />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Dernières opérations</CardTitle>
            <CardDescription>{rows.length} opération(s) les plus récentes · heure de Kinshasa</CardDescription>
          </CardHeader>
          <CardContent>
            <AuditTable rows={rows} />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
