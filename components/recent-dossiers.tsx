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
import { Eye, FileCheck, FileX } from 'lucide-react'
import { setDossierStatus } from '@/lib/actions'
import type { Dossier, DossierStatus, Paiement } from '@/lib/types'

const statusConfig: Record<DossierStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  en_attente: { label: 'En attente', variant: 'outline' },
  en_cours: { label: 'En cours', variant: 'secondary' },
  accepte: { label: 'Accepte', variant: 'default' },
  refuse: { label: 'Refuse', variant: 'destructive' }
}

export function RecentDossiers({ dossiers }: { dossiers: Dossier[] }) {
  const { can } = useProfile()
  const [recentDossiersList, setRecentDossiersList] = useState<Dossier[]>(dossiers.slice(0, 5))
  const [selectedDossier, setSelectedDossier] = useState<Dossier | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const handleQuickView = (dossier: Dossier) => {
    setSelectedDossier(dossier)
    setDialogOpen(true)
  }

  const handleApprove = async (id: string) => {
    const res = await setDossierStatus(id, 'accepte', 'Marie Kabongo')
    if (!res.ok) return toast.error('Erreur', { description: res.error })
    setRecentDossiersList((list) => list.map(d =>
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
    setRecentDossiersList((list) => list.map(d =>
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
            <CardTitle className="text-lg sm:text-xl">Dossiers recents</CardTitle>
            <CardDescription>Les dernieres demandes d&apos;autorisation</CardDescription>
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
            {recentDossiersList.map((dossier) => {
              const status = statusConfig[dossier.status]
              return (
                <div
                  key={dossier.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between rounded-lg border p-3 sm:p-4 transition-colors hover:bg-muted/50 cursor-pointer"
                  onClick={() => handleQuickView(dossier)}
                >
                  <div className="flex-1 space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{dossier.numero}</span>
                      <Badge variant={status.variant} className="text-xs">{status.label}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {dossier.entreprise} - {dossier.type}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {dossier.commune} | {dossier.dateCreation}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="font-medium text-sm sm:text-base">
                      {new Intl.NumberFormat('fr-CD', { style: 'currency', currency: 'CDF', maximumFractionDigits: 0 }).format(dossier.montant)}
                    </p>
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
              Apercu rapide du dossier
            </DialogDescription>
          </DialogHeader>
          {selectedDossier && (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-2">
                <Badge variant={statusConfig[selectedDossier.status].variant}>
                  {statusConfig[selectedDossier.status].label}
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
                  <p className="text-muted-foreground text-xs">Date</p>
                  <p className="font-medium">{selectedDossier.dateCreation}</p>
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
