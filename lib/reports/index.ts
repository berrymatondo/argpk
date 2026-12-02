/**
 * Générateurs de rapports ARGPK.
 * Chaque rapport est décrit une seule fois (indicateurs, graphiques, tableaux)
 * puis rendu au choix en PDF ou en Excel. À importer dynamiquement côté client :
 *   const { exportDossiers } = await import('@/lib/reports')
 */
import QRCode from 'qrcode'
import type { Dossier, Infraction, Paiement, Panneau, StatCommune } from '@/lib/types'
import { barChart, donutChart, hBarChart, lineChart, type ChartImage, type ChartSize } from './charts'
import { ReportWorkbook, downloadBlob, type XlsColumn } from './excel'
import { ReportPdf, type Kpi, type PdfColumn } from './pdf'
import {
  BRAND, SERIES, STATUS,
  DOSSIER_STATUS, INFRACTION_STATUS, INFRACTION_TYPE_LABELS, METHODE_LABELS, PAIEMENT_STATUS, PANNEAU_STATUS, TYPE_LABELS,
  countBy, fmtCompact, fmtDate, fmtDateLong, fmtMoney, fmtNumber, fmtPercent, sumBy, todayStamp,
  type StatusDef, type Tone
} from './theme'

export type ReportFormat = 'pdf' | 'xlsx'

/* ================================================================== */
/* Spécification commune                                               */
/* ================================================================== */

interface Column<T> {
  header: string
  value: (row: T) => string | number
  type?: 'text' | 'number' | 'money' | 'date'
  status?: (row: T) => StatusDef
  width?: number
  pdfWidth?: number
  total?: boolean
  dataBar?: boolean
  bold?: boolean
}

interface TableSpec<T> {
  sheet: string
  title: string
  subtitle?: string
  columns: Column<T>[]
  rows: T[]
}

interface ChartSpec {
  title: string
  /** Dessine le graphique à la taille de sa carte. */
  draw: (size: ChartSize) => ChartImage
  half?: boolean
}

/** Densité des graphiques dans les PDF : texte de 11 px ≈ 7 pt. */
const PX_PER_MM = 4.3

interface ReportSpec {
  title: string
  subtitle: string
  filename: string
  badge?: string
  orientation?: 'portrait' | 'landscape'
  kpis: (Kpi & { raw?: number; numFmt?: string })[]
  insights?: string[]
  charts: ChartSpec[]
  tables: TableSpec<any>[]
}

function pdfCell<T>(c: Column<T>, r: T) {
  const v = c.value(r)
  if (c.type === 'money') return fmtMoney(Number(v) || 0)
  if (c.type === 'number') return fmtNumber(Number(v) || 0)
  if (c.type === 'date') return v ? fmtDate(String(v)) : '—'
  return v === '' || v == null ? '—' : String(v)
}

async function render(spec: ReportSpec, format: ReportFormat) {
  if (format === 'xlsx') {
    const book = await ReportWorkbook.create(spec.title)
    book.summarySheet({
      subtitle: spec.subtitle,
      kpis: spec.kpis.map((k) => ({ label: k.label, value: k.raw ?? k.value, numFmt: k.numFmt, hint: k.hint, tone: k.tone })),
      charts: spec.charts.map((c) => ({
        title: c.title,
        img: c.draw({ width: spec.charts.length === 1 ? 1200 : 600, maxHeight: 340 })
      })),
      notes: spec.insights
    })
    spec.tables.forEach((t, i) =>
      book.tableSheet({
        name: t.sheet,
        subtitle: t.subtitle,
        tabColor: SERIES[(i + 1) % SERIES.length],
        rows: t.rows,
        columns: t.columns.map<XlsColumn<any>>((c) => ({
          header: c.header,
          width: c.width,
          type: c.type,
          value: c.value,
          status: c.status,
          total: c.total,
          dataBar: c.dataBar
        }))
      })
    )
    await book.save(`${spec.filename}.xlsx`)
    return
  }

  const pdf = await ReportPdf.create({ title: spec.title, subtitle: spec.subtitle, orientation: spec.orientation, badge: spec.badge })
  pdf.section('Indicateurs clés')
  pdf.kpis(spec.kpis)
  if (spec.insights?.length) pdf.callout('Points clés', spec.insights.map((s) => `•  ${s}`).join('\n'))

  if (spec.charts.length) {
    const maxHeight = (pdf.pageW > 250 ? 44 : 70) * PX_PER_MM
    const halfW = (pdf.contentW - 5) / 2
    const draw = (c: ChartSpec, cardW: number) => ({ title: c.title, img: c.draw({ width: Math.round((cardW - 6) * PX_PER_MM), maxHeight }) })
    // regroupe les graphiques en rangées (deux demi-largeurs ou une pleine largeur)
    const rows: { title: string; img: ChartImage }[][] = []
    for (let i = 0; i < spec.charts.length; i++) {
      const c = spec.charts[i]
      const next = spec.charts[i + 1]
      if (c.half && next?.half) {
        rows.push([draw(c, halfW), draw(next, halfW)])
        i++
      } else rows.push([draw(c, pdf.contentW)])
    }
    pdf.section('Analyse graphique', undefined, pdf.chartBlockHeight(rows[0]))
    for (const row of rows) {
      if (row.length === 2) pdf.chartsRow(row)
      else pdf.chart(row[0].img, { title: row[0].title })
    }
  }

  for (const t of spec.tables) {
    pdf.section(t.title, t.subtitle ?? `${t.rows.length} enregistrement(s)`, 30)
    const cols: PdfColumn<any>[] = t.columns.map((c) => ({
      header: c.header,
      value: (r) => pdfCell(c, r),
      status: c.status,
      width: c.pdfWidth,
      bold: c.bold,
      noWrap: c.type === 'money' || c.type === 'date' || !!c.status,
      align: c.type === 'money' || c.type === 'number' ? 'right' : c.type === 'date' ? 'center' : undefined
    }))
    const hasTotal = t.columns.some((c) => c.total)
    const foot = hasTotal
      ? t.columns.map((c, i) => {
          if (i === 0) return 'TOTAL'
          if (!c.total) return ''
          const s = sumBy(t.rows, (r) => Number(c.value(r)) || 0)
          return c.type === 'money' ? fmtMoney(s) : fmtNumber(s)
        })
      : undefined
    pdf.table(cols, t.rows, { foot, emptyText: 'Aucune donnée pour les filtres sélectionnés' })
  }
  pdf.save(`${spec.filename}.pdf`)
}

