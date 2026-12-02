import Image from 'next/image'
import { ArrowRight, Check, Info } from 'lucide-react'
import { PROFILES, PROFILE_IDS } from '@/lib/profiles'
import { getProfile } from '@/lib/profile-server'
import { choisirProfil } from '@/lib/profile-actions'
import { PROFILE_ICONS, PROFILE_TINTS } from '@/components/profile-icon'

export const metadata = {
  title: 'Choix du profil – ARGPK 360'
}

export default async function ProfilPage({ searchParams }: { searchParams: Promise<{ suite?: string }> }) {
  const [{ suite }, current] = await Promise.all([searchParams, getProfile()])

  return (
    <div className="min-h-svh bg-gradient-to-br from-[oklch(0.25_0.07_150)] via-[oklch(0.33_0.1_148)] to-[oklch(0.42_0.13_145)] text-white">
      <div className="mx-auto flex min-h-svh max-w-6xl flex-col px-4 py-8 sm:px-6 sm:py-12">
        <header className="flex flex-col items-center text-center">
          <div className="relative mb-5 h-20 w-24 overflow-hidden rounded-2xl bg-white p-2 shadow-xl">
            <Image src="/images/logo-argpk.png" alt="Logo ARGPK" fill className="object-contain p-1.5" priority />
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">ARGPK 360</h1>
          <p className="mt-1 text-sm text-white/75 sm:text-base">Smart Urban Advertising &amp; Revenue Management System</p>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.25em] text-amber-300">
            Recenser · Réguler · Contrôler · Mobiliser
          </p>
          <h2 className="mt-10 text-xl font-semibold sm:text-2xl">Choisissez votre profil</h2>
          <p className="mt-1 max-w-xl text-sm text-white/70">
            L’interface s’adapte au profil : modules affichés, tableau de bord et actions disponibles.
          </p>
        </header>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROFILE_IDS.map((id) => {
            const p = PROFILES[id]
            const Icon = PROFILE_ICONS[id]
            const active = current === id
            return (
              <form key={id} action={choisirProfil}>
                <input type="hidden" name="profil" value={id} />
                <input type="hidden" name="suite" value={suite ?? '/'} />
                <button
                  type="submit"
                  className={`group flex h-full w-full flex-col rounded-2xl bg-white p-5 text-left text-slate-900 shadow-lg ring-2 transition hover:-translate-y-0.5 hover:shadow-2xl focus-visible:outline-none focus-visible:ring-amber-400 ${active ? 'ring-amber-400' : 'ring-transparent'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className={`rounded-xl p-2.5 ${PROFILE_TINTS[id]}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    {active && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                        <Check className="h-3 w-3" /> Profil actuel
                      </span>
                    )}
                  </div>
                  <span className="mt-4 text-base font-semibold">{p.label}</span>
                  <span className="mt-1 flex-1 text-sm text-slate-600">{p.description}</span>
                  <span className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-slate-500">
                    <span>{p.routes.length} modules</span>
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700 group-hover:gap-2 transition-all">
                      Entrer <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </span>
                </button>
              </form>
            )
          })}
        </div>

        <p className="mx-auto mt-10 flex max-w-2xl items-start gap-2 rounded-xl bg-black/20 px-4 py-3 text-xs text-white/80">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Mode sans authentification : le profil adapte l’interface mais ne protège pas l’accès aux données.
          Les comptes utilisateurs sécurisés seront ajoutés dans une prochaine étape.
        </p>
      </div>
    </div>
  )
}
