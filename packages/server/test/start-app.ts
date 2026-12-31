import type { Account, Identity } from '../src/identity.ts'
import type { Database } from '../src/database.ts'
import type { Email } from '../src/email.ts'
import { type AppOptions, buildApp } from '../src/http/app.ts'
import { openSession } from '../src/sessions.ts'

export const publicUrl = 'https://forms.example.org'

export const ines: Account = {
  subject: 'ines',
  name: 'Inés Robledo',
  email: 'ines@example.org',
  isEmailVerified: true,
  groups: ['form-creators'],
}
export const marcos: Account = {
  subject: 'marcos',
  name: 'Marcos Vidal',
  email: 'marcos@example.org',
  isEmailVerified: true,
  groups: [],
}

/** Who runs the installation. */
export const lorena: Account = {
  subject: 'lorena',
  name: 'Lorena Pastor',
  email: 'Lorena@example.org',
  isEmailVerified: true,
  groups: [],
}

/** An identity service where nobody writes a password: the code that comes back is who it is. */
export const pretendIdentity: Identity = {
  start: async () => ({
    url: 'https://id.example.org/sign-in?state=the-state',
    pending: { state: 'the-state', nonce: 'the-nonce', verifier: 'the-verifier' },
  }),
  finish: async (address, pending) => {
    const { code, state } = Object.fromEntries(address.searchParams)
    const account = [ines, marcos].find(({ subject }) => subject === code)
    if (!account || state !== pending.state) throw new Error('It is not the answer to that sign-in')
    return { account, idToken: `token-of-${code}` }
  },
  end: async (idToken, to) => `https://id.example.org/sign-out?token=${idToken}&to=${to}`,
}

/** Without it, nobody can choose anything that is sent by email. */
export const pretendEmail: Email = { send: async () => undefined }

/** The server of the tests, with what each one changes. */
export const startApp = (database: Database, options: Partial<AppOptions> = {}) =>
  buildApp({
    institution: 'Universidad de Ejemplo',
    publicUrl,
    identity: pretendIdentity,
    web: import.meta.dirname,
    database,
    log: { write: () => undefined },
    ...options,
  })

/** The headers of the browser of who has signed in. */
export async function headersOf(database: Database, account: Account, mayCreateForms = false) {
  const token = await openSession(database, account, 'token', mayCreateForms)
  return { cookie: `__Host-kaduforms-session=${token}`, origin: publicUrl }
}
