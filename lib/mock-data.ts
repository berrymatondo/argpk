import type { Dossier, Panneau, Paiement, Infraction, StatCommune } from './types'

export { communes, zonesInterdites } from './constants'

export const dossiers: Dossier[] = [
  {
    id: '1',
    numero: 'ARGPK-2026-0001',
    demandeur: 'Jean-Pierre Mukendi',
    entreprise: 'Congo Publicité SARL',
    type: 'panneau',
    localisation: 'Boulevard du 30 Juin, en face de la BCDC',
    commune: 'Gombe',
    latitude: -4.3217,
    longitude: 15.3107,
    taille: '12m x 4m',
    status: 'accepte',
    dateCreation: '2026-01-15',
    dateModification: '2026-01-28',
    agent: 'Marie Kabongo',
    responsable: 'Pierre Mutombo',
    montant: 2500000,
    documents: ['demande.pdf', 'rccm.pdf', 'maquette.jpg']
  },
  {
    id: '2',
    numero: 'ARGPK-2026-0002',
    demandeur: 'Claudine Mbaki',
    entreprise: 'Affichage Plus',
    type: 'led',
    localisation: 'Avenue de la Paix, rond-point Victoire',
    commune: 'Kalamu',
    latitude: -4.3398,
    longitude: 15.2989,
    taille: '8m x 3m',
    status: 'en_cours',
    dateCreation: '2026-02-01',
    dateModification: '2026-02-10',
    agent: 'Patrick Lumumba',
    responsable: 'Jean Kasongo',
    montant: 4500000,
    documents: ['demande.pdf', 'rccm.pdf', 'visuel.png', 'autorisation_proprietaire.pdf']
  },
  {
    id: '3',
    numero: 'ARGPK-2026-0003',
    demandeur: 'Serge Ngoma',
    entreprise: 'Media Vision',
    type: 'enseigne',
    localisation: 'Avenue Kasa-Vubu, devant le marché central',
    commune: 'Kasa-Vubu',
    latitude: -4.3156,
    longitude: 15.3045,
    taille: '3m x 1.5m',
    status: 'en_attente',
    dateCreation: '2026-02-18',
    dateModification: '2026-02-18',
    responsable: 'Marie Kabongo',
    montant: 800000,
    documents: ['demande.pdf', 'id_nat.pdf']
  },
  {
    id: '4',
    numero: 'ARGPK-2026-0004',
    demandeur: 'Sophie Kalala',
    entreprise: 'Urban Ads Congo',
    type: 'affiche',
    localisation: 'Boulevard Lumumba, station Total',
    commune: 'Limete',
    latitude: -4.3789,
    longitude: 15.3456,
    taille: '2m x 3m',
    status: 'refuse',
    dateCreation: '2026-01-20',
    dateModification: '2026-02-05',
    agent: 'Marie Kabongo',
    responsable: 'Patrick Lumumba',
    montant: 350000,
    documents: ['demande.pdf', 'maquette.pdf']
  },
  {
    id: '5',
    numero: 'ARGPK-2026-0005',
    demandeur: 'Eric Tshimanga',
    entreprise: 'Kin Média',
    type: 'panneau',
    localisation: 'Avenue du Commerce, près de la gare',
    commune: 'Gombe',
    latitude: -4.3089,
    longitude: 15.3178,
    taille: '10m x 5m',
    status: 'en_cours',
    dateCreation: '2026-02-20',
    dateModification: '2026-02-22',
    agent: 'Patrick Lumumba',
    responsable: 'Jean Kasongo',
    montant: 3200000,
    documents: ['demande.pdf', 'rccm.pdf', 'visuel.jpg', 'plan.pdf']
  },
  {
    id: '6',
    numero: 'ARGPK-2026-0006',
    demandeur: 'Faustin Mbemba',
    entreprise: 'Pub Express',
    type: 'led',
    localisation: 'Carrefour UPN',
    commune: 'Ngaliema',
    latitude: -4.3567,
    longitude: 15.2678,
    taille: '6m x 2m',
    status: 'accepte',
    dateCreation: '2026-01-10',
    dateModification: '2026-01-25',
    agent: 'Marie Kabongo',
    responsable: 'Pierre Mutombo',
    montant: 3800000,
    documents: ['demande.pdf', 'rccm.pdf', 'maquette.png']
  }
]

