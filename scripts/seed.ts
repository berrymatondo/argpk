import { config } from 'dotenv'
config({ path: '.env.local' })

async function main() {
  const { db } = await import('../lib/db')
  const t = await import('../lib/db/schema')
  const mock = await import('../lib/mock-data')

  const force = process.argv.includes('--force')
  const existing = await db.select({ id: t.dossiers.id }).from(t.dossiers).limit(1)
  if (existing.length && !force) {
    console.log('La base contient déjà des données. Relancez avec --force pour tout réinitialiser.')
    return
  }

  await db.delete(t.infractions)
  await db.delete(t.paiements)
  await db.delete(t.panneaux)
  await db.delete(t.dossiers)

  const dossierIds = new Map<string, string>()
  for (const { id, ...d } of mock.dossiers) {
    const [row] = await db.insert(t.dossiers).values(d).returning({ id: t.dossiers.id })
    dossierIds.set(id, row.id)
  }

  const panneauIds = new Map<string, string>()
  for (const { id, dossierId, ...p } of mock.panneaux) {
    const [row] = await db
      .insert(t.panneaux)
      .values({ ...p, dossierId: dossierIds.get(dossierId) ?? null })
      .returning({ id: t.panneaux.id })
    panneauIds.set(id, row.id)
  }

  for (const { id, dossierId, ...p } of mock.paiements) {
    await db.insert(t.paiements).values({ ...p, dossierId: dossierIds.get(dossierId)! })
  }

  for (const { id, panneauId, ...i } of mock.infractions) {
    await db
      .insert(t.infractions)
      .values({ ...i, panneauId: panneauId ? panneauIds.get(panneauId) ?? null : null })
  }

  console.log(
    `Seed terminé : ${mock.dossiers.length} dossiers, ${mock.panneaux.length} panneaux, ` +
      `${mock.paiements.length} paiements, ${mock.infractions.length} infractions.`
  )
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
