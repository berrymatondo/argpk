import type { ReactNode } from 'react'
import { AlertTriangle, BadgeAlert, Clock, CreditCard, FileText, Info, MapPin, ShieldAlert, Wallet } from 'lucide-react'
import { StatCard } from '@/components/stat-card'
import { RecentDossiers } from '@/components/recent-dossiers'
import { ImportantDossiers } from '@/components/important-dossiers'
import { RevenueChart } from '@/components/revenue-chart'
import { DashboardHero } from '@/components/dashboard-hero'
import { WatchList, type WatchItem } from '@/components/watch-list'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { getDossiers, getInfractions, getPaiements, getPanneaux } from '@/lib/data'
import { getProfile } from '@/lib/profile-server'
import { PROFILES, pageTitle, type ProfileId } from '@/lib/profiles'
import { todayKinshasa } from '@/lib/datetime'

export const dynamic = 'force-dynamic'

type KpiKey = 'dossiers' | 'attente' | 'panneaux' | 'controle' | 'revenus' | 'paiementsAttente' | 'infractions' | 'amendes'
type SectionKey = 'recentDossiers' | 'importantDossiers' | 'revenue' | 'infractions' | 'controle' | 'paiementsAttente' | 'dossiersAttente'

/** Composition du tableau de bord pour chaque profil. */
const LAYOUTS: Record<ProfileId, { kpis: KpiKey[]; sections: SectionKey[] }> = {
  admin: { kpis: ['dossiers', 'panneaux', 'revenus', 'infractions'], sections: ['recentDossiers', 'importantDossiers', 'revenue'] },
  direction: { kpis: ['revenus', 'dossiers', 'panneaux', 'infractions'], sections: ['revenue', 'importantDossiers', 'dossiersAttente'] },
  instructeur: { kpis: ['attente', 'dossiers', 'panneaux', 'controle'], sections: ['dossiersAttente', 'recentDossiers', 'controle'] },
  inspecteur: { kpis: ['infractions', 'controle', 'panneaux', 'amendes'], sections: ['infractions', 'controle', 'recentDossiers'] },
  financier: { kpis: ['revenus', 'paiementsAttente', 'amendes', 'dossiers'], sections: ['paiementsAttente', 'revenue', 'importantDossiers'] },
  lecteur: { kpis: ['dossiers', 'panneaux', 'revenus', 'infractions'], sections: ['recentDossiers', 'revenue', 'controle'] }
}

const fmtCompact = (n: number) =>
  new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n) + ' FC'
