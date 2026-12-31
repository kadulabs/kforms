import { fileURLToPath } from 'node:url'
import { type Config, readConfig } from './config.ts'
import { migrate, openDatabase } from './database.ts'
import { addExamples } from './examples.ts'
import { readForms } from './form-files.ts'
import { connectEmail, reasonOf } from './email.ts'
import { buildApp } from './http/app.ts'
import { connectIdentity } from './identity.ts'
import { finishOverdue } from './attempts.ts'
import { startSending } from './outbox.ts'
import { repeat } from './repeat.ts'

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
  color: config.color,
  publicUrl: config.publicUrl,
  identity: connectIdentity({ ...config.identity, publicUrl: config.publicUrl }),
  creatorsGroup: config.creatorsGroup,
  sendsEmail: Boolean(config.email),
  web: fromHere('../../web/dist'),
  database,
})

const done = await migrate(database)
if (done.length > 0) app.log.info({ migrations: done }, 'The database has been updated')
if (config.isTrial) await addExamples(database, readForms(fromHere('../../../examples')))

const sendsEmail = Boolean(config.email)
const onError = (error: unknown) => app.log.error(error)
app.addHook(
  'onClose',
  repeat(() => finishOverdue({ database, sendsEmail }, onError), onError),
)

if (config.email) {
  const { institution, publicUrl, timeZone } = config
  const stop = startSending(
    { database, email: connectEmail(config.email, institution), institution, publicUrl, timeZone },
    (error) =>
      app.log.error({ reason: reasonOf(error) }, 'An email could not be sent: it will be tried again'),
  )
  app.addHook('onClose', stop)
}

// The requests that have already arrived are finished before leaving.
app.addHook('onClose', () => database.end())
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void app.close())

await app.listen({ host: config.host, port: config.port })
