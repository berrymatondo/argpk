'use client'

import { Eye, MoreHorizontal, FileCheck, FileX, Trash2, Edit, MapPin, CreditCard, Calendar } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useProfile } from '@/components/profile-provider'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { useState } from 'react'
import type { Dossier, DossierStatus, PublicityType } from '@/lib/types'

interface DossiersTableProps {
  dossiers: Dossier[]
  onView?: (dossier: Dossier) => void
  onApprove?: (id: string) => void
  onReject?: (id: string) => void
  onDelete?: (id: string) => void
  onEdit?: (dossier: Dossier) => void
}

const statusConfig: Record<DossierStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  en_attente: { label: 'En attente', variant: 'outline' },
  en_cours: { label: 'En cours', variant: 'secondary' },
  accepte: { label: 'Accepte', variant: 'default' },
  refuse: { label: 'Refuse', variant: 'destructive' }
}

const typeLabels: Record<PublicityType, string> = {
  panneau: 'Panneau',
  led: 'LED',
  affiche: 'Affiche',
  enseigne: 'Enseigne'
}

export function DossiersTable({
  dossiers,
  onView,
  onApprove,
  onReject,
  onDelete,
  onEdit
}: DossiersTableProps) {
  const { can } = useProfile()
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [dossierToDelete, setDossierToDelete] = useState<string | null>(null)

  if (dossiers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-8 sm:p-12 text-center">
        <p className="text-lg font-medium">Aucun dossier trouve</p>
        <p className="text-sm text-muted-foreground">
          Modifiez vos filtres ou creez un nouveau dossier
        </p>
      </div>
    )
  }

  const handleDeleteClick = (id: string) => {
    setDossierToDelete(id)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = () => {
    if (dossierToDelete && onDelete) {
      onDelete(dossierToDelete)
    }
    setDeleteDialogOpen(false)
    setDossierToDelete(null)
  }

  const ActionMenu = ({ dossier }: { dossier: Dossier }) => {
    const canProcess = dossier.status === 'en_attente' || dossier.status === 'en_cours'
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Actions</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => onView?.(dossier)}>
            <Eye className="mr-2 h-4 w-4" />
            Voir details
          </DropdownMenuItem>
          {canProcess && can('dossiers.ecrire') && (
            <DropdownMenuItem onClick={() => onEdit?.(dossier)}>
              <Edit className="mr-2 h-4 w-4" />
              Modifier
            </DropdownMenuItem>
          )}
          {canProcess && can('dossiers.decider') && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onApprove?.(dossier.id)}>
                <FileCheck className="mr-2 h-4 w-4" />
                Approuver
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => onReject?.(dossier.id)}
              >
                <FileX className="mr-2 h-4 w-4" />
                Refuser
              </DropdownMenuItem>
            </>
          )}
          {can('supprimer') && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => handleDeleteClick(dossier.id)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Supprimer
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  return (
    <>
      {/* Mobile card view */}
      <div className="space-y-3 md:hidden">
        {dossiers.map((dossier) => {
          const status = statusConfig[dossier.status]
          return (
            <Card key={dossier.id} className="overflow-hidden">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{dossier.numero}</span>
                      <Badge variant={status.variant} className="text-xs">{status.label}</Badge>
                    </div>
                    <p className="font-medium truncate">{dossier.demandeur}</p>
                    <p className="text-sm text-muted-foreground truncate">{dossier.entreprise}</p>
                  </div>
                  <ActionMenu dossier={dossier} />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                    <span className="truncate">{dossier.commune}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
                    <span>{dossier.dateCreation}</span>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between pt-3 border-t">
                  <Badge variant="outline">{typeLabels[dossier.type]}</Badge>
                  <span className="font-semibold">
                    {new Intl.NumberFormat('fr-CD', {
                      style: 'currency',
                      currency: 'CDF',
                      maximumFractionDigits: 0
                    }).format(dossier.montant)}
                  </span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Desktop table view */}
      <div className="hidden md:block rounded-lg border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Numero</TableHead>
              <TableHead>Responsable assigne</TableHead>
              <TableHead>Demandeur</TableHead>
              <TableHead className="hidden lg:table-cell">Type</TableHead>
              <TableHead>Commune</TableHead>
              <TableHead className="hidden xl:table-cell">Montant</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="hidden lg:table-cell">Date</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dossiers.map((dossier) => {
              const status = statusConfig[dossier.status]
              return (
                <TableRow key={dossier.id}>
                  <TableCell className="font-medium whitespace-nowrap">{dossier.numero}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {dossier.responsable || '-'}
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[200px]">
                      <p className="font-medium truncate">{dossier.demandeur}</p>
                      <p className="text-sm text-muted-foreground truncate">{dossier.entreprise}</p>
                    </div>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">{typeLabels[dossier.type]}</TableCell>
                  <TableCell className="whitespace-nowrap">{dossier.commune}</TableCell>
                  <TableCell className="hidden xl:table-cell whitespace-nowrap">
                    {new Intl.NumberFormat('fr-CD', {
                      style: 'currency',
                      currency: 'CDF',
                      maximumFractionDigits: 0
                    }).format(dossier.montant)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-muted-foreground whitespace-nowrap">
                    {dossier.dateCreation}
                  </TableCell>
                  <TableCell>
                    <ActionMenu dossier={dossier} />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Etes-vous sur de vouloir supprimer ce dossier ? Cette action est irreversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-row">
            <AlertDialogCancel className="w-full sm:w-auto">Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="w-full sm:w-auto bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
