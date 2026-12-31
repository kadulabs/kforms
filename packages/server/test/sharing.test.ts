import type { MemberList } from '@kforms/api'
import type { Form } from '@kforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { publishForm } from '../src/publishing.ts'
import { keepPerson } from '../src/people.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Salida al jardín botánico',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'name', type: 'text', label: 'Nombre' }] }],
    },
  ],
} as unknown as Form

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let log = ''

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { log: { write: (line) => void (log += line) } })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'trip', form, await keepPerson(database, ines))
  log = ''
})

const members = '/api/manage/forms/trip/members'
const ask = async (method: 'GET' | 'POST' | 'DELETE', url: string, account = ines, payload?: object) =>
  app.inject({ method, url, headers: await headersOf(database, account), ...(payload && { payload }) })
const add = (email: string) => ask('POST', members, ines, { email })
const canSee = async (account: typeof ines) =>
  (await ask('GET', '/api/manage/forms/trip/submissions', account)).statusCode === 200
const roles = ({ members: list }: MemberList) => list.map(({ email, role }) => [email, role])

describe('to share the submissions', () => {
  test('with somebody that has already entered: from that moment', async () => {
    await keepPerson(database, marcos)
    expect(await canSee(marcos)).toBe(false)
    const list = (await add(' Marcos@Example.org ')).json() as MemberList
    expect(list.members).toEqual([
      { id: expect.any(String), name: 'Inés Robledo', email: 'ines@example.org', role: 'owner' },
      { id: expect.any(String), name: 'Marcos Vidal', email: 'marcos@example.org', role: 'viewer' },
    ])
    expect(await canSee(marcos)).toBe(true)
    const { forms } = (await ask('GET', '/api/manage/forms', marcos)).json()
    expect(forms).toMatchObject([{ slug: 'trip', isOwn: false, owner: 'Inés Robledo' }])
  })

  test('with somebody that has not: when it enters', async () => {
    expect(roles((await add('marcos@example.org')).json())).toEqual([
      ['ines@example.org', 'owner'],
      ['marcos@example.org', 'invited'],
    ])
    expect(await canSee({ ...marcos, email: 'Marcos@example.org' })).toBe(true)
    expect(roles((await ask('GET', members)).json())).toEqual([
      ['ines@example.org', 'owner'],
      ['Marcos@example.org', 'viewer'],
    ])
  })

  test('twice, or with who created it, is the same as once', async () => {
    await add('ines@example.org')
    await add('new@example.org')
    const list = (await add('new@example.org')).json()
    expect(roles(list)).toEqual([
      ['ines@example.org', 'owner'],
      ['new@example.org', 'invited'],
    ])
  })

  test('not with somebody that has written the address of another person', async () => {
    const impostor = { ...marcos, subject: 'other', email: 'nuria@example.org', isEmailVerified: false }
    await keepPerson(database, impostor)
    expect(roles((await add('nuria@example.org')).json())).toContainEqual(['nuria@example.org', 'invited'])
    expect(await canSee(impostor)).toBe(false)
    expect(await canSee({ ...impostor, subject: 'nuria', isEmailVerified: true })).toBe(true)
    expect(await canSee(impostor)).toBe(false)
  })

  test('what is not an address is refused, and it is not in the log', async () => {
    const response = await add('nuria at example.org')
    expect([response.statusCode, response.json()]).toEqual([422, { error: 'not_an_email' }])
    expect((await ask('GET', members)).json().members).toHaveLength(1)
    expect(log).not.toContain('nuria')
  })
})

describe('to stop sharing them', () => {
  test('from the next request, and it can be undone', async () => {
    await add('marcos@example.org')
    expect(await canSee(marcos)).toBe(true)
    const [owner, viewer] = (await ask('GET', members)).json().members
    expect(roles((await ask('DELETE', `${members}/${viewer.id}`)).json())).toHaveLength(1)
    expect(await canSee(marcos)).toBe(false)
    await add('marcos@example.org')
    expect(await canSee(marcos)).toBe(true)
    // Who created it stays.
    expect(roles((await ask('DELETE', `${members}/${owner.id}`)).json())).toHaveLength(2)
  })

  test('also with who had not entered', async () => {
    const { members: list } = (await add('marcos@example.org')).json() as MemberList
    await ask('DELETE', `${members}/${list[1]!.id}`)
    expect(await canSee(marcos)).toBe(false)
  })

  test('also with who has entered since the list was read', async () => {
    const { members: list } = (await add('marcos@example.org')).json() as MemberList
    expect(await canSee(marcos)).toBe(true)
    expect(roles((await ask('DELETE', `${members}/${list[1]!.id}`)).json())).toHaveLength(1)
    expect(await canSee(marcos)).toBe(false)
  })

  test('only in its own form', async () => {
    await publishForm(database, 'other', form, await keepPerson(database, marcos))
    const { members: list } = (await add('marcos@example.org')).json() as MemberList
    await ask('DELETE', `/api/manage/forms/other/members/${list[1]!.id}`, marcos)
    expect((await ask('GET', members)).json().members).toHaveLength(2)
  })
})

test('who can only see them does not know who else can', async () => {
  await add('marcos@example.org')
  for (const [method, url] of [
    ['GET', members],
    ['POST', members],
    ['DELETE', `${members}/${crypto.randomUUID()}`],
  ] as const) {
    const response = await ask(
      method,
      url,
      marcos,
      method === 'POST' ? { email: 'x@example.org' } : undefined,
    )
    expect([response.statusCode, response.json()]).toEqual([403, { error: 'not_shared' }])
  }
})