/* ================================================================== */
/* Utilitaires d'agrégation                                           */
/* ================================================================== */

const MOIS = ['Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc']

/** Série mensuelle sur les `n` derniers mois (à partir de la date la plus récente). */
function monthly<T>(items: T[], date: (it: T) => string, value: (it: T) => number = () => 1, n = 6) {
  const dates = items.map((i) => new Date(date(i))).filter((d) => !Number.isNaN(d.getTime()))
  const end = dates.length ? new Date(Math.max(...dates.map((d) => d.getTime()))) : new Date()
  const keys: string[] = []
  const labels: string[] = []
  for (let k = n - 1; k >= 0; k--) {
    const d = new Date(end.getFullYear(), end.getMonth() - k, 1)
    keys.push(`${d.getFullYear()}-${d.getMonth()}`)
    labels.push(MOIS[d.getMonth()])
  }
  const values = keys.map(() => 0)
  for (const it of items) {
    const d = new Date(date(it))
    const idx = keys.indexOf(`${d.getFullYear()}-${d.getMonth()}`)
    if (idx >= 0) values[idx] += value(it)
  }
  return { labels, values }
}

function topEntries(rec: Record<string, number>, n = 8) {
  return Object.entries(rec)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([label, value]) => ({ label, value }))
}

const toneColor = (t: Tone) => STATUS[t].solid

function statusSlices<T>(items: T[], key: (i: T) => string, defs: Record<string, StatusDef>) {
  const counts = countBy(items, key)
  return Object.entries(defs).map(([k, d]) => ({ label: d.label, value: counts[k] ?? 0, color: toneColor(d.tone) }))
}

function typeSlices<T>(items: T[], key: (i: T) => string, labels: Record<string, string>) {
  const counts = countBy(items, key)
  return Object.entries(labels).map(([k, label], i) => ({ label, value: counts[k] ?? 0, color: SERIES[i] }))
}

const statusOf = (defs: Record<string, StatusDef>, k: string): StatusDef => defs[k] ?? { label: k, tone: 'neutral' }

const share = (top: { label: string; value: number } | undefined, total: number, what: string) =>
  top && total ? `${top.label} arrive en tête avec ${fmtPercent(top.value, total)} ${what}.` : null

/* ================================================================== */
/* Rapports de liste                                                   */
/* ================================================================== */

export async function exportDossiers(dossiers: Dossier[], format: ReportFormat, opts: { filterLabel?: string; title?: string } = {}) {
  const total = dossiers.length
  const acceptes = dossiers.filter((d) => d.status === 'accepte')
  const enCours = dossiers.filter((d) => d.status === 'en_attente' || d.status === 'en_cours').length
  const refuses = dossiers.filter((d) => d.status === 'refuse').length
  const montantAccepte = sumBy(acceptes, (d) => d.montant)
  const parCommune = topEntries(countBy(dossiers, (d) => d.commune))
  const trend = monthly(dossiers, (d) => d.dateCreation)
  const trendOk = monthly(acceptes, (d) => d.dateCreation)

  await render(
    {
      title: opts.title ?? 'Rapport des dossiers',
      subtitle: `Demandes d'autorisation publicitaire  ·  ${opts.filterLabel ?? 'Tous les dossiers'}`,
      filename: `argpk_dossiers_${todayStamp()}`,
      badge: `${total} dossiers`,
      kpis: [
        { label: 'Dossiers', value: fmtNumber(total), raw: total, hint: `${refuses} refusé(s)` },
        { label: 'Acceptés', value: fmtNumber(acceptes.length), raw: acceptes.length, hint: `Taux ${fmtPercent(acceptes.length, total)}`, tone: 'good' },
        { label: 'En traitement', value: fmtNumber(enCours), raw: enCours, hint: 'En attente + en cours', tone: 'warning' },
        { label: 'Montant autorisé', value: fmtMoney(montantAccepte), raw: montantAccepte, numFmt: '#,##0 "FC"', hint: 'Dossiers acceptés', tone: 'info' }
      ],
      insights: [
        `Taux d'acceptation de ${fmtPercent(acceptes.length, total)} sur ${total} dossier(s).`,
        enCours ? `${enCours} dossier(s) restent à instruire.` : 'Aucun dossier en attente de traitement.',
        share(parCommune[0], total, 'des demandes')
      ].filter(Boolean) as string[],
      charts: [
        { title: 'Répartition par statut', half: true, draw: (s) => donutChart({ ...s,  slices: statusSlices(dossiers, (d) => d.status, DOSSIER_STATUS), centerLabel: 'dossiers' }) },
        { title: 'Répartition par type de support', half: true, draw: (s) => donutChart({ ...s,  slices: typeSlices(dossiers, (d) => d.type, TYPE_LABELS), centerLabel: 'dossiers' }) },
        {
          title: 'Évolution mensuelle des demandes',
          draw: (s) => barChart({ ...s,  categories: trend.labels, series: [{ name: 'Déposés', values: trend.values }, { name: 'Acceptés', values: trendOk.values }], format: fmtNumber })
        },
        { title: 'Communes les plus actives', draw: (s) => hBarChart({ ...s,  items: parCommune, format: fmtNumber, color: SERIES[1] }) }
      ],
      tables: [
        {
          sheet: 'Dossiers',
          title: 'Liste détaillée des dossiers',
          rows: dossiers,
          columns: [
            { header: 'N° dossier', value: (d: Dossier) => d.numero, width: 16, bold: true },
            { header: 'Demandeur', value: (d: Dossier) => d.demandeur, width: 22 },
            { header: 'Entreprise', value: (d: Dossier) => d.entreprise, width: 24 },
            { header: 'Type', value: (d: Dossier) => TYPE_LABELS[d.type] ?? d.type, width: 12 },
            { header: 'Commune', value: (d: Dossier) => d.commune, width: 14 },
            { header: 'Montant', value: (d: Dossier) => d.montant, type: 'money', width: 16, total: true, dataBar: true },
            { header: 'Statut', value: (d: Dossier) => d.status, status: (d: Dossier) => statusOf(DOSSIER_STATUS, d.status), width: 15, pdfWidth: 24 },
            { header: 'Date', value: (d: Dossier) => d.dateCreation, type: 'date', width: 13 }
          ]
        }
      ]
    },
    format
  )
}

