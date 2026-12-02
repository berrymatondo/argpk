import { getInfractions } from '@/lib/data'
import InspectionsClient from './inspections-client'

export const dynamic = 'force-dynamic'

export default async function InspectionsPage() {
  return <InspectionsClient initialInfractions={await getInfractions()} />
}
