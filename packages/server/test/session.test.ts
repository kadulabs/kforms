import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { AppOptions } from '../src/http/app.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, publicUrl, startApp } from './start-app.ts'

const session = '__Host-kaduforms-session'
const signIn = '__Host-kaduforms-sign-in'

const refuse = () => Promise.reject(new Error('connect ECONNREFUSED'))
const stopped = { start: refuse, finish: refuse, end: refuse }

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let log = ''
let app: ReturnType<typeof startApp>

const start = (options: Partial<AppOptions> = {}) =>
  startApp(database, { log: { write: (line) => void (log += line) }, ...options })

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = start()
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users cascade')
  log = ''
})

/** Sign in as a browser does it: go, and come back with a code. */
async function enter(who: string, { to = '/manage', state = 'the-state', from = app } = {}) {
  const begun = await from.inject({ url: '/api/sign-in', query: { to } })
  const pending = begun.cookies.find(({ name }) => name === signIn)!
  return from.inject({
    url: '/api/sign-in/callback',
    query: { code: who, state },
    cookies: { [signIn]: pending.value },
  })
}
const askWith = (token: string, from = app) =>
  from.inject({ url: '/api/session', cookies: { [session]: token } })
const sessionOf = (response: Awaited<ReturnType<typeof enter>>) =>
  response.cookies.find(({ name }) => name === session)

describe('to sign in', () => {
  test('it goes to the identity service, and what it needs to come back is kept for ten minutes', async () => {
    const response = await app.inject('/api/sign-in')
    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe('https://id.example.org/sign-in?state=the-state')
    expect(response.cookies).toMatchObject([
      { name: signIn, httpOnly: true, secure: true, sameSite: 'Lax', path: '/', maxAge: 600 },
    ])
  })

  test('who comes back has a session, and is where it was going', async () => {
    const response = await enter('ines', { to: '/manage?q=1' })
    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(`${publicUrl}/manage?q=1`)
    const cookie = sessionOf(response)!
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax', path: '/', maxAge: 43200 })
    expect((await askWith(cookie.value)).json()).toEqual({
      person: { name: 'Inés Robledo', email: 'ines@example.org', mayCreateForms: true },
      managesForms: true,
    })
  })

  test.each([
    'https://evil.example.com/',
    '//evil.example.com',
    '/\\evil.example.com',
    '/.//evil.example.com',
    'javascript:alert(1)',
  ])('to go back to %s never leaves this server', async (to) => {
    const { location } = (await enter('ines', { to })).headers
    expect(new URL(`${location}`).origin).toBe(publicUrl)
  })

  test('the answer to another sign-in is refused, and the page says that something went wrong', async () => {
    const response = await enter('ines', { state: 'another' })
    expect(response.headers.location).toBe(`${publicUrl}/manage?sign-in=failed`)
    expect(sessionOf(response)).toBeUndefined()
  })

  test.each([undefined, 'not-base64-of-anything'])('without having begun, %s is refused', async (value) => {
    const response = await app.inject({
      url: '/api/sign-in/callback?code=ines&state=the-state',
      ...(value && { cookies: { [signIn]: value } }),
    })
    expect(response.headers.location).toBe(`${publicUrl}/manage?sign-in=failed`)
  })

  test('without the identity service, the page says it', async () => {
    const broken = startApp(database, { identity: stopped })
    const response = await broken.inject('/api/sign-in')
    expect(response.headers.location).toBe(`${publicUrl}/manage?sign-in=failed`)
    // Who was going to answer a form can try again to go there.
    const answering = await broken.inject('/api/sign-in?to=/survey?step=2')
    expect(answering.headers.location).toBe(
      `${publicUrl}/manage?sign-in=failed&to=${encodeURIComponent('/survey?step=2')}`,
    )
    await broken.close()
  })

  test('the name and the address are the ones of the last time, and it is the same person', async () => {
    await enter('ines')
    await database.query(`update users set name = 'Before', email = ''`)
    await enter('ines')
    const { rows } = await database.query('select subject, name, email from users')
    expect(rows).toEqual([{ subject: 'ines', name: 'Inés Robledo', email: 'ines@example.org' }])
  })

  test('to enter again in the same browser leaves only one session', async () => {
    const first = sessionOf(await enter('ines'))!.value
    const begun = await app.inject('/api/sign-in')
    await app.inject({
      url: '/api/sign-in/callback?code=ines&state=the-state',
      cookies: { [signIn]: begun.cookies[0]!.value, [session]: first },
    })
    expect((await askWith(first)).statusCode).toBe(401)
    expect((await database.query('select from sessions')).rowCount).toBe(1)
  })

  test('in a trial, that has no HTTPS, the cookies also work', async () => {
    const trial = startApp(database, { publicUrl: 'http://localhost:8080' })
    const { cookies } = await trial.inject('/api/sign-in')
    expect(cookies[0]).toMatchObject({ name: 'kaduforms-sign-in', httpOnly: true })
    expect(cookies[0]!.secure).toBeUndefined()
    await trial.close()
  })
})