export async function exportPaiements(paiements: Paiement[], format: ReportFormat, opts: { filterLabel?: string; dossiers?: Dossier[]; title?: string } = {}) {
  const payes = paiements.filter((p) => p.status === 'paye')
  const attente = paiements.filter((p) => p.status === 'en_attente')
  const echoues = paiements.filter((p) => p.status === 'echoue')
  const encaisse = sumBy(payes, (p) => p.montant)
  const parMethode: Record<string, number> = {}
  for (const p of payes) parMethode[p.methode] = (parMethode[p.methode] ?? 0) + p.montant
  const trend = monthly(payes, (p) => p.date, (p) => p.montant)

  const dossierById = new Map((opts.dossiers ?? []).map((d) => [d.id, d]))
  const parCommune: Record<string, number> = {}
  for (const p of payes) {
    const c = dossierById.get(p.dossierId)?.commune
    if (c) parCommune[c] = (parCommune[c] ?? 0) + p.montant
  }
  const communes = topEntries(parCommune)
  const methodeTop = topEntries(parMethode, 1)[0]

  const charts: ChartSpec[] = [
    {
      title: 'Encaissements par mode de paiement',
      half: true,
      draw: (s) => donutChart({ ...s, 
        slices: Object.entries(METHODE_LABELS).map(([k, label], i) => ({ label, value: parMethode[k] ?? 0, color: SERIES[i] })),
        centerValue: fmtCompact(encaisse),
        centerLabel: 'FC encaissés',
        format: fmtCompact
      })
    },
    { title: 'Transactions par statut', half: true, draw: (s) => donutChart({ ...s,  slices: statusSlices(paiements, (p) => p.status, PAIEMENT_STATUS), centerLabel: 'transactions' }) },
    { title: 'Évolution mensuelle des recettes (FC)', draw: (s) => lineChart({ ...s,  categories: trend.labels, series: [{ name: 'Recettes', values: trend.values }] }) }
  ]
  if (communes.length) charts.push({ title: 'Recettes par commune (FC)', draw: (s) => hBarChart({ ...s,  items: communes, color: SERIES[0] }) })

  await render(
    {
      title: opts.title ?? 'Rapport des paiements',
      subtitle: `Redevances et transactions  ·  ${opts.filterLabel ?? 'Toutes les transactions'}`,
      filename: `argpk_paiements_${todayStamp()}`,
      badge: `${paiements.length} transactions`,
      kpis: [
        { label: 'Total encaissé', value: fmtMoney(encaisse), raw: encaisse, numFmt: '#,##0 "FC"', hint: `${payes.length} paiement(s) validé(s)`, tone: 'good' },
        { label: 'En attente', value: fmtMoney(sumBy(attente, (p) => p.montant)), raw: sumBy(attente, (p) => p.montant), numFmt: '#,##0 "FC"', hint: `${attente.length} transaction(s)`, tone: 'warning' },
        { label: 'Échecs', value: fmtNumber(echoues.length), raw: echoues.length, hint: 'À relancer', tone: 'critical' },
        { label: 'Taux de succès', value: fmtPercent(payes.length, paiements.length), raw: paiements.length ? payes.length / paiements.length : 0, numFmt: '0%', hint: `${paiements.length} transaction(s)`, tone: 'info' }
      ],
      insights: [
        `${fmtMoney(encaisse)} encaissés sur ${payes.length} paiement(s) validé(s).`,
        methodeTop ? `${METHODE_LABELS[methodeTop.label] ?? methodeTop.label} est le mode de paiement privilégié (${fmtPercent(methodeTop.value, encaisse)} des montants).` : null,
        echoues.length ? `${echoues.length} transaction(s) échouée(s) nécessitent une relance.` : 'Aucune transaction échouée.'
      ].filter(Boolean) as string[],
      charts,
      tables: [
        {
          sheet: 'Paiements',
          title: 'Journal des transactions',
          rows: paiements,
          columns: [
            { header: 'Référence', value: (p: Paiement) => p.reference, width: 20, bold: true },
            { header: 'Dossier', value: (p: Paiement) => p.numero, width: 16 },
            { header: 'Montant', value: (p: Paiement) => p.montant, type: 'money', width: 16, total: true, dataBar: true },
            { header: 'Mode', value: (p: Paiement) => METHODE_LABELS[p.methode] ?? p.methode, width: 16 },
            { header: 'Date', value: (p: Paiement) => p.date, type: 'date', width: 13 },
            { header: 'Statut', value: (p: Paiement) => p.status, status: (p: Paiement) => statusOf(PAIEMENT_STATUS, p.status), width: 15, pdfWidth: 26 }
          ]
        }
      ]
    },
    format
  )
}

