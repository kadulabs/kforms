import type { FormSettings } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { addForm } from '../src/editing.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, startApp } from './start-app.ts'

const form: Form = {
  ...newForm('Ayudas de viaje'),
  audience: 'Doctorado',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'city', type: 'text', label: 'Ciudad' }] }],
    },
  ],
}
const hour = 60 * 60 * 1000
const at = (hours: number) => new Date(Date.now() + hours * hour).toISOString()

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
  await publishForm(database, 'travel', form, await keepPerson(database, ines))
})

const set = async (payload: FormSettings | object, slug = 'travel') => {
  const response = await app.inject({
    method: 'PATCH',
    url: `/api/manage/forms/${slug}`,
    payload,
    headers: await headersOf(database, ines),
  })
  return { status: response.statusCode, body: response.json() }
}
const open = async () => (await app.inject({ url: '/api/forms/travel' })).json()
const send = async (key: string = randomUUID()) => {
  const payload = { version: 1, key, answers: { city: 'Soria' } }
  return (await app.inject({ method: 'POST', url: '/api/forms/travel/submissions', payload })).statusCode
}
const listed = async () => (await app.inject({ url: '/api/forms' })).json().forms.length

describe('the dates of a form', () => {
  test('before it opens, it says when, and nobody can answer it', async () => {
    const [opensAt, closesAt] = [at(1), at(2)]
    expect((await set({ opensAt, closesAt })).body).toMatchObject({ state: 'scheduled', opensAt, closesAt })
    const refused = await open()
    expect(refused).toMatchObject({ reason: 'not_open_yet', opensAt, closesAt, audience: 'Doctorado' })
    expect(refused).not.toHaveProperty('form')
    expect([await send(), await listed()]).toEqual([410, 0])
  })

  test('between them, it is open, and it says until when', async () => {
    const closesAt = at(1)
    expect((await set({ opensAt: at(-1), closesAt })).body.state).toBe('open')
    expect(await open()).toMatchObject({ version: 1, closesAt })
    expect([await send(), await listed()]).toEqual([201, 1])
  })

  test('after them, it is closed, and what had arrived has its number', async () => {
    const key = randomUUID()
    await send(key)
    expect((await set({ closesAt: at(-1) })).body.state).toBe('closed')
    expect(await open()).toMatchObject({ reason: 'closed' })
    expect([await send(key), await send(), await listed()]).toEqual([200, 410, 0])
  })

  test('a date is removed without changing the other one', async () => {
    const opensAt = at(-1)
    await set({ opensAt, closesAt: at(1) })
    const { body } = await set({ closesAt: null })
    expect(body).toMatchObject({ state: 'open', opensAt })
    expect(body).not.toHaveProperty('closesAt')
  })

  test.each([
    ['the other way round', { opensAt: at(2), closesAt: at(1) }, 422],
    ['what is not a date', { opensAt: 'mañana' }, 400],
  ])('%s is refused, and nothing changes', async (_, dates, status) => {
    expect((await set(dates)).status).toBe(status)
    expect((await open()).version).toBe(1)
    await set({ opensAt: at(2) })
    expect((await set({ closesAt: at(1) })).body).toEqual({ error: 'wrong_dates' })
  })

  test('a draft can have them, and it is scheduled when it is published', async () => {
    const id = await keepPerson(database, ines)
    await addForm(database, 'later', form, id)
    expect((await set({ opensAt: at(1) }, 'later')).body.state).toBe('draft')
    await publishForm(database, 'later', form, id)
    expect((await set({ isListed: true }, 'later')).body.state).toBe('scheduled')
  })
})

describe('by hand', () => {
  test('to open it now does not wait for its date', async () => {
    const closesAt = at(2)
    await set({ opensAt: at(1), closesAt })
    const { body } = await set({ state: 'open' })
    expect(body).toMatchObject({ state: 'open', closesAt })
    expect(body).not.toHaveProperty('opensAt')
  })

  test('to open it again after its date removes the date', async () => {
    const opensAt = at(-2)
    await set({ opensAt, closesAt: at(-1) })
    const { body } = await set({ state: 'open' })
    expect(body).toMatchObject({ state: 'open', opensAt })
    expect(body).not.toHaveProperty('closesAt')
  })

  test('to close it does not wait for its date either', async () => {
    const closesAt = at(1)
    await set({ closesAt })
    expect((await set({ state: 'closed' })).body).toMatchObject({ state: 'closed', closesAt })
    expect((await set({ state: 'open' })).body).toMatchObject({ state: 'open', closesAt })
  })

  test('a closed one opens on the date that it is given', async () => {
    await set({ state: 'closed' })
    expect((await set({ closesAt: at(3) })).body.state).toBe('closed')
    expect((await set({ opensAt: at(1) })).body.state).toBe('scheduled')
  })
})

test('the message of a closed form is only for who arrives when it is closed', async () => {
  const closedMessage = 'La próxima convocatoria será en septiembre.'
  expect((await set({ closedMessage: ` ${closedMessage}\n` })).body).toMatchObject({ closedMessage })
  expect(JSON.stringify(await open())).not.toContain('septiembre')
  await set({ state: 'closed' })
  expect(await open()).toMatchObject({ reason: 'closed', message: closedMessage })
  expect((await set({ closedMessage: '' })).body).not.toHaveProperty('closedMessage')
  expect(await open()).not.toHaveProperty('message')
})
