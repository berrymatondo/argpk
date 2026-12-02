import { computeStatsParCommune, getDossiers, getInfractions, getPaiements, getPanneaux } from '@/lib/data'
import RapportsClient from './rapports-client'

export const dynamic = 'force-dynamic'

export default async function RapportsPage() {
  const [dossiers, panneaux, paiements, infractions] = await Promise.all([
    getDossiers(),
    getPanneaux(),
    getPaiements(),
    getInfractions()
  ])
  return (
    <RapportsClient
      dossiers={dossiers}
      panneaux={panneaux}
      paiements={paiements}
      infractions={infractions}
      statsParCommune={computeStatsParCommune(dossiers, panneaux, paiements, infractions)}
    />
  )
}
