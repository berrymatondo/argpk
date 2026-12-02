/**
 * Schémas de validation côté serveur des données reçues par les Server Actions.
 * Les messages sont rédigés pour être affichés tels quels à l'utilisateur.
 */
import { z } from 'zod'

const requis = (label: string) => z.string({ required_error: `${label} est obligatoire.` }).trim().min(1, `${label} est obligatoire.`)
const optionnel = z.string().trim().optional()
const date = (label: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `${label} : date invalide (format AAAA-MM-JJ).`)
const montant = (label: string) =>
  z.coerce.number({ invalid_type_error: `${label} doit être un nombre.` }).int(`${label} doit être un nombre entier.`).min(0, `${label} ne peut pas être négatif.`)
const latitude = z.coerce.number({ invalid_type_error: 'Latitude invalide.' }).min(-90, 'Latitude invalide.').max(90, 'Latitude invalide.')
const longitude = z.coerce.number({ invalid_type_error: 'Longitude invalide.' }).min(-180, 'Longitude invalide.').max(180, 'Longitude invalide.')

export const typeSupport = z.enum(['panneau', 'led', 'affiche', 'enseigne'], { errorMap: () => ({ message: 'Type de support invalide.' }) })
export const statutDossier = z.enum(['en_attente', 'en_cours', 'accepte', 'refuse'], { errorMap: () => ({ message: 'Statut de dossier invalide.' }) })

export const dossierSchema = z.object({
  demandeur: requis('Le demandeur'),
  entreprise: requis("L'entreprise"),
  type: typeSupport,
  localisation: requis('La localisation'),
  commune: requis('La commune'),
  latitude,
  longitude,
  taille: requis('La taille'),
  status: statutDossier.default('en_attente'),
  agent: optionnel,
  responsable: optionnel,
  montant: montant('Le montant'),
  documents: z.array(z.string()).default([])
})

export const panneauSchema = z.object({
  type: typeSupport,
  localisation: requis('La localisation'),
  commune: requis('La commune'),
  latitude,
  longitude,
  taille: requis('La taille'),
  proprietaire: requis('Le propriétaire'),
  dateInstallation: date("Date d'installation"),
  dateExpiration: date("Date d'expiration"),
  status: z.enum(['actif', 'expire', 'illegal'], { errorMap: () => ({ message: 'Statut de panneau invalide.' }) }).default('actif'),
  qrCode: z.string().trim().default(''),
  dossierId: z.string().uuid('Dossier associé invalide.').optional().or(z.literal('').transform(() => undefined))
})

export const paiementSchema = z.object({
  dossierId: z.string().uuid('Dossier invalide.'),
  montant: montant('Le montant'),
  methode: z.enum(['mobile_money', 'carte', 'virement'], { errorMap: () => ({ message: 'Mode de paiement invalide.' }) })
})

export const paiementUpdateSchema = z.object({
  montant: montant('Le montant'),
  methode: paiementSchema.shape.methode,
  status: z.enum(['paye', 'en_attente', 'echoue'], { errorMap: () => ({ message: 'Statut de paiement invalide.' }) })
}).partial()

export const infractionSchema = z.object({
  panneauId: z.string().uuid().optional().or(z.literal('').transform(() => undefined)),
  type: z.enum(['sans_autorisation', 'zone_interdite', 'non_conforme', 'expiration'], { errorMap: () => ({ message: "Type d'infraction invalide." }) }),
  localisation: requis('La localisation'),
  commune: requis('La commune'),
  latitude,
  longitude,
  dateConstat: date('Date du constat').optional(),
  agent: requis("L'agent"),
  description: requis('La description'),
  photo: optionnel,
  amende: montant("L'amende"),
  status: z.enum(['constate', 'notifie', 'paye', 'demolition'], { errorMap: () => ({ message: "Statut d'infraction invalide." }) }).optional()
})

/** Message lisible à partir d'une erreur de validation. */
export function formatZodError(e: z.ZodError) {
  return [...new Set(e.issues.map((i) => i.message))].join(' ')
}
