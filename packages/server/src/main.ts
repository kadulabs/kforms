import { fileURLToPath } from 'node:url'
import { type Config, readConfig } from './config.ts'
import { migrate, openDatabase } from './database.ts'
import { readForms } from './form-files.ts'
import { publishForm } from './forms.ts'
import { buildApp } from './http/app.ts'

let config: Config
try {
  config = readConfig(process.env)
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n`)
  process.exit(1)
}

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url))

const database = openDatabase(config.databaseUrl, (error) => app.log.error(error))
const app = buildApp({
  institution: config.institution,
  web: fromHere('../../web/dist'),
  database,
})

const done = await migrate(database)
if (done.length > 0) app.log.info({ migrations: done }, 'The database has been updated')
if (config.isTrial)
  for (const [slug, form] of readForms(fromHere('../../../examples'))) await publishForm(database, slug, form)

// The requests that have already arrived are finished before leaving.
app.addHook('onClose', () => database.end())
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void app.close())

await app.listen({ host: config.host, port: config.port })
