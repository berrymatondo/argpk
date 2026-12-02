/**
 * À exécuter UNE SEULE FOIS sur une base existante (créée autrefois avec `drizzle-kit push`).
 *
 * Marque la migration 0000_socle comme déjà appliquée, sans rien exécuter d'autre,
 * pour que `npm run db:migrate` n'applique ensuite que les migrations suivantes.
 * Le script vérifie d'abord que les 4 tables du socle existent bien.
 *
 *   npm run db:marquer-socle
 */
import { config } from 'dotenv'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'

config({ path: '.env.local' })

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL est manquant (voir .env.local)')
  const sql = neon(process.env.DATABASE_URL)

  const journal = JSON.parse(readFileSync('drizzle/meta/_journal.json', 'utf8')) as { entries: { tag: string; when: number }[] }
  const socle = journal.entries[0]
  if (!socle || socle.tag !== '0000_socle') throw new Error('La première migration du journal doit être 0000_socle.')

  const tables = await sql`
    select table_name from information_schema.tables
    where table_schema = 'public' and table_name in ('dossiers', 'panneaux', 'paiements', 'infractions')`
  if (tables.length !== 4) {
    throw new Error(
      `Les tables du socle sont incomplètes (${tables.length}/4 trouvées). ` +
        'Sur une base vide, utilisez directement `npm run db:migrate` sans ce script.'
    )
  }

  const hash = createHash('sha256').update(readFileSync(`drizzle/${socle.tag}.sql`).toString()).digest('hex')

  await sql`CREATE SCHEMA IF NOT EXISTS drizzle`
  await sql`CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint)`
  const deja = await sql`select id from drizzle.__drizzle_migrations where hash = ${hash}`
  if (deja.length) {
    console.log('Le socle est déjà marqué comme appliqué. Rien à faire.')
    return
  }
  await sql`insert into drizzle.__drizzle_migrations (hash, created_at) values (${hash}, ${socle.when})`
  console.log('Socle marqué comme appliqué. Lancez maintenant : npm run db:migrate')
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
