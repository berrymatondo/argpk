import { getDossiers } from '@/lib/data'
import DossiersClient from './dossiers-client'

export const dynamic = 'force-dynamic'

export default async function DossiersPage() {
  return <DossiersClient initialDossiers={await getDossiers()} />
}
