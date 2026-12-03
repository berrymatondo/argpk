'use client'

import { useState } from 'react'
import { Plus, Search, Filter } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { DossiersTable } from '@/components/dossiers-table'
import { ExportMenu } from '@/components/export-menu'
import { useProfile } from '@/components/profile-provider'
import { DossierDialog } from '@/components/dossier-dialog'
import { DossierDetailDialog } from '@/components/dossier-detail-dialog'
import { useOpenOnParam } from '@/hooks/use-open-on-param'
import { communes } from '@/lib/constants'
import {
  createDossier,
  updateDossier,
  setDossierStatus,
  deleteDossier,
  type DossierInput
} from '@/lib/actions'
import type { Dossier, DossierStatus } from '@/lib/types'

export default function DossiersClient({ initialDossiers, ouvrir }: { initialDossiers: Dossier[]; ouvrir?: string }) {
  const { can } = useProfile()
  const [dossiers, setDossiers] = useState<Dossier[]>(initialDossiers)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<DossierStatus | 'all'>('all')
  const [communeFilter, setCommuneFilter] = useState<string>('all')
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  // `?ouvrir=<id>` (lien de la fiche QR) ouvre directement le détail du dossier.
  const aOuvrir = ouvrir ? initialDossiers.find((d) => d.id === ouvrir) ?? null : null
  const [detailDialogOpen, setDetailDialogOpen] = useState(!!aOuvrir)
  const [selectedDossier, setSelectedDossier] = useState<Dossier | null>(aOuvrir)
  useOpenOnParam(() => setCreateDialogOpen(true), can('dossiers.ecrire'))

  const filteredDossiers = dossiers.filter((dossier) => {
    const matchesSearch =
      dossier.numero.toLowerCase().includes(search.toLowerCase()) ||
      dossier.entreprise.toLowerCase().includes(search.toLowerCase()) ||
      dossier.demandeur.toLowerCase().includes(search.toLowerCase())

    const matchesStatus = statusFilter === 'all' || dossier.status === statusFilter
    const matchesCommune = communeFilter === 'all' || dossier.commune === communeFilter

    return matchesSearch && matchesStatus && matchesCommune
  })

  const handleAddDossier = async (newDossier: DossierInput) => {
    const res = await createDossier(newDossier)
    if (!res.ok) return toast.error('Erreur', { description: res.error })
    setDossiers((prev) => [res.data, ...prev])
    setCreateDialogOpen(false)
    toast.success('Dossier cree', {
      description: `Le dossier ${res.data.numero} a ete cree avec succes.`
    })
  }

  const handleEditDossier = async (updatedDossier: DossierInput) => {
    if (!selectedDossier) return
    const res = await updateDossier(selectedDossier.id, updatedDossier)
    if (!res.ok) return toast.error('Erreur', { description: res.error })
    setDossiers((prev) => prev.map((d) => (d.id === res.data.id ? res.data : d)))
    setEditDialogOpen(false)
    setSelectedDossier(null)
    toast.success('Dossier modifie', {
      description: `Le dossier ${res.data.numero} a ete mis a jour.`
    })
  }

  const handleView = (dossier: Dossier) => {
    setSelectedDossier(dossier)
    setDetailDialogOpen(true)
  }

  const handleEdit = (dossier: Dossier) => {
    setSelectedDossier(dossier)
    setEditDialogOpen(true)
  }

  const changeStatus = async (id: string, status: DossierStatus) => {
    const res = await setDossierStatus(id, status, 'Marie Kabongo')
    if (!res.ok) {
      toast.error('Erreur', { description: res.error })
      return null
    }
    setDossiers((prev) => prev.map((d) => (d.id === id ? res.data : d)))
    setSelectedDossier((sel) => (sel?.id === id ? res.data : sel))
    return res.data
  }

  const handleApprove = async (id: string) => {
    const dossier = await changeStatus(id, 'accepte')
    if (dossier) {
      toast.success('Dossier approuve', {
        description: `Le dossier ${dossier.numero} a ete approuve avec succes.`
      })
    }
  }

  const handleReject = async (id: string) => {
    const dossier = await changeStatus(id, 'refuse')
    if (dossier) {
      toast.error('Dossier refuse', {
        description: `Le dossier ${dossier.numero} a ete refuse.`
      })
    }
  }

  const handleDelete = async (id: string) => {
    const res = await deleteDossier(id)
    if (!res.ok) return toast.error('Erreur', { description: res.error })
    setDossiers((prev) => prev.filter((d) => d.id !== id))
    toast.success('Dossier supprime', {
      description: `Le dossier ${res.data.numero} a ete supprime.`
    })
  }

  const statusLabels: Record<DossierStatus, string> = {
    en_attente: 'En attente', en_cours: 'En cours', accepte: 'Acceptés', refuse: 'Refusés'
  }

  const handleExport = async (format: 'pdf' | 'xlsx') => {
    const { exportDossiers } = await import('@/lib/reports')
    const filters = [
      statusFilter !== 'all' && `Statut : ${statusLabels[statusFilter]}`,
      communeFilter !== 'all' && `Commune : ${communeFilter}`,
      search && `Recherche : « ${search} »`
    ].filter(Boolean)
    await exportDossiers(filteredDossiers, format, {
      filterLabel: filters.length ? filters.join(' · ') : 'Tous les dossiers'
    })
  }

  const handleResetFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setCommuneFilter('all')
    toast.info('Filtres reinitialises')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Dossiers</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Gestion des demandes d&apos;autorisation publicitaire
          </p>
        </div>
        <div className="flex flex-col xs:flex-row gap-2">
          <ExportMenu
            onExport={handleExport}
            label={`${filteredDossiers.length} dossier(s)`}
            className="w-full xs:w-auto"
          />
          {can('dossiers.ecrire') && (
            <Button onClick={() => setCreateDialogOpen(true)} className="w-full xs:w-auto">
              <Plus className="mr-2 h-4 w-4" />
              Nouveau dossier
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par numero, entreprise..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as DossierStatus | 'all')}>
            <SelectTrigger className="w-full xs:w-[140px] sm:w-[160px]">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="en_attente">En attente</SelectItem>
              <SelectItem value="en_cours">En cours</SelectItem>
              <SelectItem value="accepte">Accepte</SelectItem>
              <SelectItem value="refuse">Refuse</SelectItem>
            </SelectContent>
          </Select>
          <Select value={communeFilter} onValueChange={setCommuneFilter}>
            <SelectTrigger className="w-full xs:w-[140px] sm:w-[160px]">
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
          {(search || statusFilter !== 'all' || communeFilter !== 'all') && (
            <Button variant="ghost" onClick={handleResetFilters} className="w-full xs:w-auto">
              Reinitialiser
            </Button>
          )}
        </div>
      </div>

      <div className="text-sm text-muted-foreground">
        {filteredDossiers.length} dossier{filteredDossiers.length > 1 ? 's' : ''} trouve{filteredDossiers.length > 1 ? 's' : ''}
      </div>

      <DossiersTable
        dossiers={filteredDossiers}
        onView={handleView}
        onApprove={handleApprove}
        onReject={handleReject}
        onDelete={handleDelete}
        onEdit={handleEdit}
      />

      <DossierDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSubmit={handleAddDossier}
      />

      <DossierDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSubmit={handleEditDossier}
        initialData={selectedDossier}
        mode="edit"
      />

      <DossierDetailDialog
        dossier={selectedDossier}
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </div>
  )
}
