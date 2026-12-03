/**
 * Profils d'utilisation ARGPK 360.
 *
 * ⚠️ Mode sans authentification : le profil est choisi librement sur l'écran
 * d'accueil et mémorisé dans un cookie. Il adapte la navigation, le tableau de
 * bord et les actions proposées, mais ne constitue PAS un contrôle d'accès.
 * Il sera remplacé par de vrais comptes lorsque l'authentification sera mise en place.
 *
 * Ce module ne contient que des données (pas d'icônes ni d'accès serveur) pour
 * pouvoir être importé partout : proxy, Server Actions, composants client.
 */

export const PROFILE_COOKIE = 'argpk_profil'

export type ProfileId = 'admin' | 'direction' | 'instructeur' | 'inspecteur' | 'financier' | 'lecteur'

export type Permission =
  | 'dossiers.ecrire' // créer / modifier un dossier
  | 'dossiers.decider' // accepter / refuser un dossier
  | 'panneaux.ecrire' // recenser / modifier un support
  | 'paiements.ecrire' // enregistrer / modifier un paiement
  | 'infractions.ecrire' // constater / suivre une infraction
  | 'supprimer' // suppression définitive d'un enregistrement
  | 'exporter' // exports PDF / Excel
  | 'audit.lire' // consulter le journal d'audit

export type Route =
  | '/'
  | '/dossiers'
  | '/cadastre'
  | '/inspections'
  | '/paiements'
  | '/grille-tarifaire'
  | '/statistiques'
  | '/rapports'
  | '/journal'
  | '/parametres'

export interface ProfileDef {
  id: ProfileId
  label: string
  description: string
  /** Ce que le profil voit en priorité sur le tableau de bord. */
  focus: string
  permissions: Permission[]
  routes: Route[]
}

const ALL_ROUTES: Route[] = ['/', '/dossiers', '/cadastre', '/inspections', '/paiements', '/grille-tarifaire', '/statistiques', '/rapports', '/journal', '/parametres']

export const PROFILES: Record<ProfileId, ProfileDef> = {
  admin: {
    id: 'admin',
    label: 'Administrateur',
    description: 'Accès complet à tous les modules, suppression et journal d’audit.',
    focus: 'Vue d’ensemble et administration',
    permissions: ['dossiers.ecrire', 'dossiers.decider', 'panneaux.ecrire', 'paiements.ecrire', 'infractions.ecrire', 'supprimer', 'exporter', 'audit.lire'],
    routes: ALL_ROUTES
  },
  direction: {
    id: 'direction',
    label: 'Direction',
    description: 'Pilotage stratégique, décisions sur les dossiers, rapports et audit.',
    focus: 'Indicateurs stratégiques et décisions',
    permissions: ['dossiers.decider', 'exporter', 'audit.lire'],
    routes: ALL_ROUTES
  },
  instructeur: {
    id: 'instructeur',
    label: 'Agent instructeur',
    description: 'Enregistrement et instruction des demandes, recensement des supports.',
    focus: 'Dossiers à instruire',
    permissions: ['dossiers.ecrire', 'panneaux.ecrire', 'exporter'],
    routes: ['/', '/dossiers', '/cadastre', '/paiements', '/grille-tarifaire', '/statistiques', '/rapports', '/parametres']
  },
  inspecteur: {
    id: 'inspecteur',
    label: 'Inspecteur terrain',
    description: 'Contrôle des supports, constat et suivi des infractions.',
    focus: 'Contrôles et infractions à traiter',
    permissions: ['infractions.ecrire', 'panneaux.ecrire', 'exporter'],
    routes: ['/', '/cadastre', '/inspections', '/dossiers', '/grille-tarifaire', '/rapports', '/parametres']
  },
  financier: {
    id: 'financier',
    label: 'Agent financier',
    description: 'Suivi des redevances, enregistrement et contrôle des paiements.',
    focus: 'Recettes et paiements en attente',
    permissions: ['paiements.ecrire', 'exporter'],
    routes: ['/', '/paiements', '/dossiers', '/grille-tarifaire', '/statistiques', '/rapports', '/parametres']
  },
  lecteur: {
    id: 'lecteur',
    label: 'Consultation',
    description: 'Lecture seule des dossiers, du cadastre et des statistiques.',
    focus: 'Consultation',
    permissions: [],
    routes: ['/', '/dossiers', '/cadastre', '/grille-tarifaire', '/statistiques', '/parametres']
  }
}

export const PROFILE_IDS = Object.keys(PROFILES) as ProfileId[]

export function isProfileId(v: unknown): v is ProfileId {
  return typeof v === 'string' && v in PROFILES
}

export function can(profile: ProfileId | null | undefined, permission: Permission) {
  return !!profile && PROFILES[profile].permissions.includes(permission)
}

/**
 * Pages publiques, consultables sans profil (ex. fiche ouverte en scannant le QR code d'un dossier).
 * Leur contenu s'adapte lui-même au profil éventuellement choisi.
 */
const PUBLIC_PREFIXES = ['/d/']

export function isPublicPath(pathname: string) {
  return PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))
}

/** Une page est accessible si elle est publique ou si son préfixe figure dans les routes du profil. */
export function canAccess(profile: ProfileId | null | undefined, pathname: string) {
  if (isPublicPath(pathname)) return true
  if (!profile) return false
  const routes = PROFILES[profile].routes
  if (pathname === '/') return routes.includes('/')
  return routes.some((r) => r !== '/' && (pathname === r || pathname.startsWith(r + '/')))
}

/* ------------------------------------------------------------------ */
/* Navigation regroupée (seuls les modules réellement disponibles)    */
/* ------------------------------------------------------------------ */

export interface NavItem {
  title: string
  href: Route
}

export interface NavSection {
  title: string
  items: NavItem[]
}

export const NAV: NavSection[] = [
  { title: 'Pilotage stratégique', items: [{ title: 'Tableau de bord', href: '/' }] },
  {
    title: 'Gestion opérationnelle',
    items: [
      { title: 'Dossiers et autorisations', href: '/dossiers' },
      { title: 'Cadastre', href: '/cadastre' },
      { title: 'Inspections et conformité', href: '/inspections' }
    ]
  },
  {
    title: 'Gestion financière',
    items: [
      { title: 'Paiements et redevances', href: '/paiements' },
      { title: 'Grille tarifaire', href: '/grille-tarifaire' }
    ]
  },
  {
    title: 'Gouvernance',
    items: [
      { title: 'Statistiques', href: '/statistiques' },
      { title: 'Rapports', href: '/rapports' },
      { title: 'Journal d’audit', href: '/journal' },
      { title: 'Paramètres', href: '/parametres' }
    ]
  }
]

export function navFor(profile: ProfileId): NavSection[] {
  return NAV.map((s) => ({ ...s, items: s.items.filter((i) => canAccess(profile, i.href)) })).filter((s) => s.items.length)
}

export function pageTitle(pathname: string) {
  for (const s of NAV) for (const i of s.items) if (i.href === pathname) return { section: s.title, title: i.title }
  for (const s of NAV) for (const i of s.items) if (i.href !== '/' && pathname.startsWith(i.href + '/')) return { section: s.title, title: i.title }
  return null
}
