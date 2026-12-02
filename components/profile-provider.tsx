'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { PROFILES, can as canFor, canAccess, type Permission, type ProfileDef, type ProfileId } from '@/lib/profiles'

interface ProfileContextValue {
  profile: ProfileId
  def: ProfileDef
  can: (permission: Permission) => boolean
  canAccess: (pathname: string) => boolean
}

const ProfileContext = createContext<ProfileContextValue | null>(null)

export function ProfileProvider({ profile, children }: { profile: ProfileId; children: ReactNode }) {
  const value: ProfileContextValue = {
    profile,
    def: PROFILES[profile],
    can: (p) => canFor(profile, p),
    canAccess: (path) => canAccess(profile, path)
  }
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}

/** Profil courant et ses droits (adaptation de l'interface uniquement). */
export function useProfile() {
  const ctx = useContext(ProfileContext)
  if (!ctx) throw new Error('useProfile doit être utilisé sous <ProfileProvider>')
  return ctx
}
