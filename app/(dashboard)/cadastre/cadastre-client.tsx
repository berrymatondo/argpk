'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { MapPin, Filter, Layers, Eye, ExternalLink, Download, QrCode, Printer, MoreVertical, Table2, PlusSquare, ClipboardList, Search, Pencil, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import { CadastreMap } from '@/components/cadastre-map'
import { useOpenOnParam } from '@/hooks/use-open-on-param'
import { ExportMenu } from '@/components/export-menu'
import { useProfile } from '@/components/profile-provider'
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
import { communes } from '@/lib/constants'
import { createPanneau, updatePanneau, deletePanneau } from '@/lib/actions'
import type { Dossier, Panneau } from '@/lib/types'

const inOneYear = () => {
  const d = new Date()
  d.setFullYear(d.getFullYear() + 1)
  return d.toISOString().split('T')[0]
}

const emptyPanneau: Omit<Panneau, 'id' | 'latitude' | 'longitude'> = {
  type: 'panneau',
  localisation: '',
  commune: '',
  taille: '',
  proprietaire: '',
  dossierId: '',
  dateInstallation: new Date().toISOString().split('T')[0],
  dateExpiration: inOneYear(),
  status: 'actif',
  qrCode: ''
}

const statusConfig = {
  actif: { label: 'Actif', className: 'bg-primary text-primary-foreground' },
  expire: { label: 'Expire', className: 'bg-accent text-accent-foreground' },
  illegal: { label: 'Illegal', className: 'bg-destructive text-destructive-foreground' }
}

const typeImages: Record<string, string> = {
  panneau: '/images/billboard-urban.jpg',
  enseigne: '/images/street-signage.jpg',
  led: '/images/led-display.jpg',
  affiche: '/images/street-signage.jpg'
}

