import { getDossiers, getPanneaux } from '@/lib/data'
import CadastreClient from './cadastre-client'

export const dynamic = 'force-dynamic'

export default async function CadastrePage() {
  const [panneaux, dossiers] = await Promise.all([getPanneaux(), getDossiers()])
  return <CadastreClient initialPanneaux={panneaux} dossiers={dossiers} />
}
