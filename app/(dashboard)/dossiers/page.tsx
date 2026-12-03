import { getDossiers } from '@/lib/data'
import DossiersClient from './dossiers-client'

export const dynamic = 'force-dynamic'

export default async function DossiersPage({ searchParams }: { searchParams: Promise<{ ouvrir?: string }> }) {
  const [{ ouvrir }, dossiers] = await Promise.all([searchParams, getDossiers()])
  return <DossiersClient initialDossiers={dossiers} ouvrir={ouvrir} />
}
