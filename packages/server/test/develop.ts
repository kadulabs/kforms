// The server while it is being written: `pnpm dev` starts it again with each change. Its database is kept.
import { createRealm } from './keycloak.ts'
import { smtp } from './mailbox.ts'

const publicUrl = 'http://127.0.0.1:5173'
const { issuer, secret } = await createRealm('dev', publicUrl)
Object.assign(process.env, {
  ACCESSIBILITY_URL: 'https://www.example.org/accesibilidad',
  ADMINISTRATORS: 'lorena@example.org',
  CONTACT_EMAIL: 'formularios@example.org',
  DATABASE_URL: 'postgres://postgres@127.0.0.1:5480/postgres',
  DEPLOYMENT: 'trial',
  EMAIL_FROM: 'formularios@example.org',
  EMAIL_SERVER: smtp,
  FORM_CREATORS_GROUP: 'form-creators',
  IDENTITY_ISSUER: issuer,
  IDENTITY_SECRET: secret,
  INSTITUTION_NAME: process.env.INSTITUTION_NAME ?? 'Universidad de Ejemplo',
  LEGAL_NOTICE_URL: 'https://www.example.org/aviso-legal',
  PRIVACY_URL: 'https://www.example.org/datos',
  PUBLIC_URL: publicUrl,
})
await import('../src/main.ts')
