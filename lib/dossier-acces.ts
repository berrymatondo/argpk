import { can, canAccess, type ProfileId } from './profiles'

/**
 * Ce qu'une personne voit en ouvrant la fiche d'un dossier (QR code scanné).
 *
 * - Public (aucun profil) : vérification d'authenticité — numéro, statut, type, titulaire, commune.
 * - Tout profil : + demandeur, adresse exacte, coordonnées, dimensions, dates, supports liés.
 * - Profils ayant accès aux paiements : + redevance et paiements.
 * - Profils qui instruisent, décident ou contrôlent : + agent, responsable, documents joints.
 *
 * Le filtrage est fait côté serveur : un champ non autorisé n'est jamais envoyé au navigateur.
 * Tant qu'il n'y a pas d'authentification, le profil reste un choix déclaratif (cookie).
 */
export interface AccesDossier {
  niveau: 'public' | 'consultation' | 'agent'
  details: boolean
  finances: boolean
  interne: boolean
  ouvrirDansApp: boolean
}

export function accesDossier(profile: ProfileId | null): AccesDossier {
  if (!profile) return { niveau: 'public', details: false, finances: false, interne: false, ouvrirDansApp: false }
  const interne = can(profile, 'dossiers.ecrire') || can(profile, 'dossiers.decider') || can(profile, 'infractions.ecrire')
  return {
    niveau: interne ? 'agent' : 'consultation',
    details: true,
    finances: canAccess(profile, '/paiements'),
    interne,
    ouvrirDansApp: canAccess(profile, '/dossiers')
  }
}

/** Chemin de la fiche publique d'un dossier (cible du QR code). */
export const dossierPublicPath = (id: string) => `/d/${id}`

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
