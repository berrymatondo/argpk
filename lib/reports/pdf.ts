/**
 * Moteur PDF commun : en-tête de marque, cartes KPI, graphiques,
 * tableaux stylés avec badges de statut, pieds de page numérotés.
 */
import { jsPDF } from 'jspdf'
import autoTable, { type CellHookData, type RowInput } from 'jspdf-autotable'
import type { ChartImage } from './charts'
import { BRAND, SERIES, STATUS, fmtDateTime, hexToRgb, type StatusDef, type Tone } from './theme'

export const ORG_NAME = 'Autorité de Régulation de la Publicité de Kinshasa'

let logoCache: Promise<string | null> | null = null

/** Charge et réduit le logo (PNG) une seule fois. */
export function loadLogo(): Promise<string | null> {
  if (!logoCache) {
    logoCache = new Promise((resolve) => {
      const img = new Image()
      img.onload = () => {
        const w = 300
        const h = Math.round((img.height / img.width) * w)
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        c.getContext('2d')!.drawImage(img, 0, 0, w, h)
        resolve(c.toDataURL('image/png'))
      }
      img.onerror = () => resolve(null)
      img.src = '/images/logo-argpk.png'
    })
  }
  return logoCache
}

export interface Kpi {
  label: string
  value: string
  hint?: string
  tone?: Tone | 'brand'
}

export interface PdfColumn<T> {
  header: string
  value: (row: T) => string | number
  align?: 'left' | 'center' | 'right'
  width?: number
  /** Affiche la valeur sous forme de badge coloré. */
  status?: (row: T) => StatusDef
  bold?: boolean
  /** Ne jamais couper la valeur sur deux lignes (montants, dates). */
  noWrap?: boolean
}

type RGB = [number, number, number]
const rgb = (hex: string) => hexToRgb(hex) as RGB

export class ReportPdf {
  doc: jsPDF
  y: number
  readonly margin = 14
  readonly pageW: number
  readonly pageH: number
  private title: string
  private logo: string | null
  private reference?: string

  private constructor(opts: { title: string; orientation: 'portrait' | 'landscape'; logo: string | null; reference?: string }) {
    this.doc = new jsPDF({ orientation: opts.orientation, unit: 'mm', format: 'a4', compress: true })
    this.pageW = this.doc.internal.pageSize.getWidth()
    this.pageH = this.doc.internal.pageSize.getHeight()
    this.title = opts.title
    this.logo = opts.logo
    this.reference = opts.reference
    this.y = 0
    this.doc.setProperties({ title: opts.title, author: 'ARGPK', creator: 'ARGPK – Plateforme de gestion' })
  }

  static async create(opts: {
    title: string
    subtitle?: string
    orientation?: 'portrait' | 'landscape'
    reference?: string
    badge?: string
  }) {
    const logo = await loadLogo()
    const pdf = new ReportPdf({ title: opts.title, orientation: opts.orientation ?? 'portrait', logo, reference: opts.reference })
    pdf.drawCover(opts.subtitle, opts.badge)
    return pdf
  }

  get contentW() {
    return this.pageW - this.margin * 2
  }