describe('who can create forms', () => {
  test.each([
    ['form-creators', 'ines', true],
    ['form-creators', 'marcos', false],
    [undefined, 'marcos', true],
  ])('with the group %s, %s: %s', async (creatorsGroup, who, expected) => {
    const other = start({ creatorsGroup })
    const { value } = sessionOf(await enter(who, { from: other }))!
    expect((await askWith(value, other)).json().person.mayCreateForms).toBe(expected)
    await other.close()
  })
})

describe('the session', () => {
  test('without it, or with one that does not exist, it is a 401', async () => {
    for (const response of [await app.inject('/api/session'), await askWith('invented')]) {
      expect(response.statusCode).toBe(401)
      expect(response.json()).toEqual({ error: 'not_signed_in' })
    }
  })

  test('without it nothing of what is sent is read', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/manage/forms',
      headers: { 'content-type': 'application/json' },
      payload: '{',
    })
    expect([response.statusCode, response.json()]).toEqual([401, { error: 'not_signed_in' }])
  })

  test('it ends, and the next person that enters deletes it', async () => {
    const { value } = sessionOf(await enter('ines'))!
    await database.query(`update sessions set expires_at = now() - interval '1 second'`)
    expect((await askWith(value)).statusCode).toBe(401)
    await enter('marcos')
    expect((await database.query('select from sessions')).rowCount).toBe(1)
  })

  test('neither the database nor the log have what the browser has', async () => {
    const { value } = sessionOf(await enter('ines'))!
    await askWith(value)
    const { rows } = await database.query('select sessions::text as row from sessions')
    expect(rows[0].row).not.toContain(value)
    expect(rows[0].row).not.toContain(Buffer.from(value).toString('hex'))
    expect(log).toContain('/api/session')
    for (const secret of [value, 'code=', 'the-verifier', ines.email]) expect(log).not.toContain(secret)
  })
})

describe('to sign out', () => {
  test('the session no longer works, and the one of the identity service is closed too', async () => {
    const { value } = sessionOf(await enter('ines'))!
    const response = await app.inject({
      method: 'POST',
      url: '/api/sign-out',
      cookies: { [session]: value },
      headers: { origin: publicUrl },
    })
    expect(response.json()).toEqual({
      next: `https://id.example.org/sign-out?token=token-of-ines&to=${publicUrl}/`,
    })
    expect(sessionOf(response)!.value).toBe('')
    expect((await askWith(value)).statusCode).toBe(401)
  })

  test.each([
    ['/survey', `${publicUrl}/survey`],
    ['https://evil.example.com/survey', `${publicUrl}/manage`],
  ])('from %s, another person enters in %s', async (to, page) => {
    const headers = await headersOf(database, marcos)
    const response = await app.inject({ method: 'POST', url: '/api/sign-out', query: { to }, headers })
    expect(response.json().next).toBe(`https://id.example.org/sign-out?token=token&to=${page}`)
  })

  test.each(['https://evil.example.com', undefined])('from %s it is refused', async (origin) => {
    const { cookie } = await headersOf(database, marcos)
    const response = await app.inject({
      method: 'POST',
      url: '/api/sign-out',
      headers: { cookie, ...(origin && { origin }) },
    })
    expect(response.statusCode).toBe(403)
    expect((await database.query('select from sessions')).rowCount).toBe(1)
  })

  test('without the identity service, at least this session is closed', async () => {
    const broken = startApp(database, { identity: stopped })
    const headers = await headersOf(database, ines)
    const response = await broken.inject({ method: 'POST', url: '/api/sign-out', headers })
    expect(response.json()).toEqual({ next: `${publicUrl}/` })
    expect((await broken.inject({ url: '/api/session', headers })).statusCode).toBe(401)
    await broken.close()
  })
})
