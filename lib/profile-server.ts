import { cookies } from 'next/headers'
import { PROFILE_COOKIE, PROFILES, can, isProfileId, type Permission, type ProfileId } from './profiles'

/** Profil courant (cookie), ou null si aucun profil n'a été choisi. */
export async function getProfile(): Promise<ProfileId | null> {
  const store = await cookies()
  const value = store.get(PROFILE_COOKIE)?.value
  return isProfileId(value) ? value : null
}

export class PermissionError extends Error {}

/**
 * Vérifie que le profil courant dispose de la permission.
 * Garde-fou fonctionnel (évite qu'un profil en lecture seule modifie des données),
 * pas un contrôle de sécurité tant que l'authentification n'existe pas.
 */
export async function requirePermission(permission: Permission): Promise<ProfileId> {
  const profile = await getProfile()
  if (!profile) throw new PermissionError('Aucun profil sélectionné. Choisissez un profil pour continuer.')
  if (!can(profile, permission)) {
    throw new PermissionError(`Action non autorisée pour le profil « ${PROFILES[profile].label} ».`)
  }
  return profile
}
