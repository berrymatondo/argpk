'use client'

import { useEffect, useState, type ComponentType } from 'react'
import { toast } from 'sonner'
import {
  AlertTriangle,
  BarChart3,
  CreditCard,
  Download,
  FileBarChart,
  FileSpreadsheet,
  FileText,
  History,
  Loader2,
  Map as MapIcon,
  Receipt,
  Trash2
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { ReportFormat } from '@/lib/reports'
import type { Dossier, Infraction, Paiement, Panneau, StatCommune } from '@/lib/types'

type ReportId = 'recettes' | 'paiements' | 'dossiers' | 'infractions' | 'cadastre' | 'statistiques'

interface RapportDef {
  id: ReportId
  titre: string
  description: string
  icon: ComponentType<{ className?: string }>
  periode: string
  /** Classes Tailwind de la pastille d'icône. */
  tint: string
  stat: string
}

interface HistoryEntry {
  key: string
  id: ReportId
  titre: string
  format: ReportFormat
  date: string
}

const HISTORY_KEY = 'argpk:rapports-generes'

export default function RapportsClient({
  dossiers,
  panneaux,
  paiements,
  infractions,
  statsParCommune
}: {
  dossiers: Dossier[]
  panneaux: Panneau[]
  paiements: Paiement[]
  infractions: Infraction[]
  statsParCommune: StatCommune[]
}) {
  const [busy, setBusy] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])

  useEffect(() => {
    try {
      setHistory(JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]'))
    } catch {
      setHistory([])
    }
  }, [])

  const saveHistory = (next: HistoryEntry[]) => {
    setHistory(next)
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
  }

  const nf = (n: number) => new Intl.NumberFormat('fr-FR').format(n)
  const encaisse = paiements.filter((p) => p.status === 'paye').reduce((a, p) => a + p.montant, 0)

  const rapports: RapportDef[] = [
    {
      id: 'recettes',
      titre: 'Rapport mensuel des recettes',
      description: 'Synthèse des paiements et redevances du dernier mois',
      icon: CreditCard,
      periode: 'Mensuel',
      tint: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
      stat: `${nf(encaisse)} FC encaissés au total`
    },
    {
      id: 'dossiers',
      titre: 'Rapport des dossiers traités',
      description: "Statistiques des demandes d'autorisation",
      icon: FileText,
      periode: 'Mensuel',
      tint: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
      stat: `${nf(dossiers.length)} dossiers`
    },
    {
      id: 'infractions',
      titre: 'Rapport des infractions',
      description: 'Bilan des contrôles et sanctions appliquées',
      icon: AlertTriangle,
      periode: 'Trimestriel',
      tint: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
      stat: `${nf(infractions.length)} constats`
    },
    {
      id: 'cadastre',
      titre: 'Inventaire du cadastre',
      description: 'État des lieux des installations publicitaires',
      icon: MapIcon,
      periode: 'Annuel',
      tint: 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
      stat: `${nf(panneaux.length)} supports recensés`
    },
    {
      id: 'statistiques',
      titre: 'Synthèse statistique',
      description: 'Vue consolidée par commune : recettes, parc, infractions',
      icon: BarChart3,
      periode: 'À la demande',
      tint: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
      stat: `${nf(statsParCommune.length)} communes couvertes`
    },
    {
      id: 'paiements',
      titre: 'Journal des paiements',
      description: 'Toutes les transactions, tous statuts confondus',
      icon: Receipt,
      periode: 'À la demande',
      tint: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300',
      stat: `${nf(paiements.length)} transactions`
    }
  ]

  const generate = async (rapport: RapportDef, format: ReportFormat, record = true) => {
    const key = `${rapport.id}-${format}`
    setBusy(key)
    try {
      const r = await import('@/lib/reports')
      switch (rapport.id) {
        case 'recettes':
          await r.exportRecettesMensuelles(paiements, dossiers, format)
          break
        case 'paiements':
          await r.exportPaiements(paiements, format, { dossiers, title: 'Journal des paiements' })
          break
        case 'dossiers':
          await r.exportDossiers(dossiers, format, { title: 'Rapport des dossiers traités' })
          break
        case 'infractions':
          await r.exportInfractions(infractions, format)
          break
        case 'cadastre':
          await r.exportCadastre(panneaux, format)
          break
        case 'statistiques':
          await r.exportStatistiques({ statsParCommune, dossiers, panneaux }, format, { periodLabel: 'Toutes périodes' })
          break
      }
      if (record) {
        const entry: HistoryEntry = { key: `${Date.now()}`, id: rapport.id, titre: rapport.titre, format, date: new Date().toISOString() }
        saveHistory([entry, ...history].slice(0, 12))
      }
      toast.success('Rapport généré', {
        description: `${rapport.titre} (${format === 'pdf' ? 'PDF' : 'Excel'}) a été téléchargé.`
      })
    } catch (e) {
      console.error(e)
      toast.error('Échec de la génération', { description: rapport.titre })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-3">
            <FileBarChart className="h-7 w-7 text-primary" />
            Rapports
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Rapports d&apos;activité en PDF ou Excel, avec indicateurs, graphiques et données détaillées
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rapports.map((rapport) => {
          const Icon = rapport.icon
          return (
            <Card key={rapport.id} className="flex flex-col overflow-hidden transition-shadow hover:shadow-md">
              <div className="h-1 bg-gradient-to-r from-primary via-primary/70 to-amber-400" />
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${rapport.tint}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base leading-tight">{rapport.titre}</CardTitle>
                      <CardDescription className="text-xs mt-1">{rapport.description}</CardDescription>
                    </div>
                  </div>
                  <Badge variant="outline" className="shrink-0">{rapport.periode}</Badge>
                </div>
              </CardHeader>
              <CardContent className="mt-auto space-y-3">
                <p className="text-xs font-medium text-muted-foreground">{rapport.stat}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button size="sm" onClick={() => generate(rapport, 'pdf')} disabled={busy !== null}>
                    {busy === `${rapport.id}-pdf` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
                    PDF
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => generate(rapport, 'xlsx')} disabled={busy !== null}>
                    {busy === `${rapport.id}-xlsx` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileSpreadsheet className="mr-2 h-4 w-4 text-green-700" />}
                    Excel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5 text-primary" />
                Rapports générés
              </CardTitle>
              <CardDescription>Historique de ce navigateur – un nouveau téléchargement reprend les données à jour</CardDescription>
            </div>
            {history.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => saveHistory([])}>
                <Trash2 className="mr-2 h-4 w-4" />
                Vider
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center">
              <FileBarChart className="h-10 w-10 text-muted-foreground/60 mb-3" />
              <p className="text-sm font-medium">Aucun rapport généré pour l&apos;instant</p>
              <p className="text-xs text-muted-foreground">Choisissez un rapport ci-dessus et un format pour commencer.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((h) => {
                const def = rapports.find((r) => r.id === h.id)
                const isPdf = h.format === 'pdf'
                return (
                  <div key={h.key} className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded ${isPdf ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' : 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300'}`}>
                        {isPdf ? <FileText className="h-4 w-4" /> : <FileSpreadsheet className="h-4 w-4" />}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{h.titre}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(h.date).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })} · {isPdf ? 'PDF' : 'Excel'}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={!def || busy !== null}
                      onClick={() => def && generate(def, h.format, false)}
                      aria-label="Télécharger à nouveau"
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
