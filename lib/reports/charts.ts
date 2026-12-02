/**
 * Rendu de graphiques en PNG haute définition (canvas) – utilisés à la fois
 * dans les PDF et dans les classeurs Excel.
 * Règles : marques fines, extrémités arrondies, 2 px d'écart entre barres,
 * grille discrète, légende dès 2 séries, étiquettes de valeurs sélectives.
 */
import { BRAND, SERIES, fmtCompact, fmtNumber } from './theme'

export interface ChartImage {
  dataUrl: string
  /** Dimensions logiques (px) – le PNG est rendu en ×3. */
  width: number
  height: number
}

export interface Series {
  name: string
  values: number[]
  color?: string
}

/** Taille cible fournie par le moteur (px logiques ≈ 4,3 px/mm dans les PDF). */
export interface ChartSize {
  width?: number
  maxHeight?: number
}

export interface Slice {
  label: string
  value: number
  color?: string
}

const SCALE = 3
const FONT = 'Helvetica, Arial, sans-serif'

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width * SCALE
  canvas.height = height * SCALE
  const ctx = canvas.getContext('2d')!
  ctx.scale(SCALE, SCALE)
  ctx.fillStyle = BRAND.surface
  ctx.fillRect(0, 0, width, height)
  ctx.textBaseline = 'middle'
  return { canvas, ctx }
}

function finish(canvas: HTMLCanvasElement, width: number, height: number): ChartImage {
  return { dataUrl: canvas.toDataURL('image/png'), width, height }
}

/** Rectangle aux coins arrondis uniquement côté donnée (pas côté axe). */
function dataRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  r: number, end: 'top' | 'right'
) {
  if (w <= 0 || h <= 0) return
  r = Math.min(r, end === 'top' ? w / 2 : h / 2, end === 'top' ? h : w)
  ctx.beginPath()
  if (end === 'top') {
    ctx.moveTo(x, y + h)
    ctx.lineTo(x, y + r)
    ctx.arcTo(x, y, x + r, y, r)
    ctx.lineTo(x + w - r, y)
    ctx.arcTo(x + w, y, x + w, y + r, r)
    ctx.lineTo(x + w, y + h)
  } else {
    ctx.moveTo(x, y)
    ctx.lineTo(x + w - r, y)
    ctx.arcTo(x + w, y, x + w, y + r, r)
    ctx.lineTo(x + w, y + h - r)
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
    ctx.lineTo(x, y + h)
  }
  ctx.closePath()
  ctx.fill()
}

/** Maximum d'axe « rond » ; graduations entières si toutes les valeurs le sont. */
function niceMax(values: number[], ticks = 4) {
  const v = Math.max(0, ...values)
  if (v <= 0) return ticks
  const raw = v / ticks
  const exp = Math.pow(10, Math.floor(Math.log10(raw)))
  const f = raw / exp
  let step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * exp
  if (values.every(Number.isInteger)) step = Math.max(1, Math.ceil(step))
  return step * ticks
}

function truncate(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}

function drawLegend(ctx: CanvasRenderingContext2D, items: { name: string; color: string }[], x: number, y: number) {
  ctx.font = `11px ${FONT}`
  ctx.textAlign = 'left'
  let cx = x
  for (const it of items) {
    ctx.fillStyle = it.color
    ctx.beginPath()
    swatch(ctx, cx, y - 5, 10, 2)
    ctx.fill()
    ctx.fillStyle = BRAND.ink
    ctx.fillText(it.name, cx + 15, y)
    cx += 15 + ctx.measureText(it.name).width + 18
  }
}

function swatch(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, r: number) {
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, size, size, r)
  else ctx.rect(x, y, size, size)
}

const colorOf = (s: { color?: string }, i: number) => s.color ?? SERIES[i % SERIES.length]