export const panneaux: Panneau[] = [
  {
    id: 'p1',
    dossierId: '1',
    type: 'panneau',
    localisation: 'Boulevard du 30 Juin, en face de la BCDC',
    commune: 'Gombe',
    latitude: -4.3217,
    longitude: 15.3107,
    taille: '12m x 4m',
    proprietaire: 'Congo Publicité SARL',
    dateInstallation: '2026-02-01',
    dateExpiration: '2027-02-01',
    status: 'actif',
    qrCode: 'ARGPK-P001-2026'
  },
  {
    id: 'p2',
    dossierId: '6',
    type: 'led',
    localisation: 'Carrefour UPN',
    commune: 'Ngaliema',
    latitude: -4.3567,
    longitude: 15.2678,
    taille: '6m x 2m',
    proprietaire: 'Pub Express',
    dateInstallation: '2026-01-30',
    dateExpiration: '2027-01-30',
    status: 'actif',
    qrCode: 'ARGPK-P002-2026'
  },
  {
    id: 'p3',
    dossierId: '',
    type: 'panneau',
    localisation: 'Avenue Sendwe',
    commune: 'Kalamu',
    latitude: -4.3456,
    longitude: 15.3089,
    taille: '8m x 3m',
    proprietaire: 'Inconnu',
    dateInstallation: '2025-06-15',
    dateExpiration: '2025-12-15',
    status: 'illegal',
    qrCode: ''
  },
  {
    id: 'p4',
    dossierId: '',
    type: 'enseigne',
    localisation: 'Avenue de la Libération',
    commune: 'Lemba',
    latitude: -4.3678,
    longitude: 15.3234,
    taille: '4m x 2m',
    proprietaire: 'Commerce Local',
    dateInstallation: '2025-03-01',
    dateExpiration: '2026-03-01',
    status: 'expire',
    qrCode: 'ARGPK-P004-2025'
  },
  {
    id: 'p5',
    dossierId: '',
    type: 'panneau',
    localisation: 'Boulevard Triomphal',
    commune: 'Kintambo',
    latitude: -4.3289,
    longitude: 15.2856,
    taille: '15m x 5m',
    proprietaire: 'Media Vision',
    dateInstallation: '2026-01-15',
    dateExpiration: '2027-01-15',
    status: 'actif',
    qrCode: 'ARGPK-P005-2026'
  }
]

export const paiements: Paiement[] = [
  {
    id: 'pay1',
    dossierId: '1',
    numero: 'ARGPK-2026-0001',
    montant: 2500000,
    date: '2026-01-28',
    methode: 'mobile_money',
    status: 'paye',
    reference: 'MM-2026-001234'
  },
  {
    id: 'pay2',
    dossierId: '6',
    numero: 'ARGPK-2026-0006',
    montant: 3800000,
    date: '2026-01-25',
    methode: 'virement',
    status: 'paye',
    reference: 'VIR-2026-000567'
  },
  {
    id: 'pay3',
    dossierId: '2',
    numero: 'ARGPK-2026-0002',
    montant: 4500000,
    date: '2026-02-12',
    methode: 'carte',
    status: 'en_attente',
    reference: 'CB-2026-000891'
  },
  {
    id: 'pay4',
    dossierId: '5',
    numero: 'ARGPK-2026-0005',
    montant: 3200000,
    date: '2026-02-22',
    methode: 'mobile_money',
    status: 'en_attente',
    reference: 'MM-2026-002345'
  }
]

export const infractions: Infraction[] = [
  {
    id: 'inf1',
    panneauId: 'p3',
    type: 'sans_autorisation',
    localisation: 'Avenue Sendwe',
    commune: 'Kalamu',
    latitude: -4.3456,
    longitude: 15.3089,
    dateConstat: '2026-02-15',
    agent: 'Jean Kasongo',
    description: 'Panneau publicitaire installé sans autorisation préalable',
    amende: 500000,
    status: 'notifie'
  },
  {
    id: 'inf2',
    panneauId: 'p4',
    type: 'expiration',
    localisation: 'Avenue de la Libération',
    commune: 'Lemba',
    latitude: -4.3678,
    longitude: 15.3234,
    dateConstat: '2026-03-05',
    agent: 'Pierre Mutombo',
    description: 'Autorisation expirée depuis plus de 3 mois',
    amende: 200000,
    status: 'constate'
  },
  {
    id: 'inf3',
    type: 'zone_interdite',
    localisation: 'Devant le Palais du Peuple',
    commune: 'Lingwala',
    latitude: -4.3145,
    longitude: 15.2934,
    dateConstat: '2026-02-20',
    agent: 'Jean Kasongo',
    description: 'Installation publicitaire en zone protégée',
    amende: 1000000,
    status: 'demolition'
  }
]

export const statsParCommune: StatCommune[] = [
  { commune: 'Gombe', panneaux: 145, revenus: 89500000, infractions: 12 },
  { commune: 'Ngaliema', panneaux: 98, revenus: 54200000, infractions: 8 },
  { commune: 'Limete', panneaux: 87, revenus: 42300000, infractions: 15 },
  { commune: 'Kalamu', panneaux: 76, revenus: 38900000, infractions: 22 },
  { commune: 'Kintambo', panneaux: 65, revenus: 35600000, infractions: 5 },
  { commune: 'Lemba', panneaux: 54, revenus: 28700000, infractions: 18 },
  { commune: 'Bandalungwa', panneaux: 43, revenus: 22100000, infractions: 9 },
  { commune: 'Kasa-Vubu', panneaux: 38, revenus: 19800000, infractions: 14 }
]