  /* ---------------- En-tête principal ---------------- */
  private drawCover(subtitle?: string, badge?: string) {
    const { doc, pageW } = this
    const h = 38
    doc.setFillColor(...rgb(BRAND.primaryDark))
    doc.rect(0, 0, pageW, h, 'F')
    doc.setFillColor(...rgb(BRAND.primary))
    doc.triangle(pageW * 0.45, 0, pageW, 0, pageW, h, 'F')

    // Cercles décoratifs translucides
    const gs = (opacity: number) => doc.setGState(new (doc as any).GState({ opacity }))
    gs(0.08)
    doc.setFillColor(255, 255, 255)
    doc.circle(pageW - 18, 4, 22, 'F')
    doc.circle(pageW - 52, h + 4, 16, 'F')
    gs(1)

    // Bande dorée
    doc.setFillColor(...rgb(BRAND.accent))
    doc.rect(0, h, pageW, 1.4, 'F')

    // Tuile logo
    const tile = 24
    doc.setFillColor(255, 255, 255)
    doc.roundedRect(this.margin, 7, tile, tile, 3, 3, 'F')
    if (this.logo) {
      const lw = tile - 4
      const lh = lw * (1072 / 1360)
      doc.addImage(this.logo, 'PNG', this.margin + 2, 7 + (tile - lh) / 2, lw, lh)
    }

    const tx = this.margin + tile + 7
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setCharSpace(0.6)
    doc.text('ARGPK', tx, 12)
    doc.setCharSpace(0)
    doc.setFontSize(17)
    doc.text(this.title, tx, 20.5, { maxWidth: pageW - tx - 52 })
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(208, 235, 216)
    if (subtitle) doc.text(subtitle, tx, 27.5, { maxWidth: pageW - tx - 52 })
    doc.setFontSize(7.5)
    doc.text(ORG_NAME, tx, 33)

    // Bloc droit : date et référence
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(7.5)
    doc.text('Édité le', pageW - this.margin, 12, { align: 'right' })
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.text(fmtDateTime(), pageW - this.margin, 17, { align: 'right' })
    if (this.reference) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.5)
      doc.text('Référence', pageW - this.margin, 23, { align: 'right' })
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.text(this.reference, pageW - this.margin, 28, { align: 'right' })
    }
    if (badge) {
      doc.setFontSize(8)
      const w = doc.getTextWidth(badge) + 8
      doc.setFillColor(...rgb(BRAND.accent))
      doc.roundedRect(pageW - this.margin - w, 30.5, w, 5.5, 2.75, 2.75, 'F')
      doc.setTextColor(...rgb(BRAND.primaryDark))
      doc.text(badge, pageW - this.margin - w / 2, 34.2, { align: 'center' })
    }
    this.y = h + 9
  }

  /** En-têtes compacts et pieds de page, appliqués à la fin. */
  private drawChrome() {
    const { doc, pageW, pageH } = this
    const total = doc.getNumberOfPages()
    for (let p = 1; p <= total; p++) {
      doc.setPage(p)
      if (p > 1) {
        doc.setFillColor(...rgb(BRAND.primaryDark))
        doc.rect(0, 0, pageW, 11, 'F')
        doc.setFillColor(...rgb(BRAND.accent))
        doc.rect(0, 11, pageW, 0.8, 'F')
        doc.setTextColor(255, 255, 255)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8.5)
        doc.text(`ARGPK  ·  ${this.title}`, this.margin, 7.2)
        if (this.reference) {
          doc.setFont('helvetica', 'normal')
          doc.text(this.reference, pageW - this.margin, 7.2, { align: 'right' })
        }
      }
      doc.setDrawColor(...rgb(BRAND.border))
      doc.setLineWidth(0.3)
      doc.line(this.margin, pageH - 12, pageW - this.margin, pageH - 12)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7)
      doc.setTextColor(...rgb(BRAND.muted))
      doc.text(`ARGPK  ·  ${ORG_NAME}`, this.margin, pageH - 7.5)
      if (pageW > 250) doc.text('Document généré automatiquement – usage administratif', pageW / 2, pageH - 7.5, { align: 'center' })
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...rgb(BRAND.primary))
      doc.text(`Page ${p} / ${total}`, pageW - this.margin, pageH - 7.5, { align: 'right' })
    }
  }

  /* ---------------- Mise en page ---------------- */
  ensureSpace(h: number) {
    if (this.y + h > this.pageH - 18) {
      this.doc.addPage()
      this.y = 20
    }
  }

  /** Titre de section ; `keepWith` réserve la hauteur du bloc qui suit pour éviter un titre orphelin. */
  section(title: string, subtitle?: string, keepWith = 12) {
    this.ensureSpace((subtitle ? 15 : 11) + keepWith)
    const { doc } = this
    doc.setFillColor(...rgb(BRAND.primary))
    doc.roundedRect(this.margin, this.y, 1.6, subtitle ? 10 : 6.5, 0.8, 0.8, 'F')
    doc.setTextColor(...rgb(BRAND.ink))
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.text(title, this.margin + 4.5, this.y + 4.8)
    if (subtitle) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(...rgb(BRAND.muted))
      doc.text(subtitle, this.margin + 4.5, this.y + 9.6)
    }
    this.y += subtitle ? 15 : 11
  }

  paragraph(text: string, size = 9) {
    const { doc } = this
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(size)
    doc.setTextColor(...rgb(BRAND.ink))
    const lines = doc.splitTextToSize(text, this.contentW)
    const h = lines.length * size * 0.45
    this.ensureSpace(h + 2)
    doc.text(lines, this.margin, this.y + size * 0.35)
    this.y += h + 3
  }

  /** Encadré de mise en avant (synthèse, observations). */
  callout(title: string, text: string, tone: Tone | 'brand' = 'brand') {
    const { doc } = this
    const colors = tone === 'brand' ? { bg: BRAND.primaryLight, fg: BRAND.primaryDark, solid: BRAND.primary } : STATUS[tone]
    doc.setFontSize(9)
    const lines = doc.splitTextToSize(text, this.contentW - 12)
    const h = 11 + lines.length * 4.1
    this.ensureSpace(h + 4)
    doc.setFillColor(...rgb(colors.bg))
    doc.roundedRect(this.margin, this.y, this.contentW, h, 2.5, 2.5, 'F')
    doc.setFillColor(...rgb(colors.solid))
    doc.roundedRect(this.margin, this.y, 1.8, h, 0.9, 0.9, 'F')
    doc.setTextColor(...rgb(colors.fg))
    doc.setFont('helvetica', 'bold')
    doc.text(title, this.margin + 6, this.y + 6)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...rgb(BRAND.ink))
    doc.text(lines, this.margin + 6, this.y + 11.2)
    this.y += h + 6
  }

  /** Rangée de cartes indicateurs (4 par ligne max). */
  kpis(items: Kpi[], perRow = Math.min(4, items.length)) {
    const { doc } = this
    const gap = 4
    const w = (this.contentW - gap * (perRow - 1)) / perRow
    const h = 23
    items.forEach((k, i) => {
      const col = i % perRow
      if (col === 0) {
        if (i > 0) this.y += h + gap
        this.ensureSpace(h + 2)
      }
      const x = this.margin + col * (w + gap)
      const accent = k.tone && k.tone !== 'brand' ? STATUS[k.tone].solid : SERIES[0]
      doc.setFillColor(...rgb('#e9eeeb'))
      doc.roundedRect(x + 0.4, this.y + 0.6, w, h, 2.5, 2.5, 'F')
      doc.setFillColor(255, 255, 255)
      doc.setDrawColor(...rgb(BRAND.border))
      doc.setLineWidth(0.25)
      doc.roundedRect(x, this.y, w, h, 2.5, 2.5, 'FD')
      doc.setFillColor(...rgb(accent))
      doc.roundedRect(x, this.y, w, 1.6, 0.8, 0.8, 'F')
      doc.rect(x, this.y + 0.8, w, 0.8, 'F')

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.5)
      doc.setTextColor(...rgb(BRAND.muted))
      doc.text(k.label.toUpperCase(), x + 4, this.y + 7.5, { maxWidth: w - 8 })
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(w < 45 ? 12 : 14.5)
      doc.setTextColor(...rgb(BRAND.ink))
      doc.text(k.value, x + 4, this.y + 15.2, { maxWidth: w - 8 })
      if (k.hint) {
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(7)
        doc.setTextColor(...rgb(accent))
        doc.text(k.hint, x + 4, this.y + 20, { maxWidth: w - 8 })
      }
    })
    this.y += h + 7
  }

  /** Graphique dans une carte, avec titre optionnel. */
  /** Taille de l'image dans une carte de largeur donnée (hauteur plafonnée, image centrée). */
  private imgBox(img: ChartImage, cardW: number) {
    const MAX_H = this.pageW > 250 ? 44 : 70
    let w = cardW - 6
    let h = (img.height / img.width) * w
    if (h > MAX_H) {
      h = MAX_H
      w = (img.width / img.height) * h
    }
    return { w, h }
  }

  chart(img: ChartImage, opts: { title?: string; width?: number; x?: number; advance?: boolean } = {}) {
    const width = opts.width ?? this.contentW
    const box = this.imgBox(img, width)
    const height = box.h
    const titleH = opts.title ? 7 : 0
    const total = height + titleH + 6
    if (opts.advance !== false) this.ensureSpace(total)
    const x = opts.x ?? this.margin
    const { doc } = this
    doc.setDrawColor(...rgb(BRAND.border))
    doc.setLineWidth(0.25)
    doc.setFillColor(255, 255, 255)
    doc.roundedRect(x, this.y, width, total, 2.5, 2.5, 'FD')
    if (opts.title) {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.setTextColor(...rgb(BRAND.ink))
      doc.text(opts.title, x + 4, this.y + 6)
    }
    doc.addImage(img.dataUrl, 'PNG', x + (width - box.w) / 2, this.y + titleH + 3, box.w, box.h, undefined, 'FAST')
    if (opts.advance !== false) this.y += total + 6
    return total
  }

  /** Hauteur occupée par un graphique (ou une rangée) d'une largeur donnée. */
  chartBlockHeight(items: { img: ChartImage; title?: string }[], width = this.contentW) {
    const gap = 5
    const w = (width - gap * (items.length - 1)) / items.length
    return Math.max(...items.map((it) => this.imgBox(it.img, w).h + (it.title ? 7 : 0) + 6))
  }

  /** Deux graphiques côte à côte. */
  chartsRow(items: { img: ChartImage; title?: string }[]) {
    const gap = 5
    const w = (this.contentW - gap * (items.length - 1)) / items.length
    const maxH = this.chartBlockHeight(items)
    this.ensureSpace(maxH)
    items.forEach((it, i) => this.chart(it.img, { title: it.title, width: w, x: this.margin + i * (w + gap), advance: false }))
    this.y += maxH + 6
  }

  /** Grille clé / valeur (fiches, reçus). */
  keyValues(pairs: [string, string][], columns = 2) {
    const { doc } = this
    const gap = 4
    const w = (this.contentW - gap * (columns - 1)) / columns
    const h = 13
    pairs.forEach(([label, value], i) => {
      const col = i % columns
      if (col === 0) {
        if (i > 0) this.y += h + 3
        this.ensureSpace(h + 2)
      }
      const x = this.margin + col * (w + gap)
      doc.setFillColor(...rgb(BRAND.zebra))
      doc.roundedRect(x, this.y, w, h, 2, 2, 'F')
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7)
      doc.setTextColor(...rgb(BRAND.muted))
      doc.text(label.toUpperCase(), x + 3.5, this.y + 4.8)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.5)
      doc.setTextColor(...rgb(BRAND.ink))
      doc.text(doc.splitTextToSize(value || '—', w - 7)[0], x + 3.5, this.y + 10)
    })
    this.y += h + 7
  }

  /** Badge de statut isolé. */
  statusPill(def: StatusDef, x: number, y: number, size = 8) {
    const { doc } = this
    const c = STATUS[def.tone]
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(size)
    const w = doc.getTextWidth(def.label) + 8
    const h = size * 0.62
    doc.setFillColor(...rgb(c.bg))
    doc.roundedRect(x, y - h / 2, w, h, h / 2, h / 2, 'F')
    doc.setFillColor(...rgb(c.solid))
    doc.circle(x + 2.6, y, 0.9, 'F')
    doc.setTextColor(...rgb(c.fg))
    doc.text(def.label, x + 4.6, y + size * 0.12)
    return w
  }

  /** Tableau stylé, avec badges de statut et ligne de total optionnelle. */
  table<T>(columns: PdfColumn<T>[], rows: T[], opts: { foot?: (string | number)[]; emptyText?: string } = {}) {
    const { doc } = this
    this.ensureSpace(20)
    const body: RowInput[] = rows.length
      ? rows.map((r) => columns.map((c) => (c.status ? c.status(r).label : String(c.value(r)))))
      : [[{ content: opts.emptyText ?? 'Aucune donnée', colSpan: columns.length, styles: { halign: 'center', textColor: rgb(BRAND.muted), fontStyle: 'italic' } }]]

    const statusFor = (col: number, rowIdx: number) => {
      const c = columns[col]
      return c?.status && rows[rowIdx] ? c.status(rows[rowIdx]) : null
    }

    autoTable(doc, {
      startY: this.y,
      margin: { left: this.margin, right: this.margin, top: 18, bottom: 18 },
      head: [columns.map((c) => c.header)],
      body,
      foot: opts.foot ? [opts.foot.map(String)] : undefined,
      showFoot: 'lastPage',
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: 8, cellPadding: { top: 2.6, bottom: 2.6, left: 2.5, right: 2.5 }, textColor: rgb(BRAND.ink), lineColor: rgb(BRAND.border), valign: 'middle' },
      headStyles: { fillColor: rgb(BRAND.primary), textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      footStyles: { fillColor: rgb(BRAND.primaryLight), textColor: rgb(BRAND.primaryDark), fontStyle: 'bold' },
      alternateRowStyles: { fillColor: rgb(BRAND.zebra) },
      columnStyles: Object.fromEntries(
        columns.map((c, i) => [i, { halign: c.align ?? (c.status ? 'center' : 'left'), cellWidth: c.width ?? (c.noWrap ? 'wrap' : 'auto'), fontStyle: c.bold ? 'bold' : 'normal' }])
      ),
      didParseCell: (data: CellHookData) => {
        const c = columns[data.column.index]
        if (data.section === 'head' || data.section === 'foot') data.cell.styles.halign = c?.align ?? (c?.status ? 'center' : 'left')
      },
      willDrawCell: (data: CellHookData) => {
        // le badge remplace le texte brut
        if (data.section === 'body' && statusFor(data.column.index, data.row.index)) data.cell.text = []
      },
      didDrawCell: (data: CellHookData) => {
        if (data.section !== 'body') return
        const def = statusFor(data.column.index, data.row.index)
        if (!def) return
        const col = STATUS[def.tone]
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(7)
        const w = Math.min(data.cell.width - 2, doc.getTextWidth(def.label) + 7)
        const h = 4.6
        const x = data.cell.x + (data.cell.width - w) / 2
        const y = data.cell.y + (data.cell.height - h) / 2
        doc.setFillColor(...rgb(col.bg))
        doc.roundedRect(x, y, w, h, h / 2, h / 2, 'F')
        doc.setFillColor(...rgb(col.solid))
        doc.circle(x + 2.3, y + h / 2, 0.75, 'F')
        doc.setTextColor(...rgb(col.fg))
        doc.text(def.label, x + 4, y + h / 2 + 0.95)
      }
    })
    this.y = ((doc as any).lastAutoTable?.finalY ?? this.y) + 8
  }

  /** Zones de signature (PV, reçus). */
  signatures(labels: string[], h = 28) {
    const { doc } = this
    const gap = 8
    const w = (this.contentW - gap * (labels.length - 1)) / labels.length
    this.ensureSpace(h + 4)
    labels.forEach((l, i) => {
      const x = this.margin + i * (w + gap)
      doc.setDrawColor(...rgb(BRAND.border))
      doc.setLineDashPattern([1.2, 1.2], 0)
      doc.setLineWidth(0.3)
      doc.roundedRect(x, this.y, w, h, 2, 2, 'S')
      doc.setLineDashPattern([], 0)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      doc.setTextColor(...rgb(BRAND.muted))
      doc.text(l, x + 4, this.y + 5.5)
    })
    this.y += h + 6
  }

  /** Tampon incliné (PAYÉ, ANNULÉ…). */
  stamp(text: string, tone: Tone, x: number, y: number) {
    const { doc } = this
    const c = STATUS[tone]
    doc.setGState(new (doc as any).GState({ opacity: 0.85 }))
    doc.setDrawColor(...rgb(c.solid))
    doc.setTextColor(...rgb(c.solid))
    doc.setLineWidth(0.9)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(20)
    const w = doc.getTextWidth(text) + 10
    // cadre approximatif incliné
    const a = (-14 * Math.PI) / 180
    const pts = [[-w / 2, -6], [w / 2, -6], [w / 2, 6], [-w / 2, 6]].map(([px, py]) => [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a)])
    doc.lines(pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]), pts[0][0], pts[0][1], [1, 1], 'S', true)
    const tw = doc.getTextWidth(text)
    doc.text(text, x - (tw / 2) * Math.cos(a), y - (tw / 2) * Math.sin(a), { angle: 14, baseline: 'middle' })
    doc.setGState(new (doc as any).GState({ opacity: 1 }))
  }

  image(dataUrl: string, x: number, y: number, w: number, h: number) {
    this.doc.addImage(dataUrl, 'PNG', x, y, w, h)
  }

  save(filename: string) {
    this.drawChrome()
    this.doc.save(filename)
  }
}
