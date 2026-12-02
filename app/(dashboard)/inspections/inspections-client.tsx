'use client'

import { useState } from 'react'
import Image from 'next/image'
import { AlertTriangle, Search, Plus, MapPin, Camera, FileWarning, MoreHorizontal, MoreVertical, CheckCircle, Trash2, ExternalLink, XCircle, Hammer, CalendarClock, FileCheck, Send, UserPlus, Users, Pencil, FileDown } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
import { Label } from '@/components/ui/label'
import { ExportMenu } from '@/components/export-menu'
import { useProfile } from '@/components/profile-provider'
import { Textarea } from '@/components/ui/textarea'
import { useOpenOnParam } from '@/hooks/use-open-on-param'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { communes } from '@/lib/constants'
import { createInfraction, updateInfraction, deleteInfraction } from '@/lib/actions'
import type { Infraction } from '@/lib/types'

const typeConfig: Record<Infraction['type'], { label: string; color: string }> = {
  sans_autorisation: { label: 'Sans autorisation', color: 'bg-destructive text-destructive-foreground' },
  zone_interdite: { label: 'Zone interdite', color: 'bg-destructive text-destructive-foreground' },
  non_conforme: { label: 'Non conforme', color: 'bg-accent text-accent-foreground' },
  expiration: { label: 'Autorisation expiree', color: 'bg-accent text-accent-foreground' }
}

const statusConfig: Record<Infraction['status'], { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  constate: { label: 'Constate', variant: 'outline' },
  notifie: { label: 'Notifie', variant: 'secondary' },
  paye: { label: 'Amende payee', variant: 'default' },
  demolition: { label: 'Demolition', variant: 'destructive' }
}

const inspecteurs = [
  'Marie Kabongo',
  'Patrick Lumumba',
  'Jean Kasongo',
  'Pierre Mutombo',
  'Anne Mbuyi'
]

