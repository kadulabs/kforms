import type { FormSettings } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const formOf = (title: string, label: string): Form => ({
  ...newForm(title),
  pages: [
    { id: 'page', title: '', blocks: [{ id: 'block', questions: [{ id: 'what', type: 'text', label }] }] },
  ],
})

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
  await publishForm(database, 'trip', formOf('Salida', 'Destino'), await keepPerson(database, ines))
  await set({ needsAccount: true })
})

const set = async (payload: FormSettings) => {
  const headers = await headersOf(database, ines)
  const response = await app.inject({ method: 'PATCH', url: '/api/manage/forms/trip', payload, headers })
  expect(response.statusCode).toBe(200)
}
const send = async (what: string, account = marcos, { version = 1, isAnonymous = false } = {}) => {
  const response = await app.inject({
    method: 'POST',
    url: '/api/forms/trip/submissions',
    payload: { version, key: randomUUID(), answers: { what }, isAnonymous },
    headers: await headersOf(database, account),
  })
  expect(response.statusCode).toBe(201)
  return response.json() as { number: string; submittedAt: string; isNamed: boolean }
}
const ask = async (url: string, account: typeof marcos | undefined = marcos) => {
  const headers = account && (await headersOf(database, account))
  const response = await app.inject({ url, ...(headers && { headers }) })
  return { status: response.statusCode, body: response.json() }
}
const own = async (account = marcos) => (await ask('/api/submissions', account)).body.submissions

describe('what somebody has sent', () => {
  test('only its own, and the last one first', async () => {
    const [first, last] = [await send('Soria'), await send('Teruel')]
    await send('Un secreto', ines)
    expect(await own()).toEqual([
      {
        number: last.number,
        submittedAt: last.submittedAt,
        title: 'Salida',
        language: 'es',
        changes: 'never',
      },
      {
        number: first.number,
        submittedAt: first.submittedAt,
        title: 'Salida',
        language: 'es',
        changes: 'never',
      },
    ])
  })

  test('each one is read as it was answered, although the form is another one and has been closed', async () => {
    const { number, submittedAt } = await send('Soria')
    await publishForm(database, 'trip', formOf('Viaje', '¿A dónde vas?'))
    await set({ state: 'closed' })
    const { status, body } = await ask(`/api/submissions/${number}`)
    expect(status).toBe(200)
    expect(body).toMatchObject({ number, submittedAt, answers: { what: 'Soria' }, form: { title: 'Salida' } })
    expect((await own())[0].title).toBe('Salida')
  })

  test('the one of another person is as one that does not exist, also for who manages the form', async () => {
    const { number } = await send('Un secreto')
    const missing = await ask('/api/submissions/2222-2222', ines)
    expect(missing.status).toBe(404)
    expect(await ask(`/api/submissions/${number}`, ines)).toEqual(missing)
  })

  test('without having signed in, nothing', async () => {
    const { number } = await send('Un secreto')
    for (const url of ['/api/submissions', `/api/submissions/${number}`])
      expect((await app.inject({ url })).statusCode).toBe(401)
  })

  test('what is anonymous is not there', async () => {
    await set({ isAnonymous: true })
    const { isNamed } = await send('Un secreto', marcos, { isAnonymous: true })
    expect([isNamed, await own()]).toEqual([false, []])
  })
})

describe('who comes back to a form of one from each person', () => {
  test('is told what it sent', async () => {
    await set({ isOnce: true })
    const { number, submittedAt, isNamed } = await send('Soria')
    expect(isNamed).toBe(true)
    expect((await ask('/api/forms/trip')).body).toMatchObject({
      reason: 'already_answered',
      own: { number, submittedAt },
    })
  })

  test('but not if it was anonymous', async () => {
    await set({ isOnce: true, isAnonymous: true })
    await send('Un secreto', marcos, { isAnonymous: true })
    const { body } = await ask('/api/forms/trip')
    expect(body.reason).toBe('already_answered')
    expect(body).not.toHaveProperty('own')
  })
})

const again = async (number: string) => (await ask(`/api/submissions/${number}`)).body.again
const change = (sql: string) => database.query(`update forms set ${sql}`)
describe('to send another one like one that was sent', () => {
  test('is possible while the form is open, and it says where its person has it', async () => {
    const { number } = await send('Soria')
    const personId = await keepPerson(database, marcos)
    expect(await again(number)).toEqual({ slug: 'trip', personId })
    expect((await ask('/api/forms/trip')).body.respondent.id).toBe(personId)
    await set({ needsAccount: false })
    expect(await again(number)).toEqual({ slug: 'trip' })
  })

  test.each([
    ['it is closed', 'closed_at = now()'],
    ['it has not opened yet', "opens_at = now() + interval '1 day'"],
    ['it is over', 'closes_at = now()'],
    ['it has been removed', 'trashed_at = now()'],
    ['each one has a time limit', 'time_limit = 30'],
  ])('not if %s', async (_, sql) => {
    const { number } = await send('Soria')
    expect(await again(number)).toBeDefined()
    await change(sql)
    expect(await again(number)).toBeUndefined()
  })

  test('not if it is a quiz', async () => {
    await database.query(`update form_versions set definition = definition || '{"quiz": true}'`)
    const { number } = await send('Soria')
    expect(await again(number)).toBeUndefined()
  })

  test('not if each person sends only one', async () => {
    await set({ isOnce: true })
    const { number } = await send('Soria')
    expect(await again(number)).toBeUndefined()
    await set({ isOnce: false })
    expect(await again(number)).toBeDefined()
  })

  test('not if its person is no longer among the ones that can answer', async () => {
    const { number } = await send('Soria')
    await change('is_limited = true')
    expect(await again(number)).toBeUndefined()
    await change('is_limited = false')
    expect(await again(number)).toBeDefined()
  })
})

const manages = async (account: typeof marcos) => (await ask('/api/session', account)).body.managesForms
test('the session says whether somebody manages forms', async () => {
  expect([await manages(ines), await manages(marcos)]).toEqual([true, false])
  const url = '/api/manage/forms/trip/members'
  const payload = { email: marcos.email, role: 'viewer' }
  await app.inject({ method: 'POST', url, payload, headers: await headersOf(database, ines) })
  expect(await manages(marcos)).toBe(true)
})
