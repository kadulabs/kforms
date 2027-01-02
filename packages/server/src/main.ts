import { fileURLToPath } from 'node:url'
import { connectAntivirus } from './antivirus.ts'
import { forgetAsked } from './asked-emails.ts'
import { type Config, readConfig } from './config.ts'
import { migrate, openDatabase } from './database.ts'
import { addExamples } from './examples.ts'
import { readForms } from './form-files.ts'
import { connectEmail, reasonOf } from './email.ts'
import { removeUnsent } from './files.ts'
import { buildApp } from './http/app.ts'
import { removeUnused } from './kept.ts'
import { connectIdentity } from './identity.ts'
import { endHandovers } from './handovers.ts'
import { forgetRemoved } from './invitees.ts'
import { forgetWhoWasInCharge } from './reminders.ts'
import { finishOverdue } from './attempts.ts'
import { startSending } from './outbox.ts'
import { repeat } from './repeat.ts'
import { forgetTellers } from './reports.ts'
import { forgetTold } from './sharing.ts'
import { emptyTrash } from './trash.ts'

let config: Config
try {
  config = readConfig(process.env)
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n`)
  process.exit(1)
}

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url))

const database = openDatabase(config.databaseUrl, (error) => app.log.error(error))
const { files } = config
const email = config.email && connectEmail(config.email, config.institution)
const app = buildApp({
  institution: config.institution,
  color: config.color,
  publicUrl: config.publicUrl,
  identity: connectIdentity({ ...config.identity, publicUrl: config.publicUrl }),
  creatorsGroup: config.creatorsGroup,
  email,
  invitationsPerDay: config.invitationsPerDay,
  administrators: config.administrators,
  contact: config.contact,
  links: config.links,
  timeZone: config.timeZone,
  languages: config.languages,
  web: fromHere('../../web/dist'),
  database,
  keepsSubmissions: config.keepsSubmissions,
  attachments: files && {
    limit: files.limit,
    scan: files.antivirus ? connectAntivirus(files.antivirus) : undefined,
  },
})

const done = await migrate(database)
if (done.length > 0) app.log.info({ migrations: done }, 'The database has been updated')
if (config.isTrial) await addExamples(database, readForms(fromHere('../../../examples')))

const sendsEmail = Boolean(email)
const onError = (error: unknown) => app.log.error(error)
app.addHook(
  'onClose',
  repeat(() => finishOverdue({ database, sendsEmail, timeZone: config.timeZone }, onError), onError),
)
app.addHook(
  'onClose',
  repeat(() => removeUnsent(database), onError),
)
app.addHook(
  'onClose',
  repeat(() => removeUnused(database), onError),
)
app.addHook(
  'onClose',
  repeat(() => forgetRemoved(database), onError),
)
app.addHook(
  'onClose',
  repeat(() => forgetWhoWasInCharge(database), onError),
)
app.addHook(
  'onClose',
  repeat(() => forgetTold(database), onError),
)
app.addHook(
  'onClose',
  repeat(() => forgetAsked(database), onError),
)
app.addHook(
  'onClose',
  repeat(() => forgetTellers(database), onError),
)
app.addHook(
  'onClose',
  repeat(() => endHandovers(database), onError),
)
app.addHook(
  'onClose',
  repeat(() => emptyTrash(database, config.keepsSubmissions), onError),
)

if (email) {
  const { institution, publicUrl, timeZone, color, administrators, contact } = config
  const sender = { database, email, institution, publicUrl, timeZone, color, administrators, contact }
  const stop = startSending(sender, (error) =>
    app.log.error({ reason: reasonOf(error) }, 'An email could not be sent: it will be tried again'),
  )
  app.addHook('onClose', stop)
}

// The requests that have already arrived are finished before leaving.
app.addHook('onClose', () => database.end())
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void app.close())

await app.listen({ host: config.host, port: config.port })
