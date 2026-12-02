'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { communes } from '@/lib/constants'
import type { Dossier, PublicityType } from '@/lib/types'

interface DossierDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (dossier: Omit<Dossier, 'id' | 'numero' | 'dateCreation' | 'dateModification'>) => void | Promise<unknown>
  initialData?: Dossier | null
  mode?: 'create' | 'edit'
}

const initialFormData = {
  demandeur: '',
  entreprise: '',
  type: 'panneau' as PublicityType,
  localisation: '',
  commune: '',
  taille: '',
  montant: 0
}

export function DossierDialog({ 
  open, 
  onOpenChange, 
  onSubmit, 
  initialData,
  mode = 'create' 
}: DossierDialogProps) {
  const [formData, setFormData] = useState(initialFormData)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (mode === 'edit' && initialData) {
      setFormData({
        demandeur: initialData.demandeur,
        entreprise: initialData.entreprise,
        type: initialData.type,
        localisation: initialData.localisation,
        commune: initialData.commune,
        taille: initialData.taille,
        montant: initialData.montant
      })
    } else if (mode === 'create') {
      setFormData(initialFormData)
    }
  }, [mode, initialData, open])

  const validate = () => {
    const newErrors: Record<string, string> = {}
    if (!formData.demandeur.trim()) newErrors.demandeur = 'Le nom du demandeur est requis'
    if (!formData.entreprise.trim()) newErrors.entreprise = 'Le nom de l\'entreprise est requis'
    if (!formData.localisation.trim()) newErrors.localisation = 'La localisation est requise'
    if (!formData.commune) newErrors.commune = 'La commune est requise'
    if (!formData.taille.trim()) newErrors.taille = 'Les dimensions sont requises'
    if (formData.montant <= 0) newErrors.montant = 'Le montant doit etre superieur a 0'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate() || submitting) return

    setSubmitting(true)
    await onSubmit({
      ...formData,
      latitude: initialData?.latitude ?? -4.32 + Math.random() * 0.1,
      longitude: initialData?.longitude ?? 15.3 + Math.random() * 0.05,
      status: initialData?.status ?? 'en_attente',
      documents: initialData?.documents ?? [],
      agent: initialData?.agent,
      responsable: initialData?.responsable
    })
    setSubmitting(false)
    
    if (mode === 'create') {
      setFormData(initialFormData)
    }
    setErrors({})
  }

  const handleClose = () => {
    onOpenChange(false)
    setErrors({})
    if (mode === 'create') {
      setFormData(initialFormData)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {mode === 'edit' ? 'Modifier le dossier' : 'Nouvelle demande d\'autorisation'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'edit' 
              ? 'Modifiez les informations du dossier'
              : 'Remplissez le formulaire pour soumettre une nouvelle demande'
            }
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="demandeur">Nom du demandeur *</Label>
                <Input
                  id="demandeur"
                  value={formData.demandeur}
                  onChange={(e) => setFormData({ ...formData, demandeur: e.target.value })}
                  placeholder="Jean-Pierre Mukendi"
                  className={errors.demandeur ? 'border-destructive' : ''}
                />
                {errors.demandeur && (
                  <p className="text-xs text-destructive">{errors.demandeur}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="entreprise">Entreprise *</Label>
                <Input
                  id="entreprise"
                  value={formData.entreprise}
                  onChange={(e) => setFormData({ ...formData, entreprise: e.target.value })}
                  placeholder="Congo Publicite SARL"
                  className={errors.entreprise ? 'border-destructive' : ''}
                />
                {errors.entreprise && (
                  <p className="text-xs text-destructive">{errors.entreprise}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="type">Type de publicite *</Label>
                <Select
                  value={formData.type}
                  onValueChange={(v) => setFormData({ ...formData, type: v as PublicityType })}
                >
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="panneau">Panneau</SelectItem>
                    <SelectItem value="led">LED</SelectItem>
                    <SelectItem value="affiche">Affiche</SelectItem>
                    <SelectItem value="enseigne">Enseigne</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="commune">Commune *</Label>
                <Select
                  value={formData.commune}
                  onValueChange={(v) => setFormData({ ...formData, commune: v })}
                >
                  <SelectTrigger id="commune" className={errors.commune ? 'border-destructive' : ''}>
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
                {errors.commune && (
                  <p className="text-xs text-destructive">{errors.commune}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="localisation">Adresse / Localisation *</Label>
              <Input
                id="localisation"
                value={formData.localisation}
                onChange={(e) => setFormData({ ...formData, localisation: e.target.value })}
                placeholder="Boulevard du 30 Juin, en face de..."
                className={errors.localisation ? 'border-destructive' : ''}
              />
              {errors.localisation && (
                <p className="text-xs text-destructive">{errors.localisation}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="taille">Dimensions (L x H) *</Label>
                <Input
                  id="taille"
                  value={formData.taille}
                  onChange={(e) => setFormData({ ...formData, taille: e.target.value })}
                  placeholder="12m x 4m"
                  className={errors.taille ? 'border-destructive' : ''}
                />
                {errors.taille && (
                  <p className="text-xs text-destructive">{errors.taille}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="montant">Montant estime (CDF) *</Label>
                <Input
                  id="montant"
                  type="number"
                  value={formData.montant || ''}
                  onChange={(e) => setFormData({ ...formData, montant: Number(e.target.value) })}
                  placeholder="2500000"
                  className={errors.montant ? 'border-destructive' : ''}
                />
                {errors.montant && (
                  <p className="text-xs text-destructive">{errors.montant}</p>
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={submitting}>
              {mode === 'edit' ? 'Enregistrer les modifications' : 'Soumettre la demande'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
