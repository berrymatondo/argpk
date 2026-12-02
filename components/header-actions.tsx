'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Bell, CheckCircle2, FileCheck, MoreVertical, PanelTop } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useProfile } from '@/components/profile-provider'
import type { Alert } from '@/lib/alerts'
import type { Permission } from '@/lib/profiles'

/** Raccourcis : ouvrent le formulaire réel de la page concernée. */
const quickActions: { label: string; href: string; permission: Permission; icon: typeof PanelTop }[] = [
  { label: 'Déclarer un panneau', href: '/cadastre?nouveau=1', permission: 'panneaux.ecrire', icon: PanelTop },
  { label: 'Signaler une infraction', href: '/inspections?nouveau=1', permission: 'infractions.ecrire', icon: AlertTriangle },
  { label: 'Enregistrer une demande d’autorisation', href: '/dossiers?nouveau=1', permission: 'dossiers.ecrire', icon: FileCheck }
]

const toneDot: Record<Alert['tone'], string> = {
  critical: 'bg-red-500',
  warning: 'bg-amber-500',
  info: 'bg-blue-500'
}

export function HeaderActions({ alerts }: { alerts: Alert[] }) {
  const router = useRouter()
  const { can, canAccess } = useProfile()
  const [notifOpen, setNotifOpen] = useState(false)
  const actions = quickActions.filter((a) => can(a.permission) && canAccess(a.href.split('?')[0]))
  const total = alerts.reduce((n, a) => n + a.count, 0)

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      {actions.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Actions rapides">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>Actions rapides</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {actions.map((a) => (
              <DropdownMenuItem key={a.href} onClick={() => router.push(a.href)}>
                <a.icon className="mr-2 h-4 w-4 text-orange-500" />
                {a.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <Popover open={notifOpen} onOpenChange={setNotifOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="relative" aria-label={`Alertes (${total})`}>
            <Bell className={`h-5 w-5 ${total ? 'text-destructive' : 'text-muted-foreground'}`} />
            {total > 0 && (
              <Badge variant="destructive" className="absolute -top-1 -right-1 h-5 min-w-5 px-1 flex items-center justify-center text-[10px]">
                {total > 99 ? '99+' : total}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-0">
          <div className="p-4 border-b">
            <h4 className="font-semibold">Alertes</h4>
            <p className="text-sm text-muted-foreground">Éléments qui demandent une action, calculés en temps réel</p>
          </div>
          {alerts.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-6 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              <p className="text-sm font-medium">Rien à signaler</p>
              <p className="text-xs text-muted-foreground">Aucun élément en attente pour votre profil.</p>
            </div>
          ) : (
            <div className="max-h-80 overflow-auto">
              {alerts.map((a) => (
                <Link
                  key={a.id}
                  href={a.href}
                  onClick={() => setNotifOpen(false)}
                  className="flex items-start gap-3 p-4 border-b last:border-0 hover:bg-muted/50 transition-colors"
                >
                  <span className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${toneDot[a.tone]}`} />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{a.description}</p>
                  </div>
                  <Badge variant="secondary">{a.count}</Badge>
                </Link>
              ))}
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  )
}
