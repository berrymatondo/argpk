'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Moon, Repeat, Search, Sun } from 'lucide-react'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut
} from '@/components/ui/command'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { NAV_ICONS } from '@/components/nav-icons'
import { useProfile } from '@/components/profile-provider'
import { changerProfil } from '@/lib/profile-actions'
import { navFor } from '@/lib/profiles'

/** Palette de commandes (Ctrl/Cmd + K) : navigation et actions rapides. */
export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const { profile } = useProfile()
  const { resolvedTheme, setTheme } = useTheme()
  const [, startTransition] = useTransition()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const run = (fn: () => void) => {
    setOpen(false)
    fn()
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="h-9 gap-2 text-muted-foreground sm:w-56 sm:justify-start"
        aria-label="Rechercher (Ctrl+K)"
      >
        <Search className="h-4 w-4" />
        <span className="hidden sm:inline flex-1 text-left">Rechercher…</span>
        <Kbd className="hidden sm:inline-flex">Ctrl K</Kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen} title="Palette de commandes" description="Rechercher une page ou une action">
        <CommandInput placeholder="Rechercher une page ou une action…" />
        <CommandList>
          <CommandEmpty>Aucun résultat.</CommandEmpty>
          {navFor(profile).map((section) => (
            <CommandGroup key={section.title} heading={section.title}>
              {section.items.map((item) => {
                const Icon = NAV_ICONS[item.href]
                return (
                  <CommandItem key={item.href} value={`${section.title} ${item.title}`} onSelect={() => run(() => router.push(item.href))}>
                    <Icon />
                    {item.title}
                  </CommandItem>
                )
              })}
            </CommandGroup>
          ))}
          <CommandSeparator />
          <CommandGroup heading="Actions">
            <CommandItem value="theme mode sombre clair" onSelect={() => run(() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark'))}>
              {resolvedTheme === 'dark' ? <Sun /> : <Moon />}
              {resolvedTheme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            </CommandItem>
            <CommandItem value="changer de profil" onSelect={() => run(() => startTransition(() => changerProfil()))}>
              <Repeat />
              Changer de profil
              <CommandShortcut>Profil</CommandShortcut>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  )
}
