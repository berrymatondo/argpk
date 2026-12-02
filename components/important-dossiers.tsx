'use client'

import { useProfile } from '@/components/profile-provider'
import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Eye, FileCheck, FileX, TrendingUp } from 'lucide-react'
import { setDossierStatus } from '@/lib/actions'
import type { Dossier, DossierStatus, Paiement } from '@/lib/types'

const statusConfig: Record<DossierStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  en_attente: { label: 'En attente', variant: 'outline' },
  en_cours: { label: 'En cours', variant: 'secondary' },
  accepte: { label: 'Accepte', variant: 'default' },
  refuse: { label: 'Refuse', variant: 'destructive' }
}

export function ImportantDossiers({
  dossiers,
  paiements
}: {
  dossiers: Dossier[]
  paiements: Paiement[]
}) {
  const { can } = useProfile()
  // Calculate revenue per dossier and sort by highest revenue
  const dossiersWithRevenue = dossiers.map(dossier => {
    const totalPaid = paiements
      .filter(p => p.dossierId === dossier.id && p.status === 'paye')
      .reduce((sum, p) => sum + p.montant, 0)
    return { ...dossier, totalRevenue: totalPaid || dossier.montant }
  }).sort((a, b) => b.totalRevenue - a.totalRevenue)

  const [importantDossiersList, setImportantDossiersList] = useState<(Dossier & { totalRevenue: number })[]>(dossiersWithRevenue.slice(0, 5))
  const [selectedDossier, setSelectedDossier] = useState<(Dossier & { totalRevenue: number }) | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const handleQuickView = (dossier: Dossier & { totalRevenue: number }) => {
    setSelectedDossier(dossier)
    setDialogOpen(true)
  }

  const handleApprove = async (id: string) => {
    const res = await setDossierStatus(id, 'accepte', 'Marie Kabongo')
    if (!res.ok) return toast.error('Erreur', { description: res.error })
    setImportantDossiersList((list) => list.map(d =>
      d.id === id ? { ...d, status: 'accepte' as DossierStatus } : d
    ))
    setDialogOpen(false)
    toast.success('Dossier approuve', {
      description: 'Le dossier a ete approuve avec succes.'
    })
  }

  const handleReject = async (id: string) => {
    const res = await setDossierStatus(id, 'refuse', 'Marie Kabongo')
    if (!res.ok) return toast.error('Erreur', { description: res.error })
    setImportantDossiersList((list) => list.map(d =>
      d.id === id ? { ...d, status: 'refuse' as DossierStatus } : d
    ))
    setDialogOpen(false)
    toast.error('Dossier refuse', {
      description: 'Le dossier a ete refuse.'
    })
  }

  return (
    <>
      <Card className="col-span-1">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4">
          <div>
            <CardTitle className="text-lg sm:text-xl text-orange-600 flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Dossiers importants
            </CardTitle>
            <CardDescription>Ceux qui generent le plus de revenus</CardDescription>
          </div>
          <Link
            href="/dossiers"
            className="text-sm text-primary hover:underline"
          >
            Voir tout
          </Link>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {importantDossiersList.map((dossier) => {
              const status = statusConfig[dossier.status]
              return (
                <div
                  key={dossier.id}
                  className="flex flex-col gap-2 rounded-lg border p-3 transition-colors hover:bg-muted/50 cursor-pointer"
                  onClick={() => handleQuickView(dossier)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm truncate">{dossier.numero}</span>
                    <Badge variant={status.variant} className="text-xs flex-shrink-0">{status.label}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {dossier.entreprise}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{dossier.commune}</span>
                    <span className="font-semibold text-sm text-primary">
                      {new Intl.NumberFormat('fr-CD', { style: 'currency', currency: 'CDF', notation: 'compact', maximumFractionDigits: 1 }).format(dossier.totalRevenue)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg">{selectedDossier?.numero}</DialogTitle>
            <DialogDescription>
              Dossier a haut revenu
            </DialogDescription>
          </DialogHeader>
          {selectedDossier && (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-2">
                <Badge variant={statusConfig[selectedDossier.status].variant}>
                  {statusConfig[selectedDossier.status].label}
                </Badge>
                <Badge variant="outline" className="text-primary">
                  <TrendingUp className="mr-1 h-3 w-3" />
                  Haut revenu
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Demandeur</p>
                  <p className="font-medium truncate">{selectedDossier.demandeur}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Entreprise</p>
                  <p className="font-medium truncate">{selectedDossier.entreprise}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Type</p>
                  <p className="font-medium capitalize">{selectedDossier.type}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Commune</p>
                  <p className="font-medium">{selectedDossier.commune}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Montant</p>
                  <p className="font-medium">
                    {new Intl.NumberFormat('fr-CD', { style: 'currency', currency: 'CDF', maximumFractionDigits: 0 }).format(selectedDossier.montant)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Revenus generes</p>
                  <p className="font-semibold text-primary">
                    {new Intl.NumberFormat('fr-CD', { style: 'currency', currency: 'CDF', maximumFractionDigits: 0 }).format(selectedDossier.totalRevenue)}
                  </p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{selectedDossier.localisation}</p>
            </div>
          )}
          <DialogFooter className="flex-col gap-2 sm:flex-row">
            {can('dossiers.decider') && selectedDossier && (selectedDossier.status === 'en_attente' || selectedDossier.status === 'en_cours') && (
              <>
                <Button
                  variant="destructive"
                  onClick={() => handleReject(selectedDossier.id)}
                  className="gap-2 w-full sm:w-auto"
                >
                  <FileX className="h-4 w-4" />
                  Refuser
                </Button>
                <Button
                  onClick={() => handleApprove(selectedDossier.id)}
                  className="gap-2 w-full sm:w-auto"
                >
                  <FileCheck className="h-4 w-4" />
                  Approuver
                </Button>
              </>
            )}
            <Link href="/dossiers" className="w-full sm:w-auto">
              <Button variant="outline" className="gap-2 w-full">
                <Eye className="h-4 w-4" />
                Voir details complets
              </Button>
            </Link>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