export async function exportCadastre(panneaux: Panneau[], format: ReportFormat, opts: { filterLabel?: string; title?: string } = {}) {
  const now = Date.now()
  const in90 = now + 90 * 86400000
  const actifs = panneaux.filter((p) => p.status === 'actif').length
  const expires = panneaux.filter((p) => p.status === 'expire').length
  const illegaux = panneaux.filter((p) => p.status === 'illegal').length
  const bientot = panneaux.filter((p) => {
    const t = new Date(p.dateExpiration).getTime()
    return p.status === 'actif' && t >= now && t <= in90
  })
  const parCommune = topEntries(countBy(panneaux, (p) => p.commune), 10)

  await render(
    {
      title: opts.title ?? 'Inventaire du cadastre',
      subtitle: `Installations publicitaires recensées  ·  ${opts.filterLabel ?? 'Toutes les communes'}`,
      filename: `argpk_cadastre_${todayStamp()}`,
      badge: `${panneaux.length} supports`,
      kpis: [
        { label: 'Supports recensés', value: fmtNumber(panneaux.length), raw: panneaux.length, hint: `${parCommune.length} commune(s)` },
        { label: 'Actifs', value: fmtNumber(actifs), raw: actifs, hint: `${fmtPercent(actifs, panneaux.length)} du parc · ${bientot.length} échéance(s) sous 90 j`, tone: 'good' },
        { label: 'Expirés', value: fmtNumber(expires), raw: expires, hint: 'Renouvellement requis', tone: 'warning' },
        { label: 'Illégaux', value: fmtNumber(illegaux), raw: illegaux, hint: 'À régulariser ou démonter', tone: 'critical' }
      ],
      insights: [
        `${fmtPercent(actifs, panneaux.length)} du parc est en règle (${actifs} support(s) actif(s)).`,
        illegaux ? `${illegaux} support(s) illégal(aux) identifié(s) – priorité de contrôle.` : 'Aucun support illégal recensé.',
        bientot.length ? `${bientot.length} autorisation(s) arrivent à échéance dans les 90 prochains jours.` : null,
        share(parCommune[0], panneaux.length, 'du parc')
      ].filter(Boolean) as string[],
      charts: [
        { title: 'État du parc', half: true, draw: (s) => donutChart({ ...s,  slices: statusSlices(panneaux, (p) => p.status, PANNEAU_STATUS), centerLabel: 'supports' }) },
        { title: 'Types de supports', half: true, draw: (s) => donutChart({ ...s,  slices: typeSlices(panneaux, (p) => p.type, TYPE_LABELS), centerLabel: 'supports' }) },
        { title: 'Densité par commune', draw: (s) => hBarChart({ ...s,  items: parCommune, format: fmtNumber, color: SERIES[1] }) }
      ],
      tables: [
        {
          sheet: 'Inventaire',
          title: 'Inventaire détaillé',
          rows: panneaux,
          columns: [
            { header: 'Code QR', value: (p: Panneau) => p.qrCode || '—', width: 16, bold: true },
            { header: 'Type', value: (p: Panneau) => TYPE_LABELS[p.type] ?? p.type, width: 12 },
            { header: 'Localisation', value: (p: Panneau) => p.localisation, width: 30 },
            { header: 'Commune', value: (p: Panneau) => p.commune, width: 14 },
            { header: 'Propriétaire', value: (p: Panneau) => p.proprietaire, width: 22 },
            { header: 'Taille', value: (p: Panneau) => p.taille, width: 10 },
            { header: 'Statut', value: (p: Panneau) => p.status, status: (p: Panneau) => statusOf(PANNEAU_STATUS, p.status), width: 13, pdfWidth: 20 },
            { header: 'Installation', value: (p: Panneau) => p.dateInstallation, type: 'date', width: 13 },
            { header: 'Expiration', value: (p: Panneau) => p.dateExpiration, type: 'date', width: 13 }
          ]
        },
        ...(bientot.length
          ? [{
              sheet: 'Échéances 90 j',
              title: 'Autorisations arrivant à échéance (90 jours)',
              rows: bientot,
              columns: [
                { header: 'Code QR', value: (p: Panneau) => p.qrCode || '—', width: 16, bold: true },
                { header: 'Propriétaire', value: (p: Panneau) => p.proprietaire, width: 24 },
                { header: 'Localisation', value: (p: Panneau) => p.localisation, width: 30 },
                { header: 'Commune', value: (p: Panneau) => p.commune, width: 14 },
                { header: 'Expiration', value: (p: Panneau) => p.dateExpiration, type: 'date' as const, width: 13 }
              ]
            }]
          : [])
      ],
      orientation: format === 'pdf' ? 'landscape' : undefined
    },
    format
  )
}

