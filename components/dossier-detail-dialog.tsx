'use client'

import { useProfile } from '@/components/profile-provider'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { DossierQr } from '@/components/dossier-qr'
import { FileText, MapPin, Calendar, User, Building, Ruler, Banknote, Download } from 'lucide-react'
import type { Dossier, DossierStatus, PublicityType } from '@/lib/types'

interface DossierDetailDialogProps {
  dossier: Dossier | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onApprove?: (id: string) => void
  onReject?: (id: string) => void
}

const statusConfig: Record<DossierStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  en_attente: { label: 'En attente', variant: 'outline' },
  en_cours: { label: 'En cours', variant: 'secondary' },
  accepte: { label: 'Accepte', variant: 'default' },
  refuse: { label: 'Refuse', variant: 'destructive' }
}

const typeLabels: Record<PublicityType, string> = {
  panneau: 'Panneau publicitaire',
  led: 'Ecran LED',
  affiche: 'Affiche',
  enseigne: 'Enseigne commerciale'
}

export function DossierDetailDialog({
  dossier,
  open,
  onOpenChange,
  onApprove,
  onReject
}: DossierDetailDialogProps) {
  const { can } = useProfile()
  if (!dossier) return null

  const status = statusConfig[dossier.status]
  const canProcess = dossier.status === 'en_attente' || dossier.status === 'en_cours'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl">{dossier.numero}</DialogTitle>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <User className="h-4 w-4" />
                Demandeur
              </div>
              <p className="font-medium">{dossier.demandeur}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Building className="h-4 w-4" />
                Entreprise
              </div>
              <p className="font-medium">{dossier.entreprise}</p>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <FileText className="h-4 w-4" />
                Type de publicite
              </div>
              <p className="font-medium">{typeLabels[dossier.type]}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Ruler className="h-4 w-4" />
                Dimensions
              </div>
              <p className="font-medium">{dossier.taille}</p>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              Localisation
            </div>
            <p className="font-medium">{dossier.localisation}</p>
            <p className="text-sm text-muted-foreground">Commune de {dossier.commune}</p>
            <p className="text-xs text-muted-foreground">
              Coordonnees: {dossier.latitude.toFixed(4)}, {dossier.longitude.toFixed(4)}
            </p>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Banknote className="h-4 w-4" />
                Montant de la redevance
              </div>
              <p className="text-lg font-bold text-primary">
                {new Intl.NumberFormat('fr-CD', {
                  style: 'currency',
                  currency: 'CDF',
                  maximumFractionDigits: 0
                }).format(dossier.montant)}
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                Dates
              </div>
              <p className="text-sm">Cree le: {dossier.dateCreation}</p>
              <p className="text-sm">Modifie le: {dossier.dateModification}</p>
            </div>
          </div>

          {dossier.agent && (
            <div className="space-y-1">
              <div className="text-sm text-muted-foreground">Agent responsable</div>
              <p className="font-medium">{dossier.agent}</p>
            </div>
          )}

          {dossier.documents.length > 0 && (
            <>
              <Separator />
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground">Documents joints</div>
                <div className="flex flex-wrap gap-2">
                  {dossier.documents.map((doc, index) => (
                    <Button key={index} variant="outline" size="sm" className="gap-2">
                      <Download className="h-3 w-3" />
                      {doc}
                    </Button>
                  ))}
                </div>
              </div>
            </>
          )}

          <Separator />
          <div className="space-y-2">
            <div className="text-sm text-muted-foreground">QR code du dossier</div>
            <DossierQr id={dossier.id} numero={dossier.numero} />
          </div>

          {canProcess && can('dossiers.decider') && (
            <>
              <Separator />
              <div className="flex gap-2 justify-end">
                <Button
                  variant="destructive"
                  onClick={() => {
                    onReject?.(dossier.id)
                    onOpenChange(false)
                  }}
                >
                  Refuser le dossier
                </Button>
                <Button
                  onClick={() => {
                    onApprove?.(dossier.id)
                    onOpenChange(false)
                  }}
                >
                  Approuver le dossier
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