export default function CadastreClient({
  initialPanneaux,
  dossiers
}: {
  initialPanneaux: Panneau[]
  dossiers: Dossier[]
}) {
  const { can } = useProfile()
  const router = useRouter()
  const [selectedPanneau, setSelectedPanneau] = useState<Panneau | null>(null)
  const [communeFilter, setCommuneFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [qrDialogOpen, setQrDialogOpen] = useState(false)
  const [ajouterPanneauOpen, setAjouterPanneauOpen] = useState(false)

  const [panneaux, setPanneaux] = useState<Panneau[]>(initialPanneaux)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [newPanneau, setNewPanneau] = useState(emptyPanneau)
  const [qrImage, setQrImage] = useState<string | null>(null)

  // Génère l'aperçu du QR code à l'ouverture de la boîte de dialogue
  useEffect(() => {
    if (!qrDialogOpen || !selectedPanneau?.qrCode) {
      setQrImage(null)
      return
    }
    let cancelled = false
    import('@/lib/reports')
      .then(({ qrPreview }) => qrPreview(selectedPanneau))
      .then((url) => { if (!cancelled) setQrImage(url) })
      .catch(() => { if (!cancelled) setQrImage(null) })
    return () => { cancelled = true }
  }, [qrDialogOpen, selectedPanneau])

  const filteredPanneaux = panneaux.filter((p) => {
    const matchesCommune = communeFilter === 'all' || p.commune === communeFilter
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      const matchesSearch =
        p.localisation.toLowerCase().includes(query) ||
        p.type.toLowerCase().includes(query) ||
        p.proprietaire.toLowerCase().includes(query) ||
        p.commune.toLowerCase().includes(query) ||
        p.taille.toLowerCase().includes(query) ||
        p.dateInstallation.includes(query) ||
        p.dateExpiration.includes(query) ||
        (p.qrCode && p.qrCode.toLowerCase().includes(query))
      return matchesCommune && matchesStatus && matchesSearch
    }

    return matchesCommune && matchesStatus
  })

  const stats = {
    total: panneaux.length,
    actifs: panneaux.filter(p => p.status === 'actif').length,
    expires: panneaux.filter(p => p.status === 'expire').length,
    illegaux: panneaux.filter(p => p.status === 'illegal').length
  }

  const handleViewDetails = () => {
    if (selectedPanneau) {
      setDetailDialogOpen(true)
    }
  }

  const handleViewDossier = () => {
    if (selectedPanneau?.dossierId) {
      const dossier = dossiers.find(d => d.id === selectedPanneau.dossierId)
      if (dossier) {
        toast.info('Dossier associe', {
          description: `Dossier ${dossier.numero} - ${dossier.entreprise}`
        })
      }
    } else {
      toast.error('Aucun dossier', {
        description: 'Ce panneau n\'est associe a aucun dossier.'
      })
    }
  }

  const handleLocate = () => {
    if (selectedPanneau) {
      window.open(
        `https://www.google.com/maps?q=${selectedPanneau.latitude},${selectedPanneau.longitude}`,
        '_blank'
      )
      toast.info('Carte ouverte', {
        description: 'La localisation s\'ouvre dans Google Maps.'
      })
    }
  }

  const handleShowQR = () => {
    if (selectedPanneau) {
      setQrDialogOpen(true)
    }
  }

  const handlePrintDetails = async () => {
    if (!selectedPanneau) return
    try {
      const { fichePanneau } = await import('@/lib/reports')
      await fichePanneau(selectedPanneau)
      toast.success('Fiche generee', {
        description: 'La fiche du panneau a ete telechargee en PDF.'
      })
    } catch (e) {
      console.error(e)
      toast.error('Erreur', { description: "La fiche n'a pas pu etre generee." })
    }
  }

  const handleDownloadQR = async () => {
    if (!selectedPanneau?.qrCode) return
    const { telechargerQrPanneau } = await import('@/lib/reports')
    await telechargerQrPanneau(selectedPanneau)
    toast.success('QR Code telecharge', {
      description: `Etiquette ${selectedPanneau.qrCode} telechargee (PNG).`
    })
  }

  const handleExport = async (format: 'pdf' | 'xlsx') => {
    const { exportCadastre } = await import('@/lib/reports')
    const filters = [
      communeFilter !== 'all' && `Commune : ${communeFilter}`,
      statusFilter !== 'all' && `Statut : ${statusConfig[statusFilter as Panneau['status']]?.label ?? statusFilter}`,
      searchQuery.trim() && `Recherche : « ${searchQuery.trim()} »`
    ].filter(Boolean)
    await exportCadastre(filteredPanneaux, format, {
      filterLabel: filters.length ? filters.join(' · ') : 'Toutes les communes'
    })
  }

  const handleResetFilters = () => {
    setCommuneFilter('all')
    setStatusFilter('all')
    setSearchQuery('')
    toast.info('Filtres reinitialises')
  }

  const handleVoirGrilleTarifaire = () => {
    router.push('/grille-tarifaire')
  }

  const handleAjouterPanneau = () => {
    setEditingId(null)
    setNewPanneau(emptyPanneau)
    setAjouterPanneauOpen(true)
  }
  useOpenOnParam(handleAjouterPanneau, can('panneaux.ecrire'))

  const handleEditPanneau = () => {
    if (!selectedPanneau) return
    const { id, latitude, longitude, ...rest } = selectedPanneau
    setEditingId(id)
    setNewPanneau(rest)
    setAjouterPanneauOpen(true)
  }

  const handleSubmitPanneau = async () => {
    if (!newPanneau.localisation || !newPanneau.commune || !newPanneau.proprietaire) {
      toast.error('Erreur', { description: 'Veuillez remplir tous les champs obligatoires.' })
      return
    }

    if (editingId) {
      const res = await updatePanneau(editingId, newPanneau)
      if (!res.ok) return toast.error('Erreur', { description: res.error })
      setPanneaux((prev) => prev.map((p) => (p.id === editingId ? res.data : p)))
      setSelectedPanneau(res.data)
      toast.success('Panneau modifie', { description: 'Les modifications ont ete enregistrees.' })
    } else {
      const res = await createPanneau({
        ...newPanneau,
        latitude: -4.32 + Math.random() * 0.1,
        longitude: 15.27 + Math.random() * 0.08
      })
      if (!res.ok) return toast.error('Erreur', { description: res.error })
      setPanneaux((prev) => [res.data, ...prev])
      setSelectedPanneau(res.data)
      toast.success('Panneau ajoute', {
        description: 'Le panneau a ete enregistre dans le cadastre.'
      })
    }
    setAjouterPanneauOpen(false)
    setEditingId(null)
    setNewPanneau(emptyPanneau)
  }

  const handleDeletePanneau = async () => {
    if (!selectedPanneau) return
    const res = await deletePanneau(selectedPanneau.id)
    setDeleteDialogOpen(false)
    if (!res.ok) return toast.error('Erreur', { description: res.error })
    setPanneaux((prev) => prev.filter((p) => p.id !== res.data.id))
    setSelectedPanneau(null)
    toast.success('Panneau supprime', { description: 'Le panneau a ete retire du cadastre.' })
  }

  const handleVoirInspections = () => {
    router.push('/inspections')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Cadastre publicitaire</h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Visualisation geographique des installations publicitaires
            </p>
          </div>
          <div className="flex gap-2">
            <ExportMenu onExport={handleExport} label={`${filteredPanneaux.length} panneau(x)`} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleVoirGrilleTarifaire}>
                  <Table2 className="mr-2 h-4 w-4 text-orange-500" />
                  Voir la grille tarifaire
                </DropdownMenuItem>
                {can('panneaux.ecrire') && (
                  <DropdownMenuItem onClick={handleAjouterPanneau}>
                    <PlusSquare className="mr-2 h-4 w-4 text-orange-500" />
                    Ajouter un panneau
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={handleVoirInspections}>
                  <ClipboardList className="mr-2 h-4 w-4 text-orange-500" />
                  Voir les inspections
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setStatusFilter('all')}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setStatusFilter('actif')}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-primary">Actifs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{stats.actifs}</div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setStatusFilter('expire')}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-accent">Expires</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">{stats.expires}</div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setStatusFilter('illegal')}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-destructive">Illegaux</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats.illegaux}</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-4">
        <div className="space-y-4">
          {/* Search input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Rechercher par localisation, type, proprietaire, commune..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            <Select value={communeFilter} onValueChange={setCommuneFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Commune" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les communes</SelectItem>
                {communes.slice(0, 10).map((commune) => (
                  <SelectItem key={commune} value={commune}>
                    {commune}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[150px]">
                <Layers className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous</SelectItem>
                <SelectItem value="actif">Actifs</SelectItem>
                <SelectItem value="expire">Expires</SelectItem>
                <SelectItem value="illegal">Illegaux</SelectItem>
              </SelectContent>
            </Select>
            {(communeFilter !== 'all' || statusFilter !== 'all' || searchQuery.trim()) && (
              <Button variant="ghost" onClick={handleResetFilters} className="w-full sm:w-auto">
                Reinitialiser
              </Button>
            )}
          </div>

          <div className="text-sm text-muted-foreground">
            {filteredPanneaux.length} panneau{filteredPanneaux.length > 1 ? 'x' : ''} affiche{filteredPanneaux.length > 1 ? 's' : ''}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <CadastreMap
            panneaux={filteredPanneaux}
            onSelect={setSelectedPanneau}
            selectedId={selectedPanneau?.id}
          />

          <Card className="order-first lg:order-last">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="h-4 w-4" />
                {selectedPanneau ? 'Details du panneau' : 'Selectionnez un panneau'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedPanneau ? (
                <div className="space-y-4">
                  <div>
                    <Badge className={statusConfig[selectedPanneau.status].className}>
                      {statusConfig[selectedPanneau.status].label}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div>
                      <span className="text-muted-foreground block">Type</span>
                      <span className="font-medium capitalize">{selectedPanneau.type}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Taille</span>
                      <span className="font-medium">{selectedPanneau.taille}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Commune</span>
                      <span className="font-medium">{selectedPanneau.commune}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Proprietaire</span>
                      <span className="font-medium truncate">{selectedPanneau.proprietaire}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Installation</span>
                      <span className="font-medium">{selectedPanneau.dateInstallation}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Expiration</span>
                      <span className="font-medium">{selectedPanneau.dateExpiration}</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t">
                    <p className="text-sm text-muted-foreground">{selectedPanneau.localisation}</p>
                  </div>
                  {selectedPanneau.qrCode && (
                    <p className="text-xs text-muted-foreground">Code QR: {selectedPanneau.qrCode}</p>
                  )}
                  <div className="space-y-2 pt-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" size="sm" onClick={handleViewDetails}>
                        <Eye className="mr-2 h-4 w-4" />
                        Details
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleLocate}>
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Localiser
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" size="sm" onClick={handleShowQR}>
                        <QrCode className="mr-2 h-4 w-4" />
                        QR Code
                      </Button>
                      <Button variant="outline" size="sm" onClick={handlePrintDetails}>
                        <Printer className="mr-2 h-4 w-4" />
                        Imprimer
                      </Button>
                    </div>
                    <Button className="w-full" size="sm" onClick={handleViewDossier}>
                      Voir le dossier
                    </Button>
                    <div className="grid grid-cols-2 gap-2">
                      {can('panneaux.ecrire') && (
                        <Button variant="outline" size="sm" onClick={handleEditPanneau}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Modifier
                        </Button>
                      )}
                      {can('supprimer') && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteDialogOpen(true)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Supprimer
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Cliquez sur un marqueur sur la carte pour voir les details de l&apos;installation publicitaire.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Details du panneau</DialogTitle>
            <DialogDescription>
              {selectedPanneau?.localisation}
            </DialogDescription>
          </DialogHeader>
          {selectedPanneau && (
            <div className="space-y-4 py-4">
              <div className="relative aspect-video rounded-lg overflow-hidden group">
                <Image
                  src={typeImages[selectedPanneau.type] || typeImages.panneau}
                  alt={`Panneau ${selectedPanneau.type}`}
                  fill
                  className="object-cover"
                />
                {/* Gradient overlay for better contrast */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
                {/* Info overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <p className="text-white font-semibold text-sm drop-shadow-lg">
                    {selectedPanneau.type.charAt(0).toUpperCase() + selectedPanneau.type.slice(1).replace('_', ' ')}
                  </p>
                  <p className="text-white/80 text-xs drop-shadow">
                    {selectedPanneau.taille}
                  </p>
                </div>
                {/* Status badge */}
                <Badge className={`absolute top-3 right-3 ${statusConfig[selectedPanneau.status].className}`}>
                  {statusConfig[selectedPanneau.status].label}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Statut</span>
                <Badge className={statusConfig[selectedPanneau.status].className}>
                  {statusConfig[selectedPanneau.status].label}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Type</p>
                  <p className="font-medium capitalize">{selectedPanneau.type}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Dimensions</p>
                  <p className="font-medium">{selectedPanneau.taille}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Proprietaire</p>
                  <p className="font-medium">{selectedPanneau.proprietaire}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Commune</p>
                  <p className="font-medium">{selectedPanneau.commune}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Installation</p>
                  <p className="font-medium">{selectedPanneau.dateInstallation}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Expiration</p>
                  <p className="font-medium">{selectedPanneau.dateExpiration}</p>
                </div>
              </div>
              <div>
                <p className="text-muted-foreground text-sm">Coordonnees GPS</p>
                <p className="font-mono text-sm">
                  {selectedPanneau.latitude.toFixed(6)}, {selectedPanneau.longitude.toFixed(6)}
                </p>
              </div>
              {selectedPanneau.qrCode && (
                <div>
                  <p className="text-muted-foreground text-sm">Code QR</p>
                  <p className="font-mono text-sm">{selectedPanneau.qrCode}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailDialogOpen(false)}>
              Fermer
            </Button>
            <Button onClick={handlePrintDetails}>
              <Printer className="mr-2 h-4 w-4" />
              Imprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={qrDialogOpen} onOpenChange={setQrDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Code QR</DialogTitle>
            <DialogDescription>
              {selectedPanneau?.qrCode || 'Non attribue'}
            </DialogDescription>
          </DialogHeader>
          <div className="py-8">
            <div className="flex flex-col items-center justify-center">
              {selectedPanneau?.qrCode ? (
                <>
                  <div className="h-52 w-52 rounded-xl bg-white p-3 shadow-sm ring-1 ring-border flex items-center justify-center">
                    {qrImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={qrImage} alt={`QR code ${selectedPanneau.qrCode}`} className="h-full w-full" />
                    ) : (
                      <QrCode className="h-24 w-24 text-muted-foreground animate-pulse" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-4 text-center">
                    Code: {selectedPanneau.qrCode}
                  </p>
                </>
              ) : (
                <div className="text-center">
                  <QrCode className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-sm text-muted-foreground">
                    Aucun code QR attribue a ce panneau
                  </p>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQrDialogOpen(false)}>
              Fermer
            </Button>
            {selectedPanneau?.qrCode && (
              <Button onClick={handleDownloadQR}>
                <Download className="mr-2 h-4 w-4" />
                Telecharger
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ajouter un panneau dialog */}
      <Dialog open={ajouterPanneauOpen} onOpenChange={setAjouterPanneauOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? 'Modifier le panneau' : 'Ajouter un panneau'}</DialogTitle>
            <DialogDescription>
              {editingId
                ? 'Mettez a jour les informations du panneau'
                : 'Enregistrez un nouveau panneau publicitaire dans le cadastre'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Type de panneau *</Label>
              <Select
                value={newPanneau.type}
                onValueChange={(v) => setNewPanneau({ ...newPanneau, type: v as Panneau['type'] })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="panneau">Panneau</SelectItem>
                  <SelectItem value="led">Ecran LED</SelectItem>
                  <SelectItem value="enseigne">Enseigne</SelectItem>
                  <SelectItem value="affiche">Affiche</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Localisation *</Label>
              <Input
                value={newPanneau.localisation}
                onChange={(e) => setNewPanneau({ ...newPanneau, localisation: e.target.value })}
                placeholder="Avenue, rue, point de repere..."
              />
            </div>
            <div className="space-y-2">
              <Label>Commune *</Label>
              <Select
                value={newPanneau.commune}
                onValueChange={(v) => setNewPanneau({ ...newPanneau, commune: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selectionnez une commune" />
                </SelectTrigger>
                <SelectContent>
                  {communes.slice(0, 10).map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Dimensions</Label>
              <Input
                value={newPanneau.taille}
                onChange={(e) => setNewPanneau({ ...newPanneau, taille: e.target.value })}
                placeholder="ex: 12m x 4m"
              />
            </div>
            <div className="space-y-2">
              <Label>Proprietaire *</Label>
              <Input
                value={newPanneau.proprietaire}
                onChange={(e) => setNewPanneau({ ...newPanneau, proprietaire: e.target.value })}
                placeholder="Nom du proprietaire ou entreprise"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date d&apos;installation</Label>
                <Input
                  type="date"
                  value={newPanneau.dateInstallation}
                  onChange={(e) => setNewPanneau({ ...newPanneau, dateInstallation: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Date d&apos;expiration</Label>
                <Input
                  type="date"
                  value={newPanneau.dateExpiration}
                  onChange={(e) => setNewPanneau({ ...newPanneau, dateExpiration: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Statut</Label>
                <Select
                  value={newPanneau.status}
                  onValueChange={(v) => setNewPanneau({ ...newPanneau, status: v as Panneau['status'] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="actif">Actif</SelectItem>
                    <SelectItem value="expire">Expire</SelectItem>
                    <SelectItem value="illegal">Illegal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Dossier associe</Label>
                <Select
                  value={newPanneau.dossierId || 'none'}
                  onValueChange={(v) => setNewPanneau({ ...newPanneau, dossierId: v === 'none' ? '' : v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Aucun</SelectItem>
                    {dossiers.map((d) => (
                      <SelectItem key={d.id} value={d.id}>{d.numero}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Code QR</Label>
              <Input
                value={newPanneau.qrCode}
                onChange={(e) => setNewPanneau({ ...newPanneau, qrCode: e.target.value })}
                placeholder="ARGPK-P006-2026"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAjouterPanneauOpen(false)}>Annuler</Button>
            <Button onClick={handleSubmitPanneau}>{editingId ? 'Enregistrer' : 'Ajouter'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce panneau ?</AlertDialogTitle>
            <AlertDialogDescription>
              Le panneau situe a {selectedPanneau?.localisation} sera definitivement retire du cadastre.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePanneau}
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
