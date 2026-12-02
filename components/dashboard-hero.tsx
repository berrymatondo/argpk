'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowRight, FileText, Map, AlertTriangle, CreditCard, BarChart3, FileBarChart, History, type LucideIcon } from 'lucide-react'
import { useProfile } from '@/components/profile-provider'
import type { ProfileId } from '@/lib/profiles'

const images = [
  {
    src: '/images/billboard-urban.jpg',
    alt: 'Panneau publicitaire urbain a Kinshasa',
    label: 'Panneaux'
  },
  {
    src: '/images/street-signage.jpg',
    alt: 'Enseignes publicitaires de rue',
    label: 'Enseignes'
  },
  {
    src: '/images/led-display.jpg',
    alt: 'Ecran LED publicitaire',
    label: 'LED'
  }
]

type QuickAction = { label: string; href: string; icon: LucideIcon }

/** Accroche et raccourcis propres à chaque profil. */
const HERO: Record<ProfileId, { title: string; subtitle: string; actions: QuickAction[] }> = {
  admin: {
    title: 'Pilotage global de la plateforme',
    subtitle: 'Supervision des dossiers, du cadastre, des recettes et de la traçabilité',
    actions: [
      { label: 'Dossiers', href: '/dossiers', icon: FileText },
      { label: 'Cadastre', href: '/cadastre', icon: Map },
      { label: 'Journal d’audit', href: '/journal', icon: History }
    ]
  },
  direction: {
    title: 'Pilotage stratégique',
    subtitle: 'Recettes, activité réglementaire et décisions en attente',
    actions: [
      { label: 'Statistiques', href: '/statistiques', icon: BarChart3 },
      { label: 'Rapports', href: '/rapports', icon: FileBarChart },
      { label: 'Dossiers', href: '/dossiers', icon: FileText }
    ]
  },
  instructeur: {
    title: 'Instruction des demandes',
    subtitle: 'Enregistrez, instruisez et suivez les demandes d’autorisation',
    actions: [
      { label: 'Nouveau dossier', href: '/dossiers?nouveau=1', icon: FileText },
      { label: 'Cadastre', href: '/cadastre', icon: Map },
      { label: 'Paiements', href: '/paiements', icon: CreditCard }
    ]
  },
  inspecteur: {
    title: 'Contrôle terrain',
    subtitle: 'Supports à contrôler, infractions à constater et à suivre',
    actions: [
      { label: 'Signaler une infraction', href: '/inspections?nouveau=1', icon: AlertTriangle },
      { label: 'Cadastre', href: '/cadastre', icon: Map },
      { label: 'Inspections', href: '/inspections', icon: AlertTriangle }
    ]
  },
  financier: {
    title: 'Mobilisation des recettes',
    subtitle: 'Redevances encaissées, paiements à confirmer et recouvrement',
    actions: [
      { label: 'Paiements', href: '/paiements', icon: CreditCard },
      { label: 'Rapports', href: '/rapports', icon: FileBarChart },
      { label: 'Statistiques', href: '/statistiques', icon: BarChart3 }
    ]
  },
  lecteur: {
    title: 'Consultation du registre',
    subtitle: 'Dossiers, cadastre et statistiques de la publicité extérieure',
    actions: [
      { label: 'Dossiers', href: '/dossiers', icon: FileText },
      { label: 'Cadastre', href: '/cadastre', icon: Map },
      { label: 'Statistiques', href: '/statistiques', icon: BarChart3 }
    ]
  }
}

export function DashboardHero() {
  const { profile, def, canAccess } = useProfile()
  const hero = HERO[profile]
  const quickActions = hero.actions.filter((a) => canAccess(a.href.split('?')[0]))

  return (
    <Card className="overflow-hidden border-0 shadow-lg">
      <CardContent className="p-0 m-0">
        <div className="relative h-48 sm:h-56 md:h-64 lg:h-72 w-full">
          {/* Image Grid */}
          <div className="grid grid-cols-3 absolute inset-0">
            {images.map((image, index) => (
              <div key={index} className="relative h-full w-full overflow-hidden group">
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes="(max-width: 768px) 33vw, 33vw"
                  className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
                  priority={index === 0}
                />
                {/* Individual image overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                {/* Image label */}
                <span className="absolute bottom-2 left-2 text-[10px] sm:text-xs font-medium text-white/90 bg-black/40 px-2 py-0.5 rounded-full backdrop-blur-sm">
                  {image.label}
                </span>
              </div>
            ))}
          </div>
          
          {/* Full overlay gradient for text readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none z-10" />
          
          {/* Content */}
          <div className="absolute inset-0 bottom-0 left-0 right-0 p-4 sm:p-6 lg:p-8 flex flex-col justify-end z-20">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 w-full">
              <div>
                <p className="text-xs sm:text-sm font-medium text-primary-foreground/80 uppercase tracking-wider mb-1">
                  ARGPK 360 · {def.label}
                </p>
                <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight drop-shadow-lg">
                  <span className="text-orange-300">{hero.title}</span>
                </h1>
                <p className="text-sm sm:text-base text-white/80 mt-1 sm:mt-2 max-w-xl drop-shadow">
                  {hero.subtitle}
                </p>
                <p className="mt-2 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/90">
                  Recenser · Réguler · Contrôler · Mobiliser
                </p>
              </div>
              
              {/* Quick Actions */}
              <div className="flex flex-wrap gap-2">
                {quickActions.map((action) => (
                  <Button
                    key={action.href}
                    asChild
                    size="sm"
                    variant="secondary"
                    className="bg-white/15 hover:bg-white/25 text-white border-white/20 backdrop-blur-sm"
                  >
                    <Link href={action.href}>
                      <action.icon className="mr-1.5 h-3.5 w-3.5" />
                      <span className="hidden xs:inline">{action.label}</span>
                      <span className="xs:hidden">{action.label.split(' ')[0]}</span>
                      <ArrowRight className="ml-1 h-3 w-3 hidden sm:inline" />
                    </Link>
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