export async function exportInfractions(infractions: Infraction[], format: ReportFormat, opts: { filterLabel?: string; title?: string } = {}) {
  const aTraiter = infractions.filter((i) => i.status === 'constate' || i.status === 'notifie').length
  const totalAmendes = sumBy(infractions, (i) => i.amende)
  const payees = sumBy(infractions.filter((i) => i.status === 'paye'), (i) => i.amende)
  const amendesCommune: Record<string, number> = {}
  for (const i of infractions) amendesCommune[i.commune] = (amendesCommune[i.commune] ?? 0) + i.amende
  const communes = topEntries(amendesCommune)
  const trend = monthly(infractions, (i) => i.dateConstat)
  const parType = topEntries(countBy(infractions, (i) => i.type), 1)[0]

  await render(
    {
      title: opts.title ?? 'Rapport des infractions',
      subtitle: `Contrôles terrain et sanctions  ·  ${opts.filterLabel ?? 'Toutes les infractions'}`,
      filename: `argpk_infractions_${todayStamp()}`,
      badge: `${infractions.length} constats`,
      kpis: [
        { label: 'Infractions', value: fmtNumber(infractions.length), raw: infractions.length, hint: 'Constats enregistrés', tone: 'critical' },
        { label: 'À traiter', value: fmtNumber(aTraiter), raw: aTraiter, hint: 'Constatées ou notifiées', tone: 'warning' },
        { label: 'Amendes émises', value: fmtMoney(totalAmendes), raw: totalAmendes, numFmt: '#,##0 "FC"', hint: 'Montant cumulé', tone: 'info' },
        { label: 'Recouvrement', value: fmtPercent(payees, totalAmendes), raw: totalAmendes ? payees / totalAmendes : 0, numFmt: '0%', hint: `${fmtMoney(payees)} perçus`, tone: 'good' }
      ],
      insights: [
        `${fmtPercent(payees, totalAmendes)} des amendes émises ont été recouvrées.`,
        parType ? `Infraction la plus fréquente : ${INFRACTION_TYPE_LABELS[parType.label] ?? parType.label} (${parType.value} cas).` : null,
        aTraiter ? `${aTraiter} dossier(s) d'infraction en attente de suite.` : 'Toutes les infractions ont reçu une suite.'
      ].filter(Boolean) as string[],
      charts: [
        { title: 'Nature des infractions', half: true, draw: (s) => donutChart({ ...s,  slices: typeSlices(infractions, (i) => i.type, INFRACTION_TYPE_LABELS), centerLabel: 'constats' }) },
        { title: 'Suites données', half: true, draw: (s) => donutChart({ ...s,  slices: statusSlices(infractions, (i) => i.status, INFRACTION_STATUS), centerLabel: 'constats' }) },
        { title: 'Constats par mois', draw: (s) => barChart({ ...s,  categories: trend.labels, series: [{ name: 'Infractions', values: trend.values, color: SERIES[2] }], format: fmtNumber }) },
        { title: 'Amendes par commune (FC)', draw: (s) => hBarChart({ ...s,  items: communes, color: SERIES[2] }) }
      ],
      tables: [
        {
          sheet: 'Infractions',
          title: 'Registre des infractions',
          rows: infractions,
          columns: [
            { header: 'Date', value: (i: Infraction) => i.dateConstat, type: 'date', width: 13 },
            { header: 'Nature', value: (i: Infraction) => INFRACTION_TYPE_LABELS[i.type] ?? i.type, width: 20, bold: true },
            { header: 'Localisation', value: (i: Infraction) => i.localisation, width: 30 },
            { header: 'Commune', value: (i: Infraction) => i.commune, width: 14 },
            { header: 'Agent', value: (i: Infraction) => i.agent, width: 18 },
            { header: 'Amende', value: (i: Infraction) => i.amende, type: 'money', width: 16, total: true, dataBar: true },
            { header: 'Suite', value: (i: Infraction) => i.status, status: (i: Infraction) => statusOf(INFRACTION_STATUS, i.status), width: 16, pdfWidth: 26 }
          ]
        }
      ],
      orientation: format === 'pdf' ? 'landscape' : undefined
    },
    format
  )
}

