// The real server, with the examples and an empty database. Playwright starts it.
import { createDatabase, startPostgres } from '../packages/server/test/database.ts'

startPostgres()
const { url } = await createDatabase('kforms_e2e')
Object.assign(process.env, {
  DATABASE_URL: url,
  DEPLOYMENT: 'trial',
  INSTITUTION_NAME: 'Universidad de Ejemplo',
})
await import('../packages/server/src/main.ts')
