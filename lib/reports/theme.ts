/**
 * Charte graphique commune à tous les rapports (PDF, Excel, graphiques).
 * Couleurs dérivées du thème de l'application (vert ARGPK).
 * La palette catégorielle a été validée (séparation daltonisme / vision normale).
 */

export const BRAND = {
  primary: '#0f6b2f',
  primaryDark: '#0a3d1c',
  primaryLight: '#e7f5ec',
  accent: '#d4a017',
  ink: '#1c2421',
  muted: '#64706b',
  border: '#dfe5e2',
  zebra: '#f5f8f6',
  surface: '#ffffff'
} as const

/** Ordre fixe des séries – jamais cyclé, jamais réordonné par rang. */
export const SERIES = ['#15803d', '#2563eb', '#e8702a', '#7c3aed', '#f2a600', '#0891b2'] as const

/** Couleurs de statut réservées (toujours accompagnées d'un libellé). */
export const STATUS = {
  good: { fg: '#166534', bg: '#dcfce7', solid: '#16a34a' },
  warning: { fg: '#92400e', bg: '#fef3c7', solid: '#d97706' },
  info: { fg: '#1e40af', bg: '#dbeafe', solid: '#2563eb' },
  critical: { fg: '#991b1b', bg: '#fee2e2', solid: '#dc2626' },
  neutral: { fg: '#374151', bg: '#f3f4f6', solid: '#6b7280' }
} as const

export type Tone = keyof typeof STATUS

export interface StatusDef {
  label: string
  tone: Tone
}

export const DOSSIER_STATUS: Record<string, StatusDef> = {
  en_attente: { label: 'En attente', tone: 'warning' },
  en_cours: { label: 'En cours', tone: 'info' },
  accepte: { label: 'Accepté', tone: 'good' },
  refuse: { label: 'Refusé', tone: 'critical' }
}

export const PANNEAU_STATUS: Record<string, StatusDef> = {
  actif: { label: 'Actif', tone: 'good' },
  expire: { label: 'Expiré', tone: 'warning' },
  illegal: { label: 'Illégal', tone: 'critical' }
}

export const PAIEMENT_STATUS: Record<string, StatusDef> = {
  paye: { label: 'Payé', tone: 'good' },
  en_attente: { label: 'En attente', tone: 'warning' },
  echoue: { label: 'Échoué', tone: 'critical' }
}

export const INFRACTION_STATUS: Record<string, StatusDef> = {
  constate: { label: 'Constaté', tone: 'warning' },
  notifie: { label: 'Notifié', tone: 'info' },
  paye: { label: 'Amende payée', tone: 'good' },
  demolition: { label: 'Démolition', tone: 'critical' }
}

export const TYPE_LABELS: Record<string, string> = {
  panneau: 'Panneau',
  led: 'Écran LED',
  affiche: 'Affiche',
  enseigne: 'Enseigne'
}

export const METHODE_LABELS: Record<string, string> = {
  mobile_money: 'Mobile Money',
  carte: 'Carte bancaire',
  virement: 'Virement'
}

export const INFRACTION_TYPE_LABELS: Record<string, string> = {
  sans_autorisation: 'Sans autorisation',
  zone_interdite: 'Zone interdite',
  non_conforme: 'Non conforme',
  expiration: 'Autorisation expirée'
}

/* ------------------------------------------------------------------ */
/* Formatage – sans espaces insécables fines (non supportées par jsPDF) */
/* ------------------------------------------------------------------ */

const clean = (s: string) => s.replace(/[  ]/g, ' ')

export const fmtNumber = (n: number) => clean(new Intl.NumberFormat('fr-FR').format(n))

export const fmtMoney = (n: number) => `${fmtNumber(Math.round(n))} FC`

/** Montant abrégé pour les axes et étiquettes de graphiques. */
export const fmtCompact = (n: number) => {
  const abs = Math.abs(n)
  if (abs >= 1e9) return `${(n / 1e9).toFixed(1).replace('.', ',')} Md`
  if (abs >= 1e6) return `${(n / 1e6).toFixed(1).replace('.', ',')} M`
  if (abs >= 1e3) return `${(n / 1e3).toFixed(0)} k`
  return fmtNumber(n)
}

export const fmtPercent = (part: number, total: number) =>
  total ? `${Math.round((part / total) * 100)} %` : '0 %'

export const fmtDate = (iso: string | Date) => {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  if (Number.isNaN(d.getTime())) return String(iso)
  return clean(d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }))
}

export const fmtDateLong = (d: Date = new Date()) =>
  clean(d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }))

export const fmtDateTime = (d: Date = new Date()) =>
  `${fmtDateLong(d)} à ${clean(d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))}`

export const todayStamp = () => new Date().toISOString().split('T')[0]

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

/** ARGB pour ExcelJS. */
export const argb = (hex: string) => `FF${hex.replace('#', '').toUpperCase()}`

/** Compte les occurrences d'une clé dans une liste. */
export function countBy<T>(items: T[], key: (item: T) => string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const it of items) {
    const k = key(it)
    out[k] = (out[k] ?? 0) + 1
  }
  return out
}

export function sumBy<T>(items: T[], value: (item: T) => number): number {
  return items.reduce((acc, it) => acc + value(it), 0)
}
