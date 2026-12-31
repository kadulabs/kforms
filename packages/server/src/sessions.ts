import { createHash, randomBytes } from 'node:crypto'
import type { Database } from './database.ts'
import type { Account } from './identity.ts'
import { keepPerson } from './people.ts'

/** Who has signed in, and what it can do in general. What it can do with each form is in `form_members`. */
export interface Person {
  id: string
  name: string
  email: string
  /** Somebody has checked that the address is its own. */
  isEmailVerified: boolean
  mayCreateForms: boolean
}

/** In seconds. It is not made longer by using it. */
export const sessionLength = 12 * 60 * 60

const hashOf = (token: string) => createHash('sha256').update(token).digest()

/** A new session for who has signed in. It returns what its browser has to keep. */
export async function openSession(
  database: Database,
  account: Account,
  idToken: string,
  mayCreateForms: boolean,
): Promise<string> {
  const personId = await keepPerson(database, account)
  await database.query('delete from sessions where expires_at < now()')
  const token = randomBytes(32).toString('base64url')
  await database.query(
    `insert into sessions (token_hash, user_id, may_create_forms, id_token, expires_at)
    values ($1, $2, $3, $4, now() + make_interval(secs => $5))`,
    [hashOf(token), personId, mayCreateForms, idToken, sessionLength],
  )
  return token
}

/** Nothing if there is no such session, or it has already ended. */
export async function findSession(database: Database, token: string): Promise<Person | undefined> {
  const { rows } = await database.query<Person>(
    `select users.id, name, email, is_email_verified as "isEmailVerified", may_create_forms as "mayCreateForms"
    from sessions join users on users.id = user_id
    where token_hash = $1 and expires_at > now()`,
    [hashOf(token)],
  )
  return rows[0]
}

/** What the identity service needs to close its session too, if there was one here. */
export async function closeSession(database: Database, token: string): Promise<string | undefined> {
  const { rows } = await database.query<{ idToken: string }>(
    'delete from sessions where token_hash = $1 returning id_token as "idToken"',
    [hashOf(token)],
  )
  return rows[0]?.idToken
}
