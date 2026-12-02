import { BadgeCheck, Briefcase, ClipboardList, Eye, ShieldCheck, Wallet, type LucideIcon } from 'lucide-react'
import type { ProfileId } from '@/lib/profiles'

export const PROFILE_ICONS: Record<ProfileId, LucideIcon> = {
  admin: ShieldCheck,
  direction: Briefcase,
  instructeur: ClipboardList,
  inspecteur: BadgeCheck,
  financier: Wallet,
  lecteur: Eye
}

/** Teinte d'accent par profil (pastilles, avatars). */
export const PROFILE_TINTS: Record<ProfileId, string> = {
  admin: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  direction: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  instructeur: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  inspecteur: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300',
  financier: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300',
  lecteur: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
}