/* ------------------------------------------------------------------ */
/* Barres verticales (simples ou groupées)                            */
/* ------------------------------------------------------------------ */
export function barChart(opts: ChartSize & {
  categories: string[]
  series: Series[]
  width?: number
  height?: number
  format?: (n: number) => string
  showValues?: boolean
}): ChartImage {
  const { categories, series, width = 760 } = opts
  const height = Math.min(opts.height ?? 320, opts.maxHeight ?? Infinity)
  const format = opts.format ?? fmtCompact
  const { canvas, ctx } = createCanvas(width, height)

  const legendH = series.length > 1 ? 28 : 6
  const pad = { top: legendH + 18, right: 16, bottom: 40, left: 54 }
  const plotW = width - pad.left - pad.right
  const plotH = height - pad.top - pad.bottom
  const max = niceMax(series.flatMap((s) => s.values))
  const ticks = 4

  if (series.length > 1) drawLegend(ctx, series.map((s, i) => ({ name: s.name, color: colorOf(s, i) })), pad.left, 14)

  // Grille discrète + axe Y
  ctx.font = `10px ${FONT}`
  ctx.textAlign = 'right'
  for (let t = 0; t <= ticks; t++) {
    const v = (max / ticks) * t
    const y = pad.top + plotH - (v / max) * plotH
    ctx.strokeStyle = t === 0 ? '#b8c2bd' : '#edf1ef'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(pad.left, y)
    ctx.lineTo(width - pad.right, y)
    ctx.stroke()
    ctx.fillStyle = BRAND.muted
    ctx.fillText(format(v), pad.left - 8, y)
  }

  const groupW = plotW / Math.max(1, categories.length)
  const inner = groupW * 0.7
  const gap = 2
  const barW = Math.max(2, (inner - gap * (series.length - 1)) / series.length)
  const showValues = opts.showValues ?? categories.length * series.length <= 16

  categories.forEach((cat, ci) => {
    const gx = pad.left + ci * groupW + (groupW - inner) / 2
    series.forEach((s, si) => {
      const v = s.values[ci] ?? 0
      const h = (v / max) * plotH
      const x = gx + si * (barW + gap)
      const y = pad.top + plotH - h
      ctx.fillStyle = colorOf(s, si)
      dataRect(ctx, x, y, barW, h, 4, 'top')
      if (showValues && v > 0) {
        ctx.fillStyle = BRAND.ink
        ctx.font = `bold 10px ${FONT}`
        ctx.textAlign = 'center'
        ctx.fillText(format(v), x + barW / 2, y - 8)
      }
    })
    ctx.fillStyle = BRAND.ink
    ctx.font = `11px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText(truncate(ctx, cat, groupW - 4), pad.left + ci * groupW + groupW / 2, height - pad.bottom + 16)
  })

  return finish(canvas, width, height)
}

/* ------------------------------------------------------------------ */
/* Barres horizontales (classements)                                  */
/* ------------------------------------------------------------------ */
export function hBarChart(opts: ChartSize & {
  items: { label: string; value: number }[]
  color?: string
  width?: number
  format?: (n: number) => string
}): ChartImage {
  const { items, width = 760 } = opts
  const format = opts.format ?? fmtCompact
  const rowH = 26
  const height = Math.max(80, items.length * rowH + 24)
  const { canvas, ctx } = createCanvas(width, height)

  ctx.font = `11px ${FONT}`
  const labelW = Math.min(170, Math.max(60, ...items.map((i) => ctx.measureText(i.label).width)) + 12)
  const valueW = 80
  const plotX = labelW
  const plotW = width - labelW - valueW
  const max = Math.max(1, ...items.map((i) => i.value))

  items.forEach((it, i) => {
    const y = 12 + i * rowH
    const barH = rowH - 10
    // piste de fond
    ctx.fillStyle = '#f1f4f2'
    dataRect(ctx, plotX, y, plotW, barH, 4, 'right')
    ctx.fillStyle = opts.color ?? SERIES[0]
    dataRect(ctx, plotX, y, Math.max(3, (it.value / max) * plotW), barH, 4, 'right')

    ctx.fillStyle = BRAND.ink
    ctx.textAlign = 'right'
    ctx.font = `11px ${FONT}`
    ctx.fillText(truncate(ctx, it.label, labelW - 12), labelW - 10, y + barH / 2)
    ctx.textAlign = 'left'
    ctx.font = `bold 11px ${FONT}`
    ctx.fillText(format(it.value), plotX + plotW + 8, y + barH / 2)
  })

  return finish(canvas, width, height)
}

/* ------------------------------------------------------------------ */
/* Anneau (répartition) avec légende détaillée                        */
/* ------------------------------------------------------------------ */
export function donutChart(opts: ChartSize & {
  slices: Slice[]
  centerValue?: string
  centerLabel?: string
  width?: number
  height?: number
  format?: (n: number) => string
}): ChartImage {
  const { slices, width = 420 } = opts
  const format = opts.format ?? fmtNumber
  const total = slices.reduce((a, s) => a + s.value, 0)
  const maxH = opts.maxHeight ?? Infinity

  // Carte étroite : légende sous l'anneau ; sinon légende à droite.
  const stacked = width < 440
  const legendRowH = stacked ? 20 : 24
  let r: number, cx: number, cy: number, height: number
  if (stacked) {
    const legendH = slices.length * legendRowH + 12
    r = Math.max(36, Math.min(64, width / 2 - 20, (maxH - legendH - 28) / 2))
    height = 2 * r + 28 + legendH
    cx = width / 2
    cy = r + 14
  } else {
    height = Math.min(opts.height ?? 220, maxH)
    r = Math.min(height / 2 - 14, 92)
    cx = r + 18
    cy = height / 2
  }
  const { canvas, ctx } = createCanvas(width, height)
  const thickness = r * 0.36

  if (total === 0) {
    ctx.strokeStyle = '#e5e9e7'
    ctx.lineWidth = thickness
    ctx.beginPath()
    ctx.arc(cx, cy, r - thickness / 2, 0, Math.PI * 2)
    ctx.stroke()
  } else {
    let a = -Math.PI / 2
    slices.forEach((s, i) => {
      if (!s.value) return
      const sweep = (s.value / total) * Math.PI * 2
      ctx.fillStyle = colorOf(s, i)
      ctx.beginPath()
      ctx.arc(cx, cy, r, a, a + sweep)
      ctx.arc(cx, cy, r - thickness, a + sweep, a, true)
      ctx.closePath()
      ctx.fill()
      // séparateur de 2 px couleur surface
      ctx.strokeStyle = BRAND.surface
      ctx.lineWidth = 2
      ctx.stroke()
      a += sweep
    })
  }

  ctx.textAlign = 'center'
  ctx.fillStyle = BRAND.ink
  ctx.font = `bold 22px ${FONT}`
  ctx.fillText(opts.centerValue ?? fmtNumber(total), cx, cy - 6)
  ctx.fillStyle = BRAND.muted
  ctx.font = `10px ${FONT}`
  ctx.fillText(opts.centerLabel ?? 'Total', cx, cy + 14)

  // Légende : pastille, libellé, valeur, pourcentage
  const lx = stacked ? Math.max(14, width / 2 - 130) : cx + r + 28
  const right = stacked ? Math.min(width - 14, width / 2 + 130) : Math.min(width - 8, lx + 250)
  const rowH = legendRowH
  const startY = stacked ? cy + r + 26 : cy - ((slices.length - 1) * rowH) / 2
  slices.forEach((s, i) => {
    const y = startY + i * rowH
    ctx.fillStyle = colorOf(s, i)
    ctx.beginPath()
    swatch(ctx, lx, y - 6, 12, 3)
    ctx.fill()
    ctx.textAlign = 'left'
    ctx.fillStyle = BRAND.ink
    ctx.font = `11px ${FONT}`
    ctx.fillText(truncate(ctx, s.label, right - lx - 90), lx + 20, y)
    ctx.textAlign = 'right'
    ctx.font = `bold 11px ${FONT}`
    ctx.fillText(format(s.value), right - 38, y)
    ctx.fillStyle = BRAND.muted
    ctx.font = `10px ${FONT}`
    ctx.fillText(total ? `${Math.round((s.value / total) * 100)}%` : '0%', right, y)
  })

  return finish(canvas, width, height)
}

/* ------------------------------------------------------------------ */
/* Courbes (évolution)                                                */
/* ------------------------------------------------------------------ */
export function lineChart(opts: ChartSize & {
  categories: string[]
  series: Series[]
  width?: number
  height?: number
  format?: (n: number) => string
}): ChartImage {
  const { categories, series, width = 760 } = opts
  const height = Math.min(opts.height ?? 300, opts.maxHeight ?? Infinity)
  const format = opts.format ?? fmtCompact
  const { canvas, ctx } = createCanvas(width, height)

  const legendH = series.length > 1 ? 28 : 6
  const pad = { top: legendH + 18, right: 24, bottom: 36, left: 54 }
  const plotW = width - pad.left - pad.right
  const plotH = height - pad.top - pad.bottom
  const max = niceMax(series.flatMap((s) => s.values))
  const ticks = 4

  if (series.length > 1) drawLegend(ctx, series.map((s, i) => ({ name: s.name, color: colorOf(s, i) })), pad.left, 14)

  ctx.font = `10px ${FONT}`
  ctx.textAlign = 'right'
  for (let t = 0; t <= ticks; t++) {
    const v = (max / ticks) * t
    const y = pad.top + plotH - (v / max) * plotH
    ctx.strokeStyle = t === 0 ? '#b8c2bd' : '#edf1ef'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(pad.left, y)
    ctx.lineTo(width - pad.right, y)
    ctx.stroke()
    ctx.fillStyle = BRAND.muted
    ctx.fillText(format(v), pad.left - 8, y)
  }

  const step = categories.length > 1 ? plotW / (categories.length - 1) : 0
  const px = (i: number) => pad.left + (categories.length > 1 ? i * step : plotW / 2)
  const py = (v: number) => pad.top + plotH - (v / max) * plotH

  ctx.fillStyle = BRAND.ink
  ctx.font = `11px ${FONT}`
  ctx.textAlign = 'center'
  categories.forEach((c, i) => ctx.fillText(c, px(i), height - pad.bottom + 16))

  series.forEach((s, si) => {
    const color = colorOf(s, si)
    // aire légère pour une seule série
    if (series.length === 1 && s.values.length > 1) {
      const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH)
      grad.addColorStop(0, color + '40')
      grad.addColorStop(1, color + '05')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(px(0), py(0))
      s.values.forEach((v, i) => ctx.lineTo(px(i), py(v)))
      ctx.lineTo(px(s.values.length - 1), py(0))
      ctx.closePath()
      ctx.fill()
    }
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.lineJoin = 'round'
    ctx.beginPath()
    s.values.forEach((v, i) => (i ? ctx.lineTo(px(i), py(v)) : ctx.moveTo(px(i), py(v))))
    ctx.stroke()
    s.values.forEach((v, i) => {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(px(i), py(v), 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = BRAND.surface
      ctx.lineWidth = 2
      ctx.stroke()
    })
    // étiquette directe sur le dernier point
    const last = s.values.length - 1
    if (last >= 0) {
      ctx.fillStyle = BRAND.ink
      ctx.font = `bold 10px ${FONT}`
      ctx.textAlign = 'center'
      ctx.fillText(format(s.values[last]), px(last), py(s.values[last]) - 12)
    }
  })

  return finish(canvas, width, height)
}
