'use client'

import { useState } from 'react'
import { CreditCard, Search, CheckCircle, Clock, XCircle, Plus, MoreHorizontal, MoreVertical, Receipt, RefreshCw, Table2, Send, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ExportMenu } from '@/components/export-menu'
import { useProfile } from '@/components/profile-provider'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
import { createPaiement, updatePaiement, deletePaiement } from '@/lib/actions'
import type { Dossier, Paiement } from '@/lib/types'

const statusConfig: Record<Paiement['status'], { label: string; icon: typeof CheckCircle; variant: 'default' | 'secondary' | 'destructive' }> = {
  paye: { label: 'Paye', icon: CheckCircle, variant: 'default' },
  en_attente: { label: 'En attente', icon: Clock, variant: 'secondary' },
  echoue: { label: 'Echoue', icon: XCircle, variant: 'destructive' }
}

const methodeLabels: Record<Paiement['methode'], string> = {
  mobile_money: 'Mobile Money',
  carte: 'Carte bancaire',
  virement: 'Virement'
}

export default function PaiementsClient({
  initialPaiements,
  dossiers
}: {
  initialPaiements: Paiement[]
  dossiers: Dossier[]
}) {
  const { can } = useProfile()
  const router = useRouter()
  const [paiements, setPaiements] = useState<Paiement[]>(initialPaiements)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<Paiement['status'] | 'all'>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [relanceDialogOpen, setRelanceDialogOpen] = useState(false)
  const [paiementToDelete, setPaiementToDelete] = useState<Paiement | null>(null)
  const [newPaiement, setNewPaiement] = useState({
    dossierId: '',
    montant: 0,
    methode: 'mobile_money' as Paiement['methode']
  })
  const [relanceForm, setRelanceForm] = useState({
    paiementId: '',
    message: ''
  })

  const filteredPaiements = paiements.filter((p) => {
    const matchesSearch =
      p.numero.toLowerCase().includes(search.toLowerCase()) ||
      p.reference.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const totalPaye = paiements
    .filter(p => p.status === 'paye')
    .reduce((acc, p) => acc + p.montant, 0)

  const totalEnAttente = paiements
    .filter(p => p.status === 'en_attente')
    .reduce((acc, p) => acc + p.montant, 0)

  const handleAddPaiement = async () => {
    if (!newPaiement.dossierId) {
      toast.error('Erreur', { description: 'Veuillez selectionner un dossier valide' })
      return
    }
    const res = await createPaiement(newPaiement)
    if (!res.ok) return toast.error('Erreur', { description: res.error })

    setPaiements((prev) => [res.data, ...prev])
    setDialogOpen(false)
    setNewPaiement({ dossierId: '', montant: 0, methode: 'mobile_money' })
    toast.success('Paiement enregistre', {
      description: 'Le paiement a ete enregistre et est en attente de confirmation.'
    })
  }

  const changeStatus = async (id: string, status: Paiement['status']) => {
    const res = await updatePaiement(id, { status })
    if (!res.ok) {
      toast.error('Erreur', { description: res.error })
      return false
    }
    setPaiements((prev) => prev.map((p) => (p.id === id ? res.data : p)))
    return true
  }

  const handleMarkAsPaid = async (id: string) => {
    if (await changeStatus(id, 'paye')) {
      toast.success('Paiement confirme', { description: 'Le paiement a ete marque comme paye.' })
    }
  }

  const handleMarkAsFailed = async (id: string) => {
    if (await changeStatus(id, 'echoue')) {
      toast.error('Paiement echoue', { description: 'Le paiement a ete marque comme echoue.' })
    }
  }

  const handleRetry = async (id: string) => {
    if (await changeStatus(id, 'en_attente')) {
      toast.info('Nouvelle tentative', { description: 'Le paiement a ete remis en attente.' })
    }
  }

  const handleConfirmDelete = async () => {
    if (!paiementToDelete) return
    const res = await deletePaiement(paiementToDelete.id)
    setPaiementToDelete(null)
    if (!res.ok) return toast.error('Erreur', { description: res.error })
    setPaiements((prev) => prev.filter((p) => p.id !== res.data.id))
    toast.success('Paiement supprime', {
      description: `Le paiement ${res.data.reference} a ete supprime.`
    })
  }

  const handleDownloadReceipt = async (paiement: Paiement) => {
    try {
      const { recuPaiement } = await import('@/lib/reports')
      await recuPaiement(paiement, dossiers.find((d) => d.id === paiement.dossierId))
      toast.success('Recu telecharge', {
        description: `Le recu ${paiement.reference} a ete genere en PDF.`
      })
    } catch (e) {
      console.error(e)
      toast.error('Erreur', { description: "Le recu n'a pas pu etre genere." })
    }
  }

  const handleExport = async (format: 'pdf' | 'xlsx') => {
    const { exportPaiements } = await import('@/lib/reports')
    const filters = [
      statusFilter !== 'all' && `Statut : ${statusConfig[statusFilter].label}`,
      search && `Recherche : « ${search} »`
    ].filter(Boolean)
    await exportPaiements(filteredPaiements, format, {
      dossiers,
      filterLabel: filters.length ? filters.join(' · ') : 'Toutes les transactions'
    })
  }

  const availableDossiers = dossiers.filter(d =>
    d.status === 'accepte' && !paiements.some(p => p.dossierId === d.id && p.status === 'paye')
  )

  const handleVoirGrilleTarifaire = () => {
    router.push('/grille-tarifaire')
  }

  const handleEnvoyerRelance = () => {
    setRelanceDialogOpen(true)
  }

  const handleSubmitRelance = () => {
    if (!relanceForm.paiementId) {
      toast.error('Erreur', { description: 'Veuillez selectionner un paiement.' })
      return
    }
    const paiement = paiements.find(p => p.id === relanceForm.paiementId)
    toast.success('Relance envoyee', {
      description: `Une relance a ete envoyee pour le paiement ${paiement?.reference || ''}.`
    })
    setRelanceDialogOpen(false)
    setRelanceForm({ paiementId: '', message: '' })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Paiements</h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Suivi des paiements et des redevances
            </p>
          </div>
          <div className="flex gap-2">
            <ExportMenu onExport={handleExport} label={`${filteredPaiements.length} paiement(s)`} />
            {can('paiements.ecrire') && (
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Nouveau paiement
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleVoirGrilleTarifaire}>
                  <Table2 className="mr-2 h-4 w-4 text-orange-500" />
                  Voir la grille tarifaire
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleEnvoyerRelance}>
                  <Send className="mr-2 h-4 w-4 text-orange-500" />
                  Envoyer une relance au redevable
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total percu
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              {new Intl.NumberFormat('fr-CD', {
                style: 'currency',
                currency: 'CDF',
                notation: 'compact'
              }).format(totalPaye)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {paiements.filter(p => p.status === 'paye').length} transactions
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              En attente
            </CardTitle>
            <Clock className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">
              {new Intl.NumberFormat('fr-CD', {
                style: 'currency',
                currency: 'CDF',
                notation: 'compact'
              }).format(totalEnAttente)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {paiements.filter(p => p.status === 'en_attente').length} transactions
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total transactions
            </CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{paiements.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Ce mois-ci
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par numero ou reference..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as Paiement['status'] | 'all')}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="paye">Paye</SelectItem>
            <SelectItem value="en_attente">En attente</SelectItem>
            <SelectItem value="echoue">Echoue</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Mobile card view */}
      <div className="space-y-3 md:hidden">
        {filteredPaiements.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center">
            <p className="text-muted-foreground">Aucun paiement trouve</p>
          </div>
        ) : (
          filteredPaiements.map((paiement) => {
            const status = statusConfig[paiement.status]
            const StatusIcon = status.icon
            return (
              <Card key={paiement.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs truncate">{paiement.reference}</span>
                        <Badge variant={status.variant} className="gap-1 text-xs">
                          <StatusIcon className="h-3 w-3" />
                          {status.label}
                        </Badge>
                      </div>
                      <p className="font-medium">{paiement.numero}</p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => handleDownloadReceipt(paiement)}>
                          <Receipt className="mr-2 h-4 w-4" />
                          Telecharger le recu
                        </DropdownMenuItem>
                        {paiement.status === 'en_attente' && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleMarkAsPaid(paiement.id)}>
                              <CheckCircle className="mr-2 h-4 w-4" />
                              Marquer comme paye
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => handleMarkAsFailed(paiement.id)}
                            >
                              <XCircle className="mr-2 h-4 w-4" />
                              Marquer comme echoue
                            </DropdownMenuItem>
                          </>
                        )}
                        {paiement.status === 'echoue' && (
                          <DropdownMenuItem onClick={() => handleRetry(paiement.id)}>
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Reessayer
                          </DropdownMenuItem>
                        )}
                        {can('supprimer') && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => setPaiementToDelete(paiement)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Supprimer
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="mt-3 flex items-center justify-between pt-3 border-t">
                    <div className="text-sm text-muted-foreground">
                      <p>{methodeLabels[paiement.methode]}</p>
                      <p>{paiement.date}</p>
                    </div>
                    <span className="font-semibold">
                      {new Intl.NumberFormat('fr-CD', {
                        style: 'currency',
                        currency: 'CDF',
                        maximumFractionDigits: 0
                      }).format(paiement.montant)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* Desktop table view */}
      <Card className="hidden md:block overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reference</TableHead>
              <TableHead>Dossier</TableHead>
              <TableHead>Montant</TableHead>
              <TableHead className="hidden lg:table-cell">Methode</TableHead>
              <TableHead className="hidden lg:table-cell">Date</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredPaiements.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  Aucun paiement trouve
                </TableCell>
              </TableRow>
            ) : (
              filteredPaiements.map((paiement) => {
                const status = statusConfig[paiement.status]
                const StatusIcon = status.icon
                return (
                  <TableRow key={paiement.id}>
                    <TableCell className="font-mono text-sm whitespace-nowrap">
                      {paiement.reference}
                    </TableCell>
                    <TableCell className="font-medium whitespace-nowrap">{paiement.numero}</TableCell>
                    <TableCell className="font-medium whitespace-nowrap">
                      {new Intl.NumberFormat('fr-CD', {
                        style: 'currency',
                        currency: 'CDF',
                        maximumFractionDigits: 0
                      }).format(paiement.montant)}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{methodeLabels[paiement.methode]}</TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">{paiement.date}</TableCell>
                    <TableCell>
                      <Badge variant={status.variant} className="gap-1">
                        <StatusIcon className="h-3 w-3" />
                        {status.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleDownloadReceipt(paiement)}>
                            <Receipt className="mr-2 h-4 w-4" />
                            Telecharger le recu
                          </DropdownMenuItem>
                          {paiement.status === 'en_attente' && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleMarkAsPaid(paiement.id)}>
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Marquer comme paye
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => handleMarkAsFailed(paiement.id)}
                              >
                                <XCircle className="mr-2 h-4 w-4" />
                                Marquer comme echoue
                              </DropdownMenuItem>
                            </>
                          )}
                          {paiement.status === 'echoue' && (
                            <DropdownMenuItem onClick={() => handleRetry(paiement.id)}>
                              <RefreshCw className="mr-2 h-4 w-4" />
                              Reessayer
                            </DropdownMenuItem>
                          )}
                          {can('supprimer') && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => setPaiementToDelete(paiement)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Supprimer
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enregistrer un paiement</DialogTitle>
            <DialogDescription>
              Enregistrez un nouveau paiement pour un dossier approuve
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Dossier</Label>
              <Select
                value={newPaiement.dossierId}
                onValueChange={(v) => {
                  const dossier = dossiers.find(d => d.id === v)
                  setNewPaiement({
                    ...newPaiement,
                    dossierId: v,
                    montant: dossier?.montant || 0
                  })
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selectionnez un dossier" />
                </SelectTrigger>
                <SelectContent>
                  {availableDossiers.map((dossier) => (
                    <SelectItem key={dossier.id} value={dossier.id}>
                      {dossier.numero} - {dossier.entreprise}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Montant (CDF)</Label>
              <Input
                type="number"
                value={newPaiement.montant || ''}
                onChange={(e) => setNewPaiement({ ...newPaiement, montant: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label>Methode de paiement</Label>
              <Select
                value={newPaiement.methode}
                onValueChange={(v) => setNewPaiement({ ...newPaiement, methode: v as Paiement['methode'] })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mobile_money">Mobile Money</SelectItem>
                  <SelectItem value="carte">Carte bancaire</SelectItem>
                  <SelectItem value="virement">Virement</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleAddPaiement}>
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Envoyer une relance dialog */}
      <Dialog open={relanceDialogOpen} onOpenChange={setRelanceDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Envoyer une relance</DialogTitle>
            <DialogDescription>
              Envoyer un rappel de paiement au redevable
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Paiement concerne *</Label>
              <Select
                value={relanceForm.paiementId}
                onValueChange={(v) => setRelanceForm({ ...relanceForm, paiementId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selectionnez un paiement" />
                </SelectTrigger>
                <SelectContent>
                  {paiements.filter(p => p.status === 'en_attente').map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.reference} - {new Intl.NumberFormat('fr-CD', {
                        style: 'currency',
                        currency: 'CDF',
                        maximumFractionDigits: 0
                      }).format(p.montant)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Message personnalise</Label>
              <Textarea
                value={relanceForm.message}
                onChange={(e) => setRelanceForm({ ...relanceForm, message: e.target.value })}
                placeholder="Message optionnel a inclure dans la relance..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRelanceDialogOpen(false)}>Annuler</Button>
            <Button onClick={handleSubmitRelance}>Envoyer la relance</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!paiementToDelete} onOpenChange={(o) => !o && setPaiementToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce paiement ?</AlertDialogTitle>
            <AlertDialogDescription>
              Le paiement {paiementToDelete?.reference} sera definitivement supprime.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
