'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { Repeat } from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar
} from '@/components/ui/sidebar'
import { NAV_ICONS } from '@/components/nav-icons'
import { PROFILE_ICONS } from '@/components/profile-icon'
import { useProfile } from '@/components/profile-provider'
import { changerProfil } from '@/lib/profile-actions'
import { navFor } from '@/lib/profiles'

export function AppSidebar() {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  const { profile, def } = useProfile()
  const sections = navFor(profile)
  const ProfileIcon = PROFILE_ICONS[profile]

  const handleNavClick = () => {
    setOpenMobile(false)
  }

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/'))

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border p-4">
        <Link href="/" className="flex items-center gap-3" onClick={handleNavClick}>
          <div className="relative h-10 w-10 overflow-hidden rounded-lg flex-shrink-0 bg-white">
            <Image
              src="/images/logo-argpk.png"
              alt="Logo ARGPK"
              fill
              className="object-contain p-0.5"
            />
          </div>
          <div className="flex flex-col group-data-[collapsible=icon]:hidden">
            <span className="text-lg font-bold leading-tight text-sidebar-foreground">ARGPK 360</span>
            <span className="text-[11px] text-sidebar-foreground/70">Recenser · Réguler · Contrôler · Mobiliser</span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {sections.map((section) => (
          <SidebarGroup key={section.title}>
            <SidebarGroupLabel className="text-sidebar-foreground/50">{section.title}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => {
                  const Icon = NAV_ICONS[item.href]
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild isActive={isActive(item.href)} tooltip={item.title} className="transition-colors">
                        <Link href={item.href} onClick={handleNavClick}>
                          <Icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-4 group-data-[collapsible=icon]:p-2">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground">
            <ProfileIcon className="h-4 w-4" />
          </div>
          <div className="flex flex-1 flex-col min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="text-sm font-medium text-sidebar-foreground truncate">{def.label}</span>
            <span className="text-xs text-sidebar-foreground/70 truncate">{def.focus}</span>
          </div>
          <form action={changerProfil} className="group-data-[collapsible=icon]:hidden">
            <button
              type="submit"
              title="Changer de profil"
              aria-label="Changer de profil"
              className="rounded-md p-2 text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors"
            >
              <Repeat className="h-4 w-4" />
            </button>
          </form>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