export default function InspectionsClient({ initialInfractions }: { initialInfractions: Infraction[] }) {
  const { can } = useProfile()
  const router = useRouter()
  const [infractions, setInfractions] = useState<Infraction[]>(initialInfractions)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<Infraction['status'] | 'all'>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [photoDialogOpen, setPhotoDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedInfraction, setSelectedInfraction] = useState<Infraction | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)

  // Action dialog states
  const [programmerInspectionOpen, setProgrammerInspectionOpen] = useState(false)
  const [accorderAutorisationOpen, setAccorderAutorisationOpen] = useState(false)
  const [envoyerPVOpen, setEnvoyerPVOpen] = useState(false)
  const [affecterMissionOpen, setAffecterMissionOpen] = useState(false)
  const [ajouterExploitantOpen, setAjouterExploitantOpen] = useState(false)

  const [newInfraction, setNewInfraction] = useState({
    type: 'sans_autorisation' as Infraction['type'],
    localisation: '',
    commune: '',
    description: '',
    amende: 500000
  })

  // Form states for dialogs
  const [inspectionForm, setInspectionForm] = useState({
    localisation: '',
    commune: '',
    date: '',
    motif: ''
  })

  const [autorisationForm, setAutorisationForm] = useState({
    infractionId: '',
    demandeur: '',
    conditions: ''
  })

  const [pvForm, setPvForm] = useState({
    infractionId: '',
    destinataire: '',
    observations: ''
  })

  const [missionForm, setMissionForm] = useState({
    inspecteur: '',
    zone: '',
    date: '',
    objectif: ''
  })

  const [exploitantForm, setExploitantForm] = useState({
    nom: '',
    entreprise: '',
    telephone: '',
    email: ''
  })

  const filteredInfractions = infractions.filter((inf) => {
    const matchesSearch =
      inf.localisation.toLowerCase().includes(search.toLowerCase()) ||
      inf.commune.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'all' || inf.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const stats = {
    total: infractions.length,
    aTraiter: infractions.filter(i => i.status === 'constate' || i.status === 'notifie').length,
    amendesTotal: infractions.reduce((acc, i) => acc + i.amende, 0),
    amendesPayees: infractions.filter(i => i.status === 'paye').reduce((acc, i) => acc + i.amende, 0)
  }

  const emptyInfraction = {
    type: 'sans_autorisation' as Infraction['type'],
    localisation: '',
    commune: '',
    description: '',
    amende: 500000
  }

  const handleOpenCreate = () => {
    setEditingId(null)
    setNewInfraction(emptyInfraction)
    setDialogOpen(true)
  }
  useOpenOnParam(handleOpenCreate, can('infractions.ecrire'))

  const handleEditClick = (infraction: Infraction) => {
    setEditingId(infraction.id)
    setNewInfraction({
      type: infraction.type,
      localisation: infraction.localisation,
      commune: infraction.commune,
      description: infraction.description,
      amende: infraction.amende
    })
    setDialogOpen(true)
  }

  const handleAddInfraction = async () => {
    if (!newInfraction.localisation || !newInfraction.commune || !newInfraction.description) {
      toast.error('Erreur', { description: 'Veuillez remplir tous les champs obligatoires.' })
      return
    }

    if (editingId) {
      const res = await updateInfraction(editingId, newInfraction)
      if (!res.ok) return toast.error('Erreur', { description: res.error })
      setInfractions((prev) => prev.map((inf) => (inf.id === editingId ? res.data : inf)))
      toast.success('Infraction modifiee', { description: 'Les modifications ont ete enregistrees.' })
    } else {
      const res = await createInfraction({
        ...newInfraction,
        latitude: -4.32 + Math.random() * 0.1,
        longitude: 15.3 + Math.random() * 0.05,
        agent: 'Marie Kabongo'
      })
      if (!res.ok) return toast.error('Erreur', { description: res.error })
      setInfractions((prev) => [res.data, ...prev])
      toast.success('Infraction signalee', {
        description: 'L\'infraction a ete enregistree avec succes.'
      })
    }
    setDialogOpen(false)
    setEditingId(null)
    setNewInfraction(emptyInfraction)
  }

  const handleUpdateStatus = async (id: string, newStatus: Infraction['status']) => {
    const res = await updateInfraction(id, { status: newStatus })
    if (!res.ok) {
      toast.error('Erreur', { description: res.error })
      return false
    }
    setInfractions((prev) => prev.map((inf) => (inf.id === id ? res.data : inf)))

    const statusMessages: Record<Infraction['status'], string> = {
      constate: 'L\'infraction a ete marquee comme constatee.',
      notifie: 'Le contrevenant a ete notifie.',
      paye: 'L\'amende a ete payee.',
      demolition: 'L\'installation a ete demolie.'
    }

    toast.success('Statut mis a jour', {
      description: statusMessages[newStatus]
    })
    return true
  }

  const handleDelete = async (id: string) => {
    const res = await deleteInfraction(id)
    setDeleteDialogOpen(false)
    setSelectedInfraction(null)
    if (!res.ok) return toast.error('Erreur', { description: res.error })
    setInfractions((prev) => prev.filter((inf) => inf.id !== id))
    toast.success('Infraction supprimee', {
      description: 'L\'infraction a ete retiree du systeme.'
    })
  }

  const handleViewPhotos = (infraction: Infraction) => {
    setSelectedInfraction(infraction)
    setPhotoDialogOpen(true)
  }

  const handleLocate = (infraction: Infraction) => {
    window.open(
      `https://www.google.com/maps?q=${infraction.latitude},${infraction.longitude}`,
      '_blank'
    )
    toast.info('Carte ouverte', {
      description: 'La localisation s\'ouvre dans Google Maps.'
    })
  }

  const handleDeleteClick = (infraction: Infraction) => {
    setSelectedInfraction(infraction)
    setDeleteDialogOpen(true)
  }

  const handleProgrammerInspection = () => {
    setProgrammerInspectionOpen(true)
  }

  const handleSubmitInspection = () => {
    if (!inspectionForm.localisation || !inspectionForm.commune || !inspectionForm.date) {
      toast.error('Erreur', { description: 'Veuillez remplir tous les champs obligatoires.' })
      return
    }
    toast.success('Inspection programmee', {
      description: `L'inspection a ete programmee pour le ${inspectionForm.date} a ${inspectionForm.commune}.`
    })
    setProgrammerInspectionOpen(false)
    setInspectionForm({ localisation: '', commune: '', date: '', motif: '' })
  }

  const handleAccorderAutorisation = () => {
    setAccorderAutorisationOpen(true)
  }

  const handleSubmitAutorisation = async () => {
    if (!autorisationForm.infractionId || !autorisationForm.demandeur) {
      toast.error('Erreur', { description: 'Veuillez remplir tous les champs obligatoires.' })
      return
    }
    const res = await updateInfraction(autorisationForm.infractionId, { status: 'paye' })
    if (!res.ok) return toast.error('Erreur', { description: res.error })
    setInfractions((prev) => prev.map((inf) => (inf.id === res.data.id ? res.data : inf)))
    toast.success('Autorisation accordee', {
      description: `Une autorisation a ete accordee a ${autorisationForm.demandeur}.`
    })
    setAccorderAutorisationOpen(false)
    setAutorisationForm({ infractionId: '', demandeur: '', conditions: '' })
  }

  const handleEnvoyerPV = () => {
    setEnvoyerPVOpen(true)
  }

  const handleDownloadPV = async (infraction: Infraction, extra: { destinataire?: string; observations?: string } = {}) => {
    try {
      const { pvInfraction } = await import('@/lib/reports')
      await pvInfraction(infraction, extra)
      return true
    } catch (e) {
      console.error(e)
      toast.error('Erreur', { description: "Le PV n'a pas pu etre genere." })
      return false
    }
  }

  const handleExport = async (format: 'pdf' | 'xlsx') => {
    const { exportInfractions } = await import('@/lib/reports')
    const filters = [
      statusFilter !== 'all' && `Suite : ${statusConfig[statusFilter].label}`,
      search && `Recherche : « ${search} »`
    ].filter(Boolean)
    await exportInfractions(filteredInfractions, format, {
      filterLabel: filters.length ? filters.join(' · ') : 'Toutes les infractions'
    })
  }

  const handleSubmitPV = async () => {
    if (!pvForm.infractionId || !pvForm.destinataire) {
      toast.error('Erreur', { description: 'Veuillez remplir tous les champs obligatoires.' })
      return
    }
    const infraction = infractions.find(i => i.id === pvForm.infractionId)
    if (!infraction) return
    const ok = await handleDownloadPV(infraction, { destinataire: pvForm.destinataire, observations: pvForm.observations })
    if (!ok) return
    toast.success('PV genere', {
      description: `Le PV destine a ${pvForm.destinataire} pour l'infraction a ${infraction.localisation} a ete telecharge en PDF.`
    })
    setEnvoyerPVOpen(false)
    setPvForm({ infractionId: '', destinataire: '', observations: '' })
  }

  const handleAffecterMission = () => {
    setAffecterMissionOpen(true)
  }

  const handleSubmitMission = () => {
    if (!missionForm.inspecteur || !missionForm.zone || !missionForm.date) {
      toast.error('Erreur', { description: 'Veuillez remplir tous les champs obligatoires.' })
      return
    }
    toast.success('Mission affectee', {
      description: `La mission a ete affectee a ${missionForm.inspecteur} pour le ${missionForm.date}.`
    })
    setAffecterMissionOpen(false)
    setMissionForm({ inspecteur: '', zone: '', date: '', objectif: '' })
  }

  const handleAjouterExploitant = () => {
    setAjouterExploitantOpen(true)
  }

  const handleSubmitExploitant = () => {
    if (!exploitantForm.nom || !exploitantForm.entreprise || !exploitantForm.telephone) {
      toast.error('Erreur', { description: 'Veuillez remplir tous les champs obligatoires.' })
      return
    }
    toast.success('Exploitant ajoute', {
      description: `${exploitantForm.nom} de ${exploitantForm.entreprise} a ete ajoute au registre.`
    })
    setAjouterExploitantOpen(false)
    setExploitantForm({ nom: '', entreprise: '', telephone: '', email: '' })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">Inspections et Infractions</h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Controle terrain et gestion des infractions
            </p>
          </div>
          <div className="flex gap-2">
            <ExportMenu onExport={handleExport} label={`${filteredInfractions.length} infraction(s)`} />
            {can('infractions.ecrire') && (
              <Button onClick={handleOpenCreate}>
                <Plus className="mr-2 h-4 w-4" />
                Signaler une infraction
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
                <DropdownMenuItem onClick={handleProgrammerInspection}>
                  <CalendarClock className="mr-2 h-4 w-4 text-orange-500" />
                  Programmer une inspection
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleAccorderAutorisation}>
                  <FileCheck className="mr-2 h-4 w-4 text-orange-500" />
                  Accorder une autorisation
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleEnvoyerPV}>
                  <Send className="mr-2 h-4 w-4 text-orange-500" />
                  Envoyer un PV
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleAffecterMission}>
                  <Users className="mr-2 h-4 w-4 text-orange-500" />
                  Affecter une mission a un inspecteur
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleAjouterExploitant}>
                  <UserPlus className="mr-2 h-4 w-4 text-orange-500" />
                  Ajouter un exploitant
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total infractions
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              A traiter
            </CardTitle>
            <FileWarning className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">{stats.aTraiter}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Amendes totales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Intl.NumberFormat('fr-CD', {
                style: 'currency',
                currency: 'CDF',
                notation: 'compact'
              }).format(stats.amendesTotal)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-primary">
              Amendes percues
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              {new Intl.NumberFormat('fr-CD', {
                style: 'currency',
                currency: 'CDF',
                notation: 'compact'
              }).format(stats.amendesPayees)}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par localisation ou commune..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as Infraction['status'] | 'all')}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="constate">Constate</SelectItem>
            <SelectItem value="notifie">Notifie</SelectItem>
            <SelectItem value="paye">Amende payee</SelectItem>
            <SelectItem value="demolition">Demolition</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="text-sm text-muted-foreground">
        {filteredInfractions.length} infraction{filteredInfractions.length > 1 ? 's' : ''} trouvee{filteredInfractions.length > 1 ? 's' : ''}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filteredInfractions.map((infraction) => {
          const type = typeConfig[infraction.type]
          const status = statusConfig[infraction.status]
          return (
            <Card key={infraction.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <Badge className={type.color}>{type.label}</Badge>
                  <div className="flex items-center gap-2">
                    <Badge variant={status.variant}>{status.label}</Badge>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {can('infractions.ecrire') && infraction.status === 'constate' && (
                          <DropdownMenuItem onClick={() => handleUpdateStatus(infraction.id, 'notifie')}>
                            <FileWarning className="mr-2 h-4 w-4" />
                            Notifier le contrevenant
                          </DropdownMenuItem>
                        )}
                        {can('infractions.ecrire') && infraction.status === 'notifie' && (
                          <>
                            <DropdownMenuItem onClick={() => handleUpdateStatus(infraction.id, 'paye')}>
                              <CheckCircle className="mr-2 h-4 w-4" />
                              Marquer amende payee
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleUpdateStatus(infraction.id, 'demolition')}>
                              <Hammer className="mr-2 h-4 w-4" />
                              Ordonner demolition
                            </DropdownMenuItem>
                          </>
                        )}
                        <DropdownMenuItem onClick={() => handleDownloadPV(infraction)}>
                          <FileDown className="mr-2 h-4 w-4" />
                          Telecharger le PV
                        </DropdownMenuItem>
                        {can('infractions.ecrire') && (
                          <DropdownMenuItem onClick={() => handleEditClick(infraction)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Modifier
                          </DropdownMenuItem>
                        )}
                        {can('supprimer') && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => handleDeleteClick(infraction)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Supprimer
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                <CardTitle className="text-base mt-2">{infraction.localisation}</CardTitle>
                <CardDescription className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {infraction.commune}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">{infraction.description}</p>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Amende:</span>
                  <span className="font-semibold">
                    {new Intl.NumberFormat('fr-CD', {
                      style: 'currency',
                      currency: 'CDF',
                      maximumFractionDigits: 0
                    }).format(infraction.amende)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Date:</span>
                  <span>{infraction.dateConstat}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Agent:</span>
                  <span>{infraction.agent}</span>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleViewPhotos(infraction)}
                  >
                    <Camera className="mr-2 h-4 w-4" />
                    Photos
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleLocate(infraction)}
                  >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Localiser
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {filteredInfractions.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
          <AlertTriangle className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-lg font-medium">Aucune infraction trouvee</p>
          <p className="text-sm text-muted-foreground">
            Modifiez vos filtres ou signalez une nouvelle infraction
          </p>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? 'Modifier l\'infraction' : 'Signaler une infraction'}</DialogTitle>
            <DialogDescription>
              {editingId
                ? 'Mettez a jour les informations de l\'infraction'
                : 'Enregistrez une nouvelle infraction constatee sur le terrain'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Type d&apos;infraction *</Label>
              <Select
                value={newInfraction.type}
                onValueChange={(v) => setNewInfraction({ ...newInfraction, type: v as Infraction['type'] })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sans_autorisation">Sans autorisation</SelectItem>
                  <SelectItem value="zone_interdite">Zone interdite</SelectItem>
                  <SelectItem value="non_conforme">Non conforme</SelectItem>
                  <SelectItem value="expiration">Autorisation expiree</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Localisation *</Label>
              <Input
                value={newInfraction.localisation}
                onChange={(e) => setNewInfraction({ ...newInfraction, localisation: e.target.value })}
                placeholder="Avenue, rue, point de repere..."
              />
            </div>
            <div className="space-y-2">
              <Label>Commune *</Label>
              <Select
                value={newInfraction.commune}
                onValueChange={(v) => setNewInfraction({ ...newInfraction, commune: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selectionnez une commune" />
                </SelectTrigger>
                <SelectContent>
                  {communes.map((commune) => (
                    <SelectItem key={commune} value={commune}>
                      {commune}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Description *</Label>
              <Textarea
                value={newInfraction.description}
                onChange={(e) => setNewInfraction({ ...newInfraction, description: e.target.value })}
                placeholder="Decrivez l'infraction constatee..."
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label>Montant de l&apos;amende (CDF)</Label>
              <Input
                type="number"
                value={newInfraction.amende}
                onChange={(e) => setNewInfraction({ ...newInfraction, amende: Number(e.target.value) })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleAddInfraction}>
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={photoDialogOpen} onOpenChange={setPhotoDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Photos de l&apos;infraction</DialogTitle>
            <DialogDescription>
              {selectedInfraction?.localisation}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="relative aspect-video rounded-lg overflow-hidden group">
              <Image
                src="/images/inspection-team.jpg"
                alt="Photo d'inspection"
                fill
                className="object-cover"
              />
              {/* Gradient overlay for better contrast */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
              {/* Info overlay */}
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-white font-semibold drop-shadow-lg">
                      Constat d&apos;infraction
                    </p>
                    <p className="text-white/80 text-sm drop-shadow">
                      {selectedInfraction?.localisation}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-white/80 text-xs drop-shadow">
                      {selectedInfraction?.dateConstat}
                    </p>
                  </div>
                </div>
              </div>
              {/* Type badge */}
              {selectedInfraction && (
                <span className="absolute top-3 left-3 bg-destructive text-destructive-foreground text-xs font-medium px-2 py-1 rounded">
                  {selectedInfraction.type.replace('_', ' ').charAt(0).toUpperCase() + selectedInfraction.type.slice(1).replace('_', ' ')}
                </span>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPhotoDialogOpen(false)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Etes-vous sur de vouloir supprimer cette infraction ? Cette action est irreversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => selectedInfraction && handleDelete(selectedInfraction.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Programmer une inspection dialog */}
      <Dialog open={programmerInspectionOpen} onOpenChange={setProgrammerInspectionOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Programmer une inspection</DialogTitle>
            <DialogDescription>
              Planifiez une nouvelle inspection sur le terrain
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Zone a inspecter *</Label>
              <Input
                value={inspectionForm.localisation}
                onChange={(e) => setInspectionForm({ ...inspectionForm, localisation: e.target.value })}
                placeholder="Zone ou adresse"
              />
            </div>
            <div className="space-y-2">
              <Label>Commune *</Label>
              <Select
                value={inspectionForm.commune}
                onValueChange={(v) => setInspectionForm({ ...inspectionForm, commune: v })}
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
              <Label>Date de l&apos;inspection *</Label>
              <Input
                type="date"
                value={inspectionForm.date}
                onChange={(e) => setInspectionForm({ ...inspectionForm, date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Motif</Label>
              <Textarea
                value={inspectionForm.motif}
                onChange={(e) => setInspectionForm({ ...inspectionForm, motif: e.target.value })}
                placeholder="Raison de l'inspection..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProgrammerInspectionOpen(false)}>Annuler</Button>
            <Button onClick={handleSubmitInspection}>Programmer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Accorder une autorisation dialog */}
      <Dialog open={accorderAutorisationOpen} onOpenChange={setAccorderAutorisationOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Accorder une autorisation</DialogTitle>
            <DialogDescription>
              Regulariser une infraction en accordant une autorisation
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Infraction concernee *</Label>
              <Select
                value={autorisationForm.infractionId}
                onValueChange={(v) => setAutorisationForm({ ...autorisationForm, infractionId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selectionnez une infraction" />
                </SelectTrigger>
                <SelectContent>
                  {infractions.filter(i => i.status === 'constate' || i.status === 'notifie').map((inf) => (
                    <SelectItem key={inf.id} value={inf.id}>
                      {inf.localisation} - {inf.commune}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Demandeur *</Label>
              <Input
                value={autorisationForm.demandeur}
                onChange={(e) => setAutorisationForm({ ...autorisationForm, demandeur: e.target.value })}
                placeholder="Nom du demandeur"
              />
            </div>
            <div className="space-y-2">
              <Label>Conditions</Label>
              <Textarea
                value={autorisationForm.conditions}
                onChange={(e) => setAutorisationForm({ ...autorisationForm, conditions: e.target.value })}
                placeholder="Conditions de l'autorisation..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAccorderAutorisationOpen(false)}>Annuler</Button>
            <Button onClick={handleSubmitAutorisation}>Accorder</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Envoyer un PV dialog */}
      <Dialog open={envoyerPVOpen} onOpenChange={setEnvoyerPVOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Envoyer un PV</DialogTitle>
            <DialogDescription>
              Envoyer un proces-verbal au contrevenant
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Infraction concernee *</Label>
              <Select
                value={pvForm.infractionId}
                onValueChange={(v) => setPvForm({ ...pvForm, infractionId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selectionnez une infraction" />
                </SelectTrigger>
                <SelectContent>
                  {infractions.map((inf) => (
                    <SelectItem key={inf.id} value={inf.id}>
                      {inf.localisation} - {inf.commune}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Destinataire *</Label>
              <Input
                value={pvForm.destinataire}
                onChange={(e) => setPvForm({ ...pvForm, destinataire: e.target.value })}
                placeholder="Nom ou adresse du destinataire"
              />
            </div>
            <div className="space-y-2">
              <Label>Observations</Label>
              <Textarea
                value={pvForm.observations}
                onChange={(e) => setPvForm({ ...pvForm, observations: e.target.value })}
                placeholder="Observations supplementaires..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEnvoyerPVOpen(false)}>Annuler</Button>
            <Button onClick={handleSubmitPV}>Envoyer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Affecter une mission dialog */}
      <Dialog open={affecterMissionOpen} onOpenChange={setAffecterMissionOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Affecter une mission</DialogTitle>
            <DialogDescription>
              Assigner une mission d&apos;inspection a un agent
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Inspecteur *</Label>
              <Select
                value={missionForm.inspecteur}
                onValueChange={(v) => setMissionForm({ ...missionForm, inspecteur: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selectionnez un inspecteur" />
                </SelectTrigger>
                <SelectContent>
                  {inspecteurs.map((insp) => (
                    <SelectItem key={insp} value={insp}>{insp}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Zone d&apos;intervention *</Label>
              <Select
                value={missionForm.zone}
                onValueChange={(v) => setMissionForm({ ...missionForm, zone: v })}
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
              <Label>Date de la mission *</Label>
              <Input
                type="date"
                value={missionForm.date}
                onChange={(e) => setMissionForm({ ...missionForm, date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Objectif</Label>
              <Textarea
                value={missionForm.objectif}
                onChange={(e) => setMissionForm({ ...missionForm, objectif: e.target.value })}
                placeholder="Objectifs de la mission..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAffecterMissionOpen(false)}>Annuler</Button>
            <Button onClick={handleSubmitMission}>Affecter</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ajouter un exploitant dialog */}
      <Dialog open={ajouterExploitantOpen} onOpenChange={setAjouterExploitantOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter un exploitant</DialogTitle>
            <DialogDescription>
              Enregistrer un nouvel exploitant publicitaire
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nom complet *</Label>
              <Input
                value={exploitantForm.nom}
                onChange={(e) => setExploitantForm({ ...exploitantForm, nom: e.target.value })}
                placeholder="Nom et prenom"
              />
            </div>
            <div className="space-y-2">
              <Label>Entreprise *</Label>
              <Input
                value={exploitantForm.entreprise}
                onChange={(e) => setExploitantForm({ ...exploitantForm, entreprise: e.target.value })}
                placeholder="Nom de l'entreprise"
              />
            </div>
            <div className="space-y-2">
              <Label>Telephone *</Label>
              <Input
                value={exploitantForm.telephone}
                onChange={(e) => setExploitantForm({ ...exploitantForm, telephone: e.target.value })}
                placeholder="+243..."
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={exploitantForm.email}
                onChange={(e) => setExploitantForm({ ...exploitantForm, email: e.target.value })}
                placeholder="email@exemple.com"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAjouterExploitantOpen(false)}>Annuler</Button>
            <Button onClick={handleSubmitExploitant}>Ajouter</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
