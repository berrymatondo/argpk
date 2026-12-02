import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { type LucideIcon } from 'lucide-react'

interface StatCardProps {
  title: string
  value: string | number
  description?: string
  icon: LucideIcon
  trend?: {
    value: number
    positive: boolean
  }
  href?: string
}

export function StatCard({ title, value, description, icon: Icon, trend, href }: StatCardProps) {
  const content = (
    <Card className={href ? 'cursor-pointer transition-colors hover:bg-muted/50' : ''}>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0 p-3 sm:p-6 sm:pb-2">
        <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="p-3 pt-0 sm:p-6 sm:pt-0">
        <div className="text-lg sm:text-2xl font-bold truncate">{value}</div>
        {description && (
          <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1 truncate">{description}</p>
        )}
        {trend && (
          <p className={`text-[10px] sm:text-xs mt-0.5 sm:mt-1 ${trend.positive ? 'text-primary' : 'text-destructive'}`}>
            {trend.positive ? '+' : ''}{trend.value}%<span className="hidden xs:inline"> par rapport au mois dernier</span>
          </p>
        )}
      </CardContent>
    </Card>
  )

  if (href) {
    return <Link href={href}>{content}</Link>
  }

  return content
}