export async function exportStatistiques(
  data: {
    statsParCommune: StatCommune[]
    dossiers: Dossier[]
    panneaux: Panneau[]
  },
  format: ReportFormat,
  opts: { periodLabel?: string; communeLabel?: string } = {}
) {
  const { statsParCommune: stats, dossiers, panneaux } = data
  const totalPanneaux = sumBy(stats, (s) => s.panneaux)
  const totalRevenus = sumBy(stats, (s) => s.revenus)
  const totalInfractions = sumBy(stats, (s) => s.infractions)
  const acceptes = dossiers.filter((d) => d.status === 'accepte').length
  const top = stats.slice(0, 8)

  const charts: ChartSpec[] = [
    { title: 'Recettes par commune (FC)', draw: (s) => hBarChart({ ...s,  items: top.map((s) => ({ label: s.commune, value: s.revenus })), color: SERIES[0] }) },
    { title: 'Types de supports', half: true, draw: (s) => donutChart({ ...s,  slices: typeSlices(panneaux, (p) => p.type, TYPE_LABELS), centerLabel: 'supports' }) },
    { title: 'Statut des dossiers', half: true, draw: (s) => donutChart({ ...s,  slices: statusSlices(dossiers, (d) => d.status, DOSSIER_STATUS), centerLabel: 'dossiers' }) },
    {
      title: 'Panneaux et infractions par commune',
      draw: (s) => barChart({ ...s, 
        categories: top.map((s) => s.commune),
        series: [{ name: 'Panneaux', values: top.map((s) => s.panneaux), color: SERIES[1] }, { name: 'Infractions', values: top.map((s) => s.infractions), color: SERIES[2] }],
        format: fmtNumber
      })
    }
  ]
  const tDep = monthly(dossiers, (d) => d.dateCreation)
  const tOk = monthly(dossiers.filter((d) => d.status === 'accepte'), (d) => d.dateCreation)
  charts.push({
    title: "Tendance des demandes d'autorisation",
    draw: (s) => lineChart({ ...s, 
      categories: tDep.labels,
      series: [{ name: 'Dossiers déposés', values: tDep.values }, { name: 'Autorisations accordées', values: tOk.values }],
      format: fmtNumber
    })
  })

  await render(
    {
      title: 'Rapport statistique',
      subtitle: `${opts.periodLabel ?? '6 derniers mois'}  ·  ${opts.communeLabel ?? 'Toutes les communes'}`,
      filename: `argpk_statistiques_${todayStamp()}`,
      badge: opts.periodLabel,
      kpis: [
        { label: 'Panneaux', value: fmtNumber(totalPanneaux), raw: totalPanneaux, hint: `${stats.length} commune(s)` },
        { label: 'Recettes', value: fmtMoney(totalRevenus), raw: totalRevenus, numFmt: '#,##0 "FC"', hint: 'Paiements encaissés', tone: 'good' },
        { label: "Taux d'acceptation", value: fmtPercent(acceptes, dossiers.length), raw: dossiers.length ? acceptes / dossiers.length : 0, numFmt: '0%', hint: `${acceptes} / ${dossiers.length} dossiers`, tone: 'info' },
        { label: 'Infractions', value: fmtNumber(totalInfractions), raw: totalInfractions, hint: 'Constats sur la période', tone: 'critical' }
      ],
      insights: [
        stats[0] && totalRevenus ? `${stats[0].commune} génère ${fmtPercent(stats[0].revenus, totalRevenus)} des recettes.` : null,
        `Recette moyenne par panneau : ${fmtMoney(totalPanneaux ? totalRevenus / totalPanneaux : 0)}.`,
        `${fmtNumber(totalInfractions)} infraction(s) pour ${fmtNumber(totalPanneaux)} panneau(x) recensé(s).`
      ].filter(Boolean) as string[],
      charts,
      tables: [
        {
          sheet: 'Par commune',
          title: 'Détail par commune',
          rows: stats,
          columns: [
            { header: 'Commune', value: (s: StatCommune) => s.commune, width: 20, bold: true },
            { header: 'Panneaux', value: (s: StatCommune) => s.panneaux, type: 'number', width: 14, total: true, dataBar: true },
            { header: 'Recettes', value: (s: StatCommune) => s.revenus, type: 'money', width: 20, total: true, dataBar: true },
            { header: 'Infractions', value: (s: StatCommune) => s.infractions, type: 'number', width: 14, total: true, dataBar: true },
            { header: 'Recette / panneau', value: (s: StatCommune) => (s.panneaux ? Math.round(s.revenus / s.panneaux) : 0), type: 'money', width: 20 }
          ]
        }
      ]
    },
    format
  )
}

/** Rapport mensuel des recettes : paiements du mois le plus récent + historique. */
export async function exportRecettesMensuelles(paiements: Paiement[], dossiers: Dossier[], format: ReportFormat) {
  const payes = paiements.filter((p) => p.status === 'paye')
  const latest = payes.length ? new Date(Math.max(...payes.map((p) => new Date(p.date).getTime()))) : new Date()
  const inMonth = (p: Paiement) => {
    const d = new Date(p.date)
    return d.getFullYear() === latest.getFullYear() && d.getMonth() === latest.getMonth()
  }
  const label = `${MOIS[latest.getMonth()]} ${latest.getFullYear()}`
  await exportPaiements(paiements.filter(inMonth), format, {
    dossiers,
    title: `Recettes – ${label}`,
    filterLabel: `Mois de ${latest.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`
  })
}

/* ================================================================== */
/* Documents unitaires                                                 */
/* ================================================================== */

async function qrDataUrl(text: string, dark: string = BRAND.primaryDark) {
  return QRCode.toDataURL(text, { margin: 1, width: 600, errorCorrectionLevel: 'M', color: { dark, light: '#ffffff' } })
}

/** Reçu officiel de paiement (PDF). */
export async function recuPaiement(paiement: Paiement, dossier?: Dossier) {
  const st = statusOf(PAIEMENT_STATUS, paiement.status)
  const pdf = await ReportPdf.create({ title: 'Reçu de paiement', subtitle: 'Redevance publicitaire', reference: paiement.reference, badge: st.label })
  const { doc } = pdf

  // Carte montant
  const y0 = pdf.y
  const h = 34
  doc.setFillColor(...(hex(BRAND.primaryLight)))
  doc.roundedRect(pdf.margin, y0, pdf.contentW, h, 3, 3, 'F')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...hex(BRAND.muted))
  doc.text('MONTANT', pdf.margin + 6, y0 + 9)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(26)
  doc.setTextColor(...hex(BRAND.primaryDark))
  doc.text(fmtMoney(paiement.montant), pdf.margin + 6, y0 + 21)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...hex(BRAND.ink))
  doc.text(`Réglé par ${METHODE_LABELS[paiement.methode] ?? paiement.methode} le ${fmtDateLong(new Date(paiement.date))}`, pdf.margin + 6, y0 + 28.5)
  pdf.stamp(st.label.toUpperCase(), st.tone, pdf.pageW - pdf.margin - 32, y0 + h / 2)
  pdf.y = y0 + h + 8

  pdf.section('Détails de la transaction')
  pdf.keyValues([
    ['Référence', paiement.reference],
    ['Dossier', paiement.numero],
    ['Mode de paiement', METHODE_LABELS[paiement.methode] ?? paiement.methode],
    ['Date', fmtDate(paiement.date)],
    ['Statut', st.label],
    ['Montant', fmtMoney(paiement.montant)]
  ])

  if (dossier) {
    pdf.section('Titulaire de l\'autorisation')
    pdf.keyValues([
      ['Demandeur', dossier.demandeur],
      ['Entreprise', dossier.entreprise],
      ['Type de support', TYPE_LABELS[dossier.type] ?? dossier.type],
      ['Dimensions', dossier.taille],
      ['Localisation', dossier.localisation],
      ['Commune', dossier.commune]
    ])
  }

  // QR de vérification + signature
  pdf.ensureSpace(48)
  const qr = await qrDataUrl(`ARGPK|RECU|${paiement.reference}|${paiement.numero}|${paiement.montant}|${paiement.status}`)
  const qy = pdf.y
  pdf.image(qr, pdf.margin, qy, 36, 36)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(...hex(BRAND.ink))
  doc.text('Vérification du document', pdf.margin + 42, qy + 8)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...hex(BRAND.muted))
  doc.text(doc.splitTextToSize("Scannez ce code pour vérifier l'authenticité du reçu auprès des services de l'ARGPK. Ce reçu tient lieu de justificatif de paiement de la redevance.", 70), pdf.margin + 42, qy + 14)
  const sx = pdf.pageW - pdf.margin - 62
  doc.setDrawColor(...hex(BRAND.border))
  doc.setLineDashPattern([1.2, 1.2], 0)
  doc.roundedRect(sx, qy, 62, 36, 2, 2, 'S')
  doc.setLineDashPattern([], 0)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text('Cachet et signature ARGPK', sx + 4, qy + 6)
  pdf.y = qy + 44

  pdf.save(`recu_${paiement.reference}.pdf`)
}