const fmtMoney = (n: number) => new Intl.NumberFormat('fr-FR').format(n) + ' FC'

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ indisponible?: string }> }) {
  const [profile, { indisponible }, dossiers, panneaux, paiements, infractions] = await Promise.all([
    getProfile(),
    searchParams,
    getDossiers(),
    getPanneaux(),
    getPaiements(),
    getInfractions()
  ])
  const layout = LAYOUTS[profile ?? 'lecteur']

  const today = todayKinshasa()
  const in90 = todayKinshasa(new Date(Date.now() + 90 * 86400000))

  const dossiersAttente = dossiers.filter((d) => d.status === 'en_attente' || d.status === 'en_cours')
  const panneauxActifs = panneaux.filter((p) => p.status === 'actif').length
  const aControler = panneaux.filter(
    (p) => p.status === 'illegal' || p.status === 'expire' || (p.status === 'actif' && p.dateExpiration >= today && p.dateExpiration <= in90)
  )
  const payes = paiements.filter((p) => p.status === 'paye')
  const totalRevenus = payes.reduce((acc, p) => acc + p.montant, 0)
  const paiementsAttente = paiements.filter((p) => p.status === 'en_attente')
  const infractionsATraiter = infractions.filter((i) => i.status === 'constate' || i.status === 'notifie')
  const amendesEmises = infractions.reduce((a, i) => a + i.amende, 0)
  const amendesPayees = infractions.filter((i) => i.status === 'paye').reduce((a, i) => a + i.amende, 0)

  const kpis: Record<KpiKey, ReactNode> = {
    dossiers: <StatCard key="dossiers" title="Dossiers" value={dossiers.length} description={`${dossiersAttente.length} en cours de traitement`} icon={FileText} href="/dossiers" />,
    attente: <StatCard key="attente" title="À instruire" value={dossiersAttente.length} description="En attente ou en cours" icon={Clock} href="/dossiers" />,
    panneaux: <StatCard key="panneaux" title="Panneaux" value={panneaux.length} description={`${panneauxActifs} actifs`} icon={MapPin} href="/cadastre" />,
    controle: <StatCard key="controle" title="À contrôler" value={aControler.length} description="Illégaux, expirés ou à échéance" icon={ShieldAlert} href="/cadastre" />,
    revenus: <StatCard key="revenus" title="Recettes" value={fmtCompact(totalRevenus)} description={`${payes.length} paiement(s) encaissé(s)`} icon={CreditCard} href="/paiements" />,
    paiementsAttente: (
      <StatCard key="pa" title="Paiements en attente" value={paiementsAttente.length} description={fmtCompact(paiementsAttente.reduce((a, p) => a + p.montant, 0))} icon={Wallet} href="/paiements" />
    ),
    infractions: <StatCard key="infractions" title="Infractions" value={infractionsATraiter.length} description="À traiter" icon={AlertTriangle} href="/inspections" />,
    amendes: (
      <StatCard
        key="amendes"
        title="Recouvrement des amendes"
        value={amendesEmises ? `${Math.round((amendesPayees / amendesEmises) * 100)} %` : '—'}
        description={`${fmtCompact(amendesPayees)} sur ${fmtCompact(amendesEmises)}`}
        icon={BadgeAlert}
        href="/inspections"
      />
    )
  }

  const sections: Record<SectionKey, ReactNode> = {
    recentDossiers: <RecentDossiers key="rd" dossiers={dossiers.slice(0, 5)} />,
    importantDossiers: <ImportantDossiers key="id" dossiers={dossiers} paiements={paiements} />,
    revenue: <RevenueChart key="rev" paiements={paiements} />,
    dossiersAttente: (
      <WatchList
        key="da"
        title="Dossiers à instruire"
        description="Demandes en attente ou en cours"
        icon={Clock}
        href="/dossiers"
        emptyText="Aucun dossier en attente."
        items={dossiersAttente.map<WatchItem>((d) => ({
          id: d.id,
          primary: `${d.numero} · ${d.entreprise}`,
          secondary: `${d.commune} · déposé le ${new Date(d.dateCreation).toLocaleDateString('fr-FR')}`,
          badge: d.status === 'en_attente' ? { label: 'En attente', tone: 'warning' } : { label: 'En cours', tone: 'info' }
        }))}
      />
    ),
    infractions: (
      <WatchList
        key="inf"
        title="Infractions à traiter"
        description="Constatées ou notifiées"
        icon={AlertTriangle}
        href="/inspections"
        emptyText="Aucune infraction en attente."
        items={infractionsATraiter.map<WatchItem>((i) => ({
          id: i.id,
          primary: i.localisation,
          secondary: `${i.commune} · ${fmtMoney(i.amende)}`,
          badge: i.status === 'constate' ? { label: 'Constatée', tone: 'warning' } : { label: 'Notifiée', tone: 'info' }
        }))}
      />
    ),
    controle: (
      <WatchList
        key="ctl"
        title="Supports à contrôler"
        description="Illégaux, expirés ou à échéance sous 90 jours"
        icon={ShieldAlert}
        href="/cadastre"
        emptyText="Aucun support à contrôler."
        items={aControler.map<WatchItem>((p) => ({
          id: p.id,
          primary: p.qrCode || p.localisation,
          secondary: `${p.commune} · ${p.proprietaire}`,
          badge:
            p.status === 'illegal'
              ? { label: 'Illégal', tone: 'critical' }
              : p.status === 'expire'
                ? { label: 'Expiré', tone: 'warning' }
                : { label: `Échéance ${new Date(p.dateExpiration).toLocaleDateString('fr-FR')}`, tone: 'info' }
        }))}
      />
    ),
    paiementsAttente: (
      <WatchList
        key="pat"
        title="Paiements à confirmer"
        description="Transactions en attente de validation"
        icon={Wallet}
        href="/paiements"
        emptyText="Aucun paiement en attente."
        items={paiementsAttente.map<WatchItem>((p) => ({
          id: p.id,
          primary: `${p.reference} · ${p.numero}`,
          secondary: `${fmtMoney(p.montant)} · ${new Date(p.date).toLocaleDateString('fr-FR')}`,
          badge: { label: 'En attente', tone: 'warning' }
        }))}
      />
    )
  }

  const refused = indisponible ? pageTitle(indisponible)?.title ?? indisponible : null

  return (
    <div className="space-y-4 sm:space-y-6">
      {refused && profile && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>Module non disponible pour ce profil</AlertTitle>
          <AlertDescription>
            « {refused} » n’est pas proposé au profil {PROFILES[profile].label}. Changez de profil depuis la barre latérale pour y accéder.
          </AlertDescription>
        </Alert>
      )}

      <DashboardHero />

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">{layout.kpis.map((k) => kpis[k])}</div>

      <div className="grid gap-4 lg:grid-cols-3">{layout.sections.map((s) => sections[s])}</div>
    </div>
  )
}
