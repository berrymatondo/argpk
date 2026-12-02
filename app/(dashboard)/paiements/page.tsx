import { getDossiers, getPaiements } from '@/lib/data'
import PaiementsClient from './paiements-client'

export const dynamic = 'force-dynamic'

export default async function PaiementsPage() {
  const [paiements, dossiers] = await Promise.all([getPaiements(), getDossiers()])
  return <PaiementsClient initialPaiements={paiements} dossiers={dossiers} />
}