/** Fiche signalétique d'un panneau (PDF). */
export async function fichePanneau(panneau: Panneau) {
  const st = statusOf(PANNEAU_STATUS, panneau.status)
  const pdf = await ReportPdf.create({ title: 'Fiche panneau publicitaire', subtitle: `${TYPE_LABELS[panneau.type] ?? panneau.type}  ·  ${panneau.commune}`, reference: panneau.qrCode || undefined, badge: st.label })
  const { doc } = pdf

  // Bloc QR + identité
  const y0 = pdf.y
  const qrSize = 40
  doc.setDrawColor(...hex(BRAND.border))
  doc.roundedRect(pdf.margin, y0, qrSize + 8, qrSize + 14, 3, 3, 'S')
  if (panneau.qrCode) {
    pdf.image(await qrDataUrl(`ARGPK|PANNEAU|${panneau.qrCode}|${panneau.latitude},${panneau.longitude}`), pdf.margin + 4, y0 + 4, qrSize, qrSize)
  } else {
    doc.setFontSize(8)
    doc.setTextColor(...hex(BRAND.muted))
    doc.text('QR non attribué', pdf.margin + 4 + qrSize / 2, y0 + qrSize / 2 + 4, { align: 'center' })
  }
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...hex(BRAND.ink))
  doc.text(panneau.qrCode || '—', pdf.margin + 4 + qrSize / 2, y0 + qrSize + 10, { align: 'center' })

  const ix = pdf.margin + qrSize + 16
  doc.setFontSize(16)
  doc.text(doc.splitTextToSize(panneau.localisation, pdf.pageW - ix - pdf.margin), ix, y0 + 8)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(...hex(BRAND.muted))
  doc.text(`Commune de ${panneau.commune}  ·  ${panneau.latitude.toFixed(6)}, ${panneau.longitude.toFixed(6)}`, ix, y0 + 21)
  pdf.statusPill(st, ix, y0 + 29, 9)

  // Jauge de validité
  const start = new Date(panneau.dateInstallation).getTime()
  const end = new Date(panneau.dateExpiration).getTime()
  const pct = end > start ? Math.min(1, Math.max(0, (Date.now() - start) / (end - start))) : 1
  const daysLeft = Math.ceil((end - Date.now()) / 86400000)
  const gx = ix
  const gw = pdf.pageW - pdf.margin - ix
  const gy = y0 + 40
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...hex(BRAND.ink))
  doc.text("Validité de l'autorisation", gx, gy)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...hex(BRAND.muted))
  doc.text(daysLeft >= 0 ? `${daysLeft} jour(s) restant(s)` : `Expirée depuis ${-daysLeft} jour(s)`, gx + gw, gy, { align: 'right' })
  doc.setFillColor(...hex('#edf1ef'))
  doc.roundedRect(gx, gy + 3, gw, 4, 2, 2, 'F')
  const gaugeTone: Tone = daysLeft < 0 ? 'critical' : daysLeft < 90 ? 'warning' : 'good'
  doc.setFillColor(...hex(STATUS[gaugeTone].solid))
  doc.roundedRect(gx, gy + 3, Math.max(4, gw * pct), 4, 2, 2, 'F')
  doc.setFontSize(7)
  doc.text(fmtDate(panneau.dateInstallation), gx, gy + 12)
  doc.text(fmtDate(panneau.dateExpiration), gx + gw, gy + 12, { align: 'right' })
  pdf.y = y0 + qrSize + 22

  pdf.section('Caractéristiques et autorisation')
  pdf.keyValues([
    ['Type de support', TYPE_LABELS[panneau.type] ?? panneau.type],
    ['Dimensions', panneau.taille],
    ['Propriétaire', panneau.proprietaire],
    ['Statut', st.label],
    ["Date d'installation", fmtDate(panneau.dateInstallation)],
    ["Date d'expiration", fmtDate(panneau.dateExpiration)]
  ])
  pdf.section('Localisation')
  pdf.keyValues([
    ['Adresse', panneau.localisation],
    ['Commune', panneau.commune],
    ['Coordonnées GPS', `${panneau.latitude.toFixed(6)}, ${panneau.longitude.toFixed(6)}`],
    ['Plan', `https://maps.google.com/?q=${panneau.latitude},${panneau.longitude}`]
  ])
  if (panneau.status !== 'actif') {
    pdf.callout(
      panneau.status === 'illegal' ? 'Support en situation irrégulière' : 'Autorisation expirée',
      panneau.status === 'illegal'
        ? "Ce support ne dispose d'aucune autorisation valide. Il doit être régularisé ou démonté dans les délais réglementaires."
        : "L'autorisation de ce support est arrivée à échéance. Le propriétaire doit en demander le renouvellement.",
      panneau.status === 'illegal' ? 'critical' : 'warning'
    )
  }
  pdf.signatures(['Agent de contrôle', 'Visa du service cadastre'], 22)
  pdf.save(`fiche_panneau_${panneau.qrCode || panneau.id}.pdf`)
}

