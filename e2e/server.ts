// The real server, with the examples, an empty database and the people of a trial. Playwright starts it.
import { createDatabase, startServices } from '../packages/server/test/database.ts'
import { startAntivirus } from '../packages/server/test/pretend-antivirus.ts'
import { imap, smtp } from '../packages/server/test/mailbox.ts'
import { createRealm } from '../packages/server/test/keycloak.ts'
import { inbox } from './inbox.ts'

startServices('database', 'keycloak', 'mail', 'inbox')
const publicUrl = `http://127.0.0.1:${process.env.PORT}`
const [{ url }, { issuer, secret }] = await Promise.all([
  createDatabase('kaduforms_e2e'),
  createRealm('e2e', publicUrl),
])
const antivirus = await startAntivirus()
Object.assign(process.env, {
  ACCESSIBILITY_URL: 'https://www.example.org/accesibilidad',
  ADMINISTRATORS: 'lorena@example.org',
  ANTIVIRUS_SERVER: antivirus.address,
  CONTACT_EMAIL: 'formularios@example.org',
  DATABASE_URL: url,
  DEPLOYMENT: 'trial',
  EMAIL_FROM: 'formularios@example.org',
  EMAIL_SERVER: smtp,
  FORM_CREATORS_GROUP: 'form-creators',
  IDENTITY_ISSUER: issuer,
  IDENTITY_SECRET: secret,
  INBOX_ADDRESS: inbox.address,
  INBOX_PASSWORD: inbox.password,
  INBOX_SERVER: imap,
  INSTITUTION_NAME: 'Universidad de Ejemplo',
  LEGAL_NOTICE_URL: 'https://www.example.org/aviso-legal',
  PRIVACY_URL: 'https://www.example.org/datos',
  PUBLIC_URL: publicUrl,
})
await import('../packages/server/src/main.ts')
