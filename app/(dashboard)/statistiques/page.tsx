import { computeStatsParCommune, getDossiers, getInfractions, getPaiements, getPanneaux } from '@/lib/data'
import StatistiquesClient from './statistiques-client'

export const dynamic = 'force-dynamic'

export default async function StatistiquesPage() {
  const [dossiers, panneaux, paiements, infractions] = await Promise.all([
    getDossiers(),
    getPanneaux(),
    getPaiements(),
    getInfractions()
  ])
  return (
    <StatistiquesClient
      dossiers={dossiers}
      panneaux={panneaux}
      statsParCommune={computeStatsParCommune(dossiers, panneaux, paiements, infractions)}
    />
  )
}
