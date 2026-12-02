'use client'

import { useState } from 'react'
import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import type { ReportFormat } from '@/lib/reports'
import { useProfile } from '@/components/profile-provider'

interface ExportMenuProps {
  /** Génère le fichier au format demandé. */
  onExport: (format: ReportFormat) => Promise<void>
  /** Nom affiché dans les notifications (ex. « 12 dossiers »). */
  label: string
  className?: string
}

export function ExportMenu({ onExport, label, className }: ExportMenuProps) {
  const [busy, setBusy] = useState<ReportFormat | null>(null)
  const { can } = useProfile()

  const run = async (format: ReportFormat) => {
    setBusy(format)
    try {
      await onExport(format)
      toast.success(format === 'pdf' ? 'Rapport PDF généré' : 'Classeur Excel généré', {
        description: `${label} exporté(s) avec graphiques et synthèse.`
      })
    } catch (e) {
      console.error(e)
      toast.error("Échec de l'export", { description: 'Le fichier n’a pas pu être généré.' })
    } finally {
      setBusy(null)
    }
  }

  if (!can('exporter')) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={busy !== null} className={className}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          {busy ? 'Génération…' : 'Exporter'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>Format du rapport</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => run('pdf')}>
          <FileText className="mr-2 h-4 w-4 text-red-600" />
          <div className="flex flex-col">
            <span>Rapport PDF</span>
            <span className="text-xs text-muted-foreground">Synthèse, graphiques et tableau</span>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => run('xlsx')}>
          <FileSpreadsheet className="mr-2 h-4 w-4 text-green-700" />
          <div className="flex flex-col">
            <span>Classeur Excel</span>
            <span className="text-xs text-muted-foreground">Feuille de synthèse et données filtrables</span>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