/** Procès-verbal de constat d'infraction (PDF). */
export async function pvInfraction(infraction: Infraction, opts: { destinataire?: string; observations?: string } = {}) {
  const st = statusOf(INFRACTION_STATUS, infraction.status)
  const ref = `PV-${infraction.id.slice(0, 8).toUpperCase()}`
  const pdf = await ReportPdf.create({ title: "Procès-verbal d'infraction", subtitle: 'Constat de non-conformité publicitaire', reference: ref, badge: st.label })
  const { doc } = pdf

  pdf.paragraph(
    `L'an ${new Date(infraction.dateConstat).getFullYear()}, le ${fmtDateLong(new Date(infraction.dateConstat))}, l'agent assermenté ${infraction.agent}, ` +
      `agissant pour le compte de l'Autorité de Régulation de la Publicité de Kinshasa, a constaté l'infraction décrite ci-après.`,
    9.5
  )

  pdf.section('Nature de l\'infraction')
  const y0 = pdf.y
  doc.setFillColor(...hex(STATUS.critical.bg))
  doc.roundedRect(pdf.margin, y0, pdf.contentW, 22, 3, 3, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.setTextColor(...hex(STATUS.critical.fg))
  doc.text(INFRACTION_TYPE_LABELS[infraction.type] ?? infraction.type, pdf.margin + 6, y0 + 9.5)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...hex(BRAND.ink))
  doc.text(`${infraction.localisation}, ${infraction.commune}`, pdf.margin + 6, y0 + 16.5)
  doc.setFontSize(7.5)
  doc.setTextColor(...hex(BRAND.muted))
  doc.text('AMENDE', pdf.pageW - pdf.margin - 6, y0 + 8, { align: 'right' })
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.setTextColor(...hex(STATUS.critical.fg))
  doc.text(fmtMoney(infraction.amende), pdf.pageW - pdf.margin - 6, y0 + 16, { align: 'right' })
  pdf.y = y0 + 30

  pdf.keyValues([
    ['Date du constat', fmtDate(infraction.dateConstat)],
    ['Agent verbalisateur', infraction.agent],
    ['Commune', infraction.commune],
    ['Coordonnées GPS', `${infraction.latitude.toFixed(5)}, ${infraction.longitude.toFixed(5)}`],
    ['Suite donnée', st.label],
    ['Destinataire', opts.destinataire || '—']
  ])

  pdf.callout('Description des faits', infraction.description || 'Aucune description fournie.', 'warning')
  if (opts.observations) pdf.callout('Observations', opts.observations)

  pdf.section('Mise en demeure')
  pdf.paragraph(
    `Le contrevenant est mis en demeure de régulariser sa situation et de s'acquitter de l'amende de ${fmtMoney(infraction.amende)} ` +
      `dans un délai de quinze (15) jours à compter de la notification du présent procès-verbal. À défaut, l'ARGPK se réserve le droit ` +
      `de procéder au démontage du support aux frais du contrevenant.`
  )
  pdf.signatures(['Agent verbalisateur', 'Le contrevenant', 'Visa du superviseur'])
  pdf.save(`pv_infraction_${ref}.pdf`)
}

/** Étiquette QR code téléchargeable (PNG) pour un panneau. */
export async function telechargerQrPanneau(panneau: Panneau) {
  const qr = await qrDataUrl(`ARGPK|PANNEAU|${panneau.qrCode}|${panneau.latitude},${panneau.longitude}`)
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = rej
    i.src = qr
  })
  const W = 720
  const H = 940
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = BRAND.primaryDark
  ctx.fillRect(0, 0, W, 130)
  ctx.fillStyle = BRAND.accent
  ctx.fillRect(0, 130, W, 8)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.font = 'bold 46px Helvetica, Arial, sans-serif'
  ctx.fillText('ARGPK', W / 2, 66)
  ctx.font = '22px Helvetica, Arial, sans-serif'
  ctx.fillText('Support publicitaire autorisé', W / 2, 104)
  ctx.drawImage(img, 80, 180, W - 160, W - 160)
  ctx.fillStyle = BRAND.ink
  ctx.font = 'bold 40px Helvetica, Arial, sans-serif'
  ctx.fillText(panneau.qrCode, W / 2, 800)
  ctx.fillStyle = BRAND.muted
  ctx.font = '22px Helvetica, Arial, sans-serif'
  ctx.fillText(`${panneau.commune}  ·  ${TYPE_LABELS[panneau.type] ?? panneau.type}  ·  ${panneau.taille}`, W / 2, 846)
  ctx.fillText(`Valide jusqu'au ${fmtDate(panneau.dateExpiration)}`, W / 2, 884)
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'))
  if (blob) downloadBlob(blob, `qr_${panneau.qrCode}.png`)
}

/** Aperçu du QR code (pour affichage dans l'interface). */
export function qrPreview(panneau: Panneau) {
  return qrDataUrl(`ARGPK|PANNEAU|${panneau.qrCode}|${panneau.latitude},${panneau.longitude}`)
}

function hex(h: string) {
  const v = h.replace('#', '')
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)] as [number, number, number]
}
