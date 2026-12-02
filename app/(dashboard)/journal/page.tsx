import { DatabaseZap, History } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { getAuditLog, type AuditRow } from '@/lib/audit'
import { formatDateTimeKinshasa } from '@/lib/datetime'
import { PROFILES, isProfileId } from '@/lib/profiles'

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

/** Résumé lisible du changement de statut, s'il y en a un. */
function statutChange(row: AuditRow) {
  const avant = (row.avant as { status?: string } | null)?.status
  const apres = (row.apres as { status?: string } | null)?.status
  if (avant && apres && avant !== apres) return `${avant} → ${apres}`
  return null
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
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Dernières opérations</CardTitle>
            <CardDescription>
              {rows.length ? `${rows.length} opération(s) les plus récentes · heure de Kinshasa` : 'Aucune opération enregistrée pour le moment'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {rows.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center">
                <History className="h-10 w-10 text-muted-foreground/60 mb-3" />
                <p className="text-sm font-medium">Le journal est vide</p>
                <p className="text-xs text-muted-foreground">Chaque création, modification ou suppression y apparaîtra.</p>
              </div>
            ) : (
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
                  <TableBody>
                    {rows.map((r) => {
                      const a = ACTIONS[r.action]
                      const change = statutChange(r)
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
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
