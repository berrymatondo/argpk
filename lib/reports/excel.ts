/**
 * Moteur Excel commun (vrais fichiers .xlsx) : bannière de marque,
 * feuille de synthèse avec cartes KPI et graphiques, tableaux stylés
 * (zébrage, badges de statut, barres de données, filtres, totaux).
 */
import type ExcelJS from 'exceljs'
import type { ChartImage } from './charts'
import { loadLogo, ORG_NAME } from './pdf'
import { BRAND, SERIES, STATUS, argb, fmtDateTime, type StatusDef, type Tone } from './theme'

export interface XlsColumn<T> {
  header: string
  width?: number
  type?: 'text' | 'number' | 'money' | 'date' | 'percent'
  value: (row: T) => string | number | Date | null | undefined
  status?: (row: T) => StatusDef
  /** Barre de données proportionnelle dans la cellule. */
  dataBar?: boolean
  /** Inclure une somme dans la ligne de total. */
  total?: boolean
}

export interface XlsKpi {
  label: string
  value: string | number
  hint?: string
  tone?: Tone | 'brand'
  numFmt?: string
}

const MONEY_FMT = '#,##0 "FC"'
const thin = { style: 'thin' as const, color: { argb: argb(BRAND.border) } }

const colLetter = (n: number) => {
  let s = ''
  while (n > 0) {
    const m = (n - 1) % 26
    s = String.fromCharCode(65 + m) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

export class ReportWorkbook {
  private constructor(
    public wb: ExcelJS.Workbook,
    private title: string,
    private logo: string | null
  ) {}

  static async create(title: string) {
    const [{ default: Excel }, logo] = await Promise.all([import('exceljs'), loadLogo()])
    const wb = new Excel.Workbook()
    wb.creator = 'ARGPK'
    wb.company = ORG_NAME
    wb.title = title
    wb.created = new Date()
    return new ReportWorkbook(wb, title, logo)
  }

  /** Bannière verte (titre + sous-titre) sur les premières lignes. */
  private banner(ws: ExcelJS.Worksheet, span: number, title: string, subtitle?: string) {
    const last = colLetter(Math.max(span, 4))
    ws.mergeCells(`A1:${last}1`)
    ws.mergeCells(`A2:${last}2`)
    const t = ws.getCell('A1')
    t.value = `ARGPK  ·  ${title}`
    t.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } }
    t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(BRAND.primaryDark) } }
    t.alignment = { vertical: 'middle', indent: 1 }
    ws.getRow(1).height = 34

    const s = ws.getCell('A2')
    s.value = `${subtitle ? subtitle + '   |   ' : ''}Édité le ${fmtDateTime()}   |   ${ORG_NAME}`
    s.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FFFFFFFF' } }
    s.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(BRAND.primary) } }
    s.alignment = { vertical: 'middle', indent: 1 }
    ws.getRow(2).height = 20

    // liseré doré
    for (let c = 1; c <= Math.max(span, 4); c++) {
      ws.getCell(3, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(BRAND.accent) } }
    }
    ws.getRow(3).height = 4
  }

  private pageSetup(ws: ExcelJS.Worksheet, landscape = true) {
    ws.pageSetup = {
      orientation: landscape ? 'landscape' : 'portrait',
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 }
    }
    ws.headerFooter = {
      oddHeader: `&L&"Calibri,Bold"&10ARGPK&R&9${this.title}`,
      oddFooter: `&L&8${ORG_NAME}&R&8Page &P / &N`
    }
  }

  /** Feuille de synthèse : cartes KPI + graphiques. */
  summarySheet(opts: { name?: string; subtitle?: string; kpis: XlsKpi[]; charts?: { title: string; img: ChartImage }[]; notes?: string[] }) {
    const ws = this.wb.addWorksheet(opts.name ?? 'Synthèse', {
      views: [{ showGridLines: false }],
      properties: { tabColor: { argb: argb(BRAND.primary) } }
    })
    const cols = 12
    ws.columns = Array.from({ length: cols }, () => ({ width: 14 }))
    this.banner(ws, cols, this.title, opts.subtitle)

    if (this.logo) {
      const id = this.wb.addImage({ base64: this.logo, extension: 'png' })
      ws.addImage(id, { tl: { col: cols - 1.15, row: 0.12 }, ext: { width: 52, height: 41 } })
    }

    // Cartes KPI : 3 colonnes de large, 4 par ligne
    let row = 5
    const perRow = 4
    opts.kpis.forEach((k, i) => {
      const col = (i % perRow) * 3 + 1
      if (i > 0 && i % perRow === 0) row += 5
      const color = k.tone && k.tone !== 'brand' ? STATUS[k.tone].solid : SERIES[0]
      const range = (r: number) => `${colLetter(col)}${r}:${colLetter(col + 2)}${r}`
      ws.mergeCells(range(row))
      ws.mergeCells(range(row + 1))
      ws.mergeCells(range(row + 2))

      const top = ws.getCell(row, col)
      top.value = k.label.toUpperCase()
      top.font = { size: 8, bold: true, color: { argb: argb(BRAND.muted) } }
      const val = ws.getCell(row + 1, col)
      val.value = k.value
      if (k.numFmt) val.numFmt = k.numFmt
      val.font = { size: 18, bold: true, color: { argb: argb(BRAND.ink) } }
      val.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }
      const hint = ws.getCell(row + 2, col)
      hint.value = k.hint ?? ''
      hint.font = { size: 8, color: { argb: argb(color) } }

      for (let r = row; r <= row + 2; r++) {
        for (let c = col; c <= col + 2; c++) {
          const cell = ws.getCell(r, c)
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(r === row ? BRAND.primaryLight : '#ffffff') } }
          cell.border = {
            top: r === row ? { style: 'thick', color: { argb: argb(color) } } : undefined,
            bottom: r === row + 2 ? thin : undefined,
            left: c === col ? thin : undefined,
            right: c === col + 2 ? thin : undefined
          }
          if (r !== row + 1) cell.alignment = { vertical: 'middle', indent: 1 }
        }
      }
      ws.getRow(row).height = 18
      ws.getRow(row + 1).height = 30
      ws.getRow(row + 2).height = 16
    })
    row += 5

    // Graphiques (2 par ligne)
    const charts = opts.charts ?? []
    const colPx = 14 * 7 + 5 // largeur approx. d'une colonne
    const rowPx = 20
    let r = row
    for (let i = 0; i < charts.length; i += 2) {
      const pair = charts.slice(i, i + 2)
      const single = pair.length === 1 && charts.length === 1
      let maxRows = 0
      pair.forEach((c, j) => {
        const startCol = j === 0 ? 0 : 6
        const t = ws.getCell(r, startCol + 1)
        t.value = c.title
        t.font = { size: 11, bold: true, color: { argb: argb(BRAND.primaryDark) } }
        const width = single ? colPx * 12 - 20 : colPx * 6 - 14
        const height = (c.img.height / c.img.width) * width
        const id = this.wb.addImage({ base64: c.img.dataUrl, extension: 'png' })
        ws.addImage(id, { tl: { col: startCol + 0.05, row: r + 0.1 }, ext: { width, height } })
        maxRows = Math.max(maxRows, Math.ceil(height / rowPx) + 2)
      })
      ws.getRow(r).height = 20
      r += maxRows + 1
    }

    if (opts.notes?.length) {
      const t = ws.getCell(r, 1)
      t.value = 'À retenir'
      t.font = { size: 11, bold: true, color: { argb: argb(BRAND.primaryDark) } }
      opts.notes.forEach((n, i) => {
        ws.mergeCells(r + 1 + i, 1, r + 1 + i, cols)
        const c = ws.getCell(r + 1 + i, 1)
        c.value = `•  ${n}`
        c.font = { size: 10, color: { argb: argb(BRAND.ink) } }
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(BRAND.primaryLight) } }
        c.alignment = { indent: 1, vertical: 'middle' }
      })
    }

    this.pageSetup(ws, false)
    return ws
  }

  /** Feuille tableau : en-têtes colorés, zébrage, statuts, filtres, totaux. */
  tableSheet<T>(opts: { name: string; subtitle?: string; columns: XlsColumn<T>[]; rows: T[]; tabColor?: string }) {
    const { columns, rows } = opts
    const ws = this.wb.addWorksheet(opts.name, {
      views: [{ state: 'frozen', ySplit: 5, showGridLines: false }],
      properties: { tabColor: { argb: argb(opts.tabColor ?? SERIES[1]) } }
    })
    ws.columns = columns.map((c) => ({ width: c.width ?? Math.max(12, c.header.length + 4) }))
    this.banner(ws, columns.length, opts.name, opts.subtitle ?? `${rows.length} enregistrement(s)`)

    const headerRow = 5
    const hr = ws.getRow(headerRow)
    columns.forEach((c, i) => {
      const cell = hr.getCell(i + 1)
      cell.value = c.header
      cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(BRAND.primary) } }
      cell.alignment = { vertical: 'middle', horizontal: c.type && c.type !== 'text' ? 'right' : c.status ? 'center' : 'left', wrapText: true, indent: c.type && c.type !== 'text' ? 0 : 1 }
      cell.border = { bottom: { style: 'medium', color: { argb: argb(BRAND.primaryDark) } } }
    })
    hr.height = 26

    rows.forEach((row, ri) => {
      const r = ws.getRow(headerRow + 1 + ri)
      r.height = 20
      const zebra = ri % 2 === 1
      columns.forEach((c, ci) => {
        const cell = r.getCell(ci + 1)
        const st = c.status?.(row)
        let v = st ? st.label : c.value(row)
        if (c.type === 'date' && typeof v === 'string' && v) {
          const d = new Date(v)
          if (!Number.isNaN(d.getTime())) v = d
        }
        cell.value = (v ?? '') as ExcelJS.CellValue
        cell.font = { size: 10, color: { argb: argb(BRAND.ink) } }
        cell.border = { bottom: thin }
        cell.alignment = { vertical: 'middle', indent: c.type && c.type !== 'text' ? 0 : 1 }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(zebra ? BRAND.zebra : '#ffffff') } }
        if (c.type === 'money') cell.numFmt = MONEY_FMT
        if (c.type === 'number') cell.numFmt = '#,##0'
        if (c.type === 'percent') cell.numFmt = '0%'
        if (c.type === 'date') {
          cell.numFmt = 'dd/mm/yyyy'
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
        }
        if (st) {
          const s = STATUS[st.tone]
          cell.value = `●  ${st.label}`
          cell.font = { size: 9, bold: true, color: { argb: argb(s.fg) } }
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(s.bg) } }
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
          cell.border = { bottom: { style: 'thin', color: { argb: 'FFFFFFFF' } }, top: { style: 'thin', color: { argb: 'FFFFFFFF' } } }
        }
      })
    })

    const first = headerRow + 1
    const last = headerRow + rows.length

    // Ligne de total
    if (rows.length && columns.some((c) => c.total)) {
      const tr = ws.getRow(last + 1)
      tr.height = 24
      columns.forEach((c, ci) => {
        const cell = tr.getCell(ci + 1)
        const L = colLetter(ci + 1)
        if (ci === 0) cell.value = 'TOTAL'
        else if (c.total) {
          cell.value = { formula: `SUBTOTAL(9,${L}${first}:${L}${last})` }
          cell.numFmt = c.type === 'money' ? MONEY_FMT : '#,##0'
        }
        cell.font = { bold: true, size: 10, color: { argb: argb(BRAND.primaryDark) } }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(BRAND.primaryLight) } }
        cell.border = { top: { style: 'double', color: { argb: argb(BRAND.primary) } } }
        cell.alignment = { vertical: 'middle', indent: ci === 0 ? 1 : 0 }
      })
    }

    if (rows.length) {
      ws.autoFilter = { from: { row: headerRow, column: 1 }, to: { row: headerRow, column: columns.length } }
      columns.forEach((c, ci) => {
        if (!c.dataBar) return
        const L = colLetter(ci + 1)
        ws.addConditionalFormatting({
          ref: `${L}${first}:${L}${last}`,
          rules: [
            {
              type: 'dataBar',
              priority: ci + 1,
              gradient: false,
              cfvo: [{ type: 'num', value: 0 }, { type: 'max' }],
              color: { argb: argb(SERIES[ci % 2 === 0 ? 0 : 1]) }
            } as unknown as ExcelJS.ConditionalFormattingRule
          ]
        })
      })
    } else {
      ws.mergeCells(first, 1, first, columns.length)
      const c = ws.getCell(first, 1)
      c.value = 'Aucune donnée pour les filtres sélectionnés'
      c.font = { italic: true, color: { argb: argb(BRAND.muted) } }
      c.alignment = { horizontal: 'center' }
    }

    this.pageSetup(ws, columns.length > 5)
    return ws
  }

  async save(filename: string) {
    const buffer = await this.wb.xlsx.writeBuffer()
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    downloadBlob(blob, filename)
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
