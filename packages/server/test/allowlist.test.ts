import type { Allowlist, NewAllowed } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Account } from '../src/identity.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const form: Form = {
  ...newForm('Horas de laboratorio'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'hours', type: 'number', label: 'Horas' }] }],
    },
  ],
}
const lucia: Account = {
  subject: 'lucia',
  name: 'Lucía Marín',
  email: 'Lucia@example.org',
  isEmailVerified: true,
  groups: ['Química', 'Personal'],
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database)
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'labs', form, await keepPerson(database, ines))
  await ask('PATCH', '', { needsAccount: true, isLimited: true })
})

const ask = async (
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  payload?: object,
  who = ines,
) => {
  const url = `/api/manage/forms/labs${path}`
  const headers = await headersOf(database, who)
  const response = await app.inject({ method, url, headers, ...(payload && { payload }) })
  return { status: response.statusCode, body: response.json() }
}
const list = async (): Promise<Allowlist> => (await ask('GET', '/allowlist')).body
const allow = (added: NewAllowed) => ask('POST', '/allowlist', added)
const remove = async (name: string) => {
  const { id } = (await list()).allowed.find((allowed) => name === (allowed.email ?? allowed.name))!
  return ask('DELETE', `/allowlist/${id}`)
}
const open = async (who?: Account) => {
  const headers = who && (await headersOf(database, who))
  return (await app.inject({ url: '/api/forms/labs', ...(headers && { headers }) })).json()
}
const send = async (who: Account, key: string = randomUUID()) => {
  const response = await app.inject({
    method: 'POST',
    url: '/api/forms/labs/submissions',
    payload: { version: 1, key, answers: { hours: 4 }, isAnonymous: false },
    headers: await headersOf(database, who),
  })
  return { status: response.statusCode, body: response.json() }
}
const notAllowed = { status: 403, body: { error: 'not_allowed' } }

describe('who can answer', () => {
  test('nobody, while the list is empty', async () => {
    expect(await open(lucia)).toMatchObject({ reason: 'not_allowed', account: 'Lucia@example.org' })
    expect(JSON.stringify(await open(lucia))).not.toContain('Horas"')
    expect(await open()).toMatchObject({ reason: 'not_signed_in' })
    expect(await send(lucia)).toEqual(notAllowed)
  })

  test.each<[string, NewAllowed]>([
    ['its address', { emails: ['lucia@EXAMPLE.org'] }],
    ['one of its groups', { group: 'Química' }],
  ])('who is in the list, by %s', async (_, added) => {
    await allow(added)
    expect(await open(lucia)).toMatchObject({ respondent: { name: 'Lucía Marín' } })
    expect((await send(lucia)).status).toBe(201)
    expect(await open(marcos)).toMatchObject({ reason: 'not_allowed' })
    expect(await send(marcos)).toEqual(notAllowed)
  })

  test('an address that nobody has checked does not count', async () => {
    await allow({ emails: ['lucia@example.org'] })
    expect(await send({ ...marcos, email: 'lucia@example.org', isEmailVerified: false })).toEqual(notAllowed)
  })

  test('the groups are the ones of the last time that somebody has entered', async () => {
    await allow({ group: 'Química' })
    await headersOf(database, lucia)
    expect(await send({ ...lucia, groups: ['Personal'] })).toEqual(notAllowed)
  })

  test('without the limit, the list has no effect, and it is still there', async () => {
    await allow({ group: 'Química' })
    await ask('PATCH', '', { isLimited: false })
    expect((await send(marcos)).status).toBe(201)
    await ask('PATCH', '', { needsAccount: false, isLimited: true })
    expect(await open()).toMatchObject({ version: 1 })
    expect((await list()).allowed).toHaveLength(1)
  })

  test('who is removed cannot answer from then on, and what had arrived has its number', async () => {
    await allow({ emails: ['lucia@example.org'] })
    const key = randomUUID()
    const { body } = await send(lucia, key)
    await remove('lucia@example.org')
    expect(await send(lucia, key)).toEqual({ status: 200, body })
    expect(await send(lucia)).toEqual(notAllowed)
  })
})

describe('the list', () => {
  test('first the groups, and whether somebody has entered', async () => {
    await keepPerson(database, lucia)
    await allow({ emails: ['nadie@example.org', 'lucia@example.org'] })
    await allow({ group: ' Química ' })
    const { body } = await allow({ group: 'Biología' })
    expect(body.allowed).toEqual([
      { id: expect.any(String), name: 'Biología', hasEntered: false },
      { id: expect.any(String), name: 'Química', hasEntered: true },
      { id: expect.any(String), name: 'Lucía Marín', email: 'lucia@example.org', hasEntered: true },
      { id: expect.any(String), email: 'nadie@example.org', hasEntered: false },
    ])
    expect(body.groups).toEqual(['form-creators', 'Personal'])
    expect((await ask('GET', '')).body).toMatchObject({ isLimited: true, allowed: 4 })
  })

  test('to add the same twice changes nothing', async () => {
    await allow({ emails: ['lucia@example.org', 'LUCIA@example.org'], group: 'Química' })
    const before = await list()
    await allow({ emails: ['Lucia@example.org'], group: 'Química' })
    expect(await list()).toEqual(before)
    expect(before.allowed).toHaveLength(2)
  })

  test.each<[string, object, number]>([
    ['if one is not an address, none is added', { emails: ['lucia@example.org', 'marcos'] }, 422],
    ['a group without a name', { group: ' ' }, 422],
    ['nothing', {}, 400],
    ['too many', { emails: Array.from({ length: 2001 }, (_, index) => `p${index}@example.org`) }, 400],
  ])('is not changed by %s', async (_, added, status) => {
    expect((await ask('POST', '/allowlist', added)).status).toBe(status)
    expect((await list()).allowed).toEqual([])
  })

  test('two thousand people at once', async () => {
    const emails = Array.from({ length: 2000 }, (_, index) => `p${index}@example.org`)
    expect((await allow({ emails })).body.allowed).toHaveLength(2000)
  })

  test('only who has created the form sees it and changes it', async () => {
    await ask('POST', '/members', { email: marcos.email, role: 'viewer' })
    expect((await ask('GET', '/allowlist', undefined, marcos)).status).toBe(403)
    expect((await ask('POST', '/allowlist', { group: 'Química' }, marcos)).status).toBe(403)
    expect((await ask('DELETE', `/allowlist/${randomUUID()}`, undefined, marcos)).status).toBe(403)
  })
})

/** How many forms are in the home page. */
const listed = async (who?: Account) => {
  const headers = who && (await headersOf(database, who))
  return (await app.inject({ url: '/api/forms', ...(headers && { headers }) })).json().forms.length
}

test('in the home page, only who is in the list sees it', async () => {
  await allow({ group: 'Química' })
  expect([await listed(), await listed(marcos), await listed(lucia)]).toEqual([0, 0, 1])
  await ask('PATCH', '', { needsAccount: false })
  expect(await listed()).toBe(1)
})
