'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { PROFILE_COOKIE, canAccess, isProfileId } from './profiles'

/** Mémorise le profil choisi puis ouvre l'application. */
export async function choisirProfil(formData: FormData) {
  const profil = formData.get('profil')
  const suite = String(formData.get('suite') ?? '/')
  if (!isProfileId(profil)) redirect('/profil')

  const store = await cookies()
  store.set(PROFILE_COOKIE, profil, {
    path: '/',
    sameSite: 'lax',
    httpOnly: false,
    maxAge: 60 * 60 * 24 * 30
  })
  // Ne reprendre la page demandée que si elle est interne et accessible au profil.
  redirect(suite.startsWith('/') && !suite.startsWith('//') && canAccess(profil, suite) ? suite : '/')
}

/** Revient à l'écran de choix du profil. */
export async function changerProfil() {
  const store = await cookies()
  store.delete(PROFILE_COOKIE)
  redirect('/profil')
}
