import { redirect } from 'next/navigation'
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/app-sidebar'
import { Separator } from '@/components/ui/separator'
import { ToastProvider } from '@/components/toast-provider'
import { HeaderActions } from '@/components/header-actions'
import { ProfileProvider } from '@/components/profile-provider'
import { AppBreadcrumb } from '@/components/app-breadcrumb'
import { CommandPalette } from '@/components/command-palette'
import { ThemeToggle } from '@/components/theme-toggle'
import { getProfile } from '@/lib/profile-server'
import { getAlerts } from '@/lib/alerts'

export default async function DashboardLayout({
  children
}: {
  children: React.ReactNode
}) {
  const profile = await getProfile()
  if (!profile) redirect('/profil')
  const alerts = await getAlerts(profile)

  return (
    <ProfileProvider profile={profile}>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/80">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <AppBreadcrumb />
            <div className="flex-1" />
            <CommandPalette />
            <ThemeToggle />
            <HeaderActions alerts={alerts} />
          </header>
          <main className="flex-1 overflow-auto p-4 sm:p-6">
            {children}
          </main>
        </SidebarInset>
        <ToastProvider />
      </SidebarProvider>
    </ProfileProvider>
  )
}
