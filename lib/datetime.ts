/** Fuseau horaire de référence de la plateforme. */
export const TIME_ZONE = 'Africa/Kinshasa'

/** Date du jour à Kinshasa au format AAAA-MM-JJ (indépendant du fuseau du serveur). */
export function todayKinshasa(d: Date = new Date()) {
  // en-CA produit directement le format AAAA-MM-JJ
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}

export function yearKinshasa(d: Date = new Date()) {
  return Number(todayKinshasa(d).slice(0, 4))
}

/** Date et heure lisibles, heure de Kinshasa. */
export function formatDateTimeKinshasa(d: Date | string) {
  const date = typeof d === 'string' ? new Date(d) : d
  return new Intl.DateTimeFormat('fr-FR', { timeZone: TIME_ZONE, dateStyle: 'medium', timeStyle: 'short' }).format(date)
}
