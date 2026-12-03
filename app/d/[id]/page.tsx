import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq, desc } from 'drizzle-orm'
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Building,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  MapPin,
  Ruler,
  ShieldCheck,
  User,
  XCircle
} from 'lucide-react'
import { db } from '@/lib/db'
import * as t from '@/lib/db/schema'
import { getProfile } from '@/lib/profile-server'
import { PROFILES } from '@/lib/profiles'
import { accesDossier, dossierPublicPath, UUID_RE } from '@/lib/dossier-acces'
import { DOSSIER_STATUS, METHODE_LABELS, PAIEMENT_STATUS, PANNEAU_STATUS, STATUS, TYPE_LABELS, type StatusDef } from '@/lib/reports/theme'
import { todayKinshasa } from '@/lib/datetime'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Vérification de dossier – ARGPK 360',
  robots: { index: false, follow: false }
}

const cdf = (n: number) => new Intl.NumberFormat('fr-CD', { style: 'currency', currency: 'CDF', maximumFractionDigits: 0 }).format(n)
const jour = (d: string) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`))

function Pastille({ def }: { def: StatusDef | undefined }) {
  if (!def) return null
  const c = STATUS[def.tone]
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ color: c.fg, backgroundColor: c.bg }}>
      {def.label}
    </span>
  )
}

function Champ({ icon: Icon, label, children }: { icon: typeof User; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="text-sm font-medium">{children}</div>
    </div>
  )
}

function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{titre}</h2>
      {children}
    </section>
  )
}

export default async function DossierPublicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID_RE.test(id)) notFound()

  const [[dossier], profile] = await Promise.all([db.select().from(t.dossiers).where(eq(t.dossiers.id, id)).limit(1), getProfile()])
  if (!dossier) notFound()

  const acces = accesDossier(profile)
  const [panneaux, paiements] = await Promise.all([
    db.select().from(t.panneaux).where(eq(t.panneaux.dossierId, id)),
    acces.finances ? db.select().from(t.paiements).where(eq(t.paiements.dossierId, id)).orderBy(desc(t.paiements.date)) : Promise.resolve([])
  ])

  // Verdict lisible par tous : l'autorisation est-elle valide aujourd'hui ?
  const aujourdhui = todayKinshasa()
  const expiration = panneaux.map((p) => p.dateExpiration).sort().at(-1)
  const expire = dossier.status === 'accepte' && !!expiration && expiration < aujourdhui
  const illegal = panneaux.some((p) => p.status === 'illegal')
  const verdict =
    dossier.status === 'refuse'
      ? { icon: XCircle, tone: STATUS.critical, titre: 'Autorisation refusée', texte: 'Ce dispositif n’est pas autorisé par l’ARGPK.' }
      : illegal
        ? { icon: AlertTriangle, tone: STATUS.critical, titre: 'Dispositif signalé illégal', texte: 'Un support lié à ce dossier a été constaté en infraction.' }
        : expire
          ? { icon: AlertTriangle, tone: STATUS.warning, titre: 'Autorisation expirée', texte: `L’autorisation a expiré le ${jour(expiration!)}.` }
          : dossier.status === 'accepte'
            ? {
                icon: CheckCircle2,
                tone: STATUS.good,
                titre: 'Autorisation valide',
                texte: expiration ? `Dispositif autorisé par l’ARGPK jusqu’au ${jour(expiration)}.` : 'Dispositif autorisé par l’ARGPK.'
              }
            : { icon: Clock, tone: STATUS.info, titre: 'Demande en cours d’instruction', texte: 'La demande d’autorisation n’a pas encore été tranchée.' }
  const VerdictIcon = verdict.icon

  const suite = encodeURIComponent(dossierPublicPath(id))

  return (
    <div className="min-h-svh bg-muted/40">
      <header className="bg-gradient-to-br from-[oklch(0.25_0.07_150)] via-[oklch(0.33_0.1_148)] to-[oklch(0.42_0.13_145)] text-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4">
          <div className="relative h-10 w-12 shrink-0 overflow-hidden rounded-lg bg-white">
            <Image src="/images/logo-argpk.png" alt="Logo ARGPK" fill className="object-contain p-1" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-tight">ARGPK 360</p>
            <p className="text-xs text-white/75">Vérification d’un dossier d’autorisation publicitaire</p>
          </div>
          <ShieldCheck className="h-6 w-6 text-amber-300" />
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 py-6">
        {/* Identité et verdict : visibles par tous */}
        <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <div className="flex items-start gap-3 p-5" style={{ backgroundColor: verdict.tone.bg, color: verdict.tone.fg }}>
            <VerdictIcon className="mt-0.5 h-6 w-6 shrink-0" />
            <div>
              <p className="text-lg font-semibold">{verdict.titre}</p>
              <p className="text-sm opacity-90">{verdict.texte}</p>
            </div>
          </div>
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xl font-bold tracking-tight">{dossier.numero}</p>
              <Pastille def={DOSSIER_STATUS[dossier.status]} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Champ icon={Building} label="Titulaire">{dossier.entreprise}</Champ>
              <Champ icon={FileText} label="Type de dispositif">{TYPE_LABELS[dossier.type] ?? dossier.type}</Champ>
              <Champ icon={MapPin} label="Commune">{dossier.commune}</Champ>
            </div>
          </div>
        </section>

        {acces.details ? (
          <>
            <Section titre="Détails du dossier">
              <div className="grid gap-4 sm:grid-cols-2">
                <Champ icon={User} label="Demandeur">{dossier.demandeur}</Champ>
                <Champ icon={Ruler} label="Dimensions">{dossier.taille}</Champ>
                <Champ icon={MapPin} label="Adresse">
                  {dossier.localisation}
                  <span className="block text-xs font-normal text-muted-foreground">
                    {dossier.latitude.toFixed(5)}, {dossier.longitude.toFixed(5)} ·{' '}
                    <a
                      className="underline underline-offset-2"
                      href={`https://www.openstreetmap.org/?mlat=${dossier.latitude}&mlon=${dossier.longitude}#map=18/${dossier.latitude}/${dossier.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      voir sur la carte
                    </a>
                  </span>
                </Champ>
                <Champ icon={Calendar} label="Dates">
                  Déposé le {jour(dossier.dateCreation)}
                  <span className="block text-xs font-normal text-muted-foreground">Mis à jour le {jour(dossier.dateModification)}</span>
                </Champ>
              </div>
            </Section>

            {panneaux.length > 0 && (
              <Section titre={`Supports installés (${panneaux.length})`}>
                <ul className="divide-y">
                  {panneaux.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                      <div>
                        <p className="text-sm font-medium">{p.qrCode || `${TYPE_LABELS[p.type] ?? p.type} · ${p.taille}`}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.localisation} · valide du {jour(p.dateInstallation)} au {jour(p.dateExpiration)}
                        </p>
                      </div>
                      <Pastille def={PANNEAU_STATUS[p.status]} />
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {acces.finances && (
              <Section titre="Redevance et paiements">
                <Champ icon={Banknote} label="Montant de la redevance">
                  <span className="text-lg font-bold text-primary">{cdf(dossier.montant)}</span>
                </Champ>
                {paiements.length > 0 ? (
                  <ul className="mt-4 divide-y border-t">
                    {paiements.map((p) => (
                      <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                        <div>
                          <p className="font-mono text-sm">{p.reference}</p>
                          <p className="text-xs text-muted-foreground">
                            {jour(p.date)} · {METHODE_LABELS[p.methode] ?? p.methode}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium">{cdf(p.montant)}</span>
                          <Pastille def={PAIEMENT_STATUS[p.status]} />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">Aucun paiement enregistré.</p>
                )}
              </Section>
            )}

            {acces.interne && (
              <Section titre="Suivi interne">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Champ icon={User} label="Agent instructeur">{dossier.agent || '—'}</Champ>
                  <Champ icon={User} label="Responsable">{dossier.responsable || '—'}</Champ>
                </div>
                <div className="mt-4">
                  <p className="mb-2 text-xs text-muted-foreground">Documents joints</p>
                  {dossier.documents.length ? (
                    <div className="flex flex-wrap gap-2">
                      {dossier.documents.map((d, i) => (
                        <span key={i} className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs">
                          <FileText className="h-3 w-3" /> {d}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Aucun document.</p>
                  )}
                </div>
              </Section>
            )}
          </>
        ) : (
          <section className="flex items-start gap-3 rounded-xl border border-dashed bg-card p-5 text-sm">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
            <div>
              <p className="font-medium">Informations détaillées réservées aux agents de l’ARGPK</p>
              <p className="mt-1 text-muted-foreground">
                Le demandeur, l’adresse exacte, la redevance et le suivi du dossier ne sont visibles qu’avec un profil habilité.
              </p>
            </div>
          </section>
        )}

        {/* Profil de consultation */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 text-sm">
          {profile ? (
            <p className="text-muted-foreground">
              Consulté avec le profil <span className="font-medium text-foreground">{PROFILES[profile].label}</span> ·{' '}
              <Link href={`/profil?suite=${suite}`} className="underline underline-offset-2">changer</Link>
            </p>
          ) : (
            <p className="text-muted-foreground">
              Agent de l’ARGPK ?{' '}
              <Link href={`/profil?suite=${suite}`} className="font-medium text-primary underline underline-offset-2">
                Choisir mon profil
              </Link>{' '}
              pour voir le détail.
            </p>
          )}
          {acces.ouvrirDansApp && (
            <Link
              href={`/dossiers?ouvrir=${id}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Ouvrir dans l’application <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </section>

        <p className="text-center text-xs text-muted-foreground">
          Fiche générée par ARGPK 360 · consultée le {jour(aujourdhui)}
        </p>
      </main>
    </div>
  )
}
