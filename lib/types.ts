export type DossierStatus = 'en_attente' | 'en_cours' | 'accepte' | 'refuse'

export type PublicityType = 'panneau' | 'led' | 'affiche' | 'enseigne'

export interface Dossier {
  id: string
  numero: string
  demandeur: string
  entreprise: string
  type: PublicityType
  localisation: string
  commune: string
  latitude: number
  longitude: number
  taille: string
  status: DossierStatus
  dateCreation: string
  dateModification: string
  agent?: string
  responsable?: string
  montant: number
  documents: string[]
}

export interface Panneau {
  id: string
  dossierId: string
  type: PublicityType
  localisation: string
  commune: string
  latitude: number
  longitude: number
  taille: string
  proprietaire: string
  dateInstallation: string
  dateExpiration: string
  status: 'actif' | 'expire' | 'illegal'
  qrCode: string
}

export interface Paiement {
  id: string
  dossierId: string
  numero: string
  montant: number
  date: string
  methode: 'mobile_money' | 'carte' | 'virement'
  status: 'paye' | 'en_attente' | 'echoue'
  reference: string
}

export interface Infraction {
  id: string
  panneauId?: string
  type: 'sans_autorisation' | 'zone_interdite' | 'non_conforme' | 'expiration'
  localisation: string
  commune: string
  latitude: number
  longitude: number
  dateConstat: string
  agent: string
  description: string
  photo?: string
  amende: number
  status: 'constate' | 'notifie' | 'paye' | 'demolition'
}

export interface User {
  id: string
  nom: string
  email: string
  role: 'admin' | 'agent' | 'inspecteur' | 'client'
  entreprise?: string
}

export interface StatCommune {
  commune: string
  panneaux: number
  revenus: number
  infractions: number
}
