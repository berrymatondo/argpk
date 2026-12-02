import Link from 'next/link'
import { ArrowRight, CheckCircle2, type LucideIcon } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export interface WatchItem {
  id: string
  primary: string
  secondary: string
  badge: { label: string; tone: 'good' | 'warning' | 'critical' | 'info' }
}

const TONES: Record<WatchItem['badge']['tone'], string> = {
  good: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  warning: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  critical: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
  info: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
}

/** Liste de suivi compacte pour le tableau de bord (éléments demandant une action). */
export function WatchList({
  title,
  description,
  icon: Icon,
  items,
  href,
  emptyText
}: {
  title: string
  description: string
  icon: LucideIcon
  items: WatchItem[]
  href: string
  emptyText: string
}) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Icon className="h-4 w-4 text-primary" />
              {title}
            </CardTitle>
            <CardDescription className="mt-1">{description}</CardDescription>
          </div>
          <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline">
            Tout voir <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </CardHeader>
      <CardContent className="flex-1">
        {items.length === 0 ? (
          <div className="flex h-full min-h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center">
            <CheckCircle2 className="h-7 w-7 text-emerald-600" />
            <p className="text-sm text-muted-foreground">{emptyText}</p>
          </div>
        ) : (
          <ul className="divide-y">
            {items.slice(0, 6).map((it) => (
              <li key={it.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{it.primary}</p>
                  <p className="truncate text-xs text-muted-foreground">{it.secondary}</p>
                </div>
                <Badge variant="secondary" className={`shrink-0 ${TONES[it.badge.tone]}`}>{it.badge.label}</Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
