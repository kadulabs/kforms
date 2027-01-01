import { type Form, newForm, writeForm } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const form: Form = {
  ...newForm('Salida al jardín botánico'),
  contact: 'jardin@example.org',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'name', type: 'text', label: 'Nombre' }] }],
    },
  ],
}
const slug = 'salida-al-jardin-botanico'
const forms = '/api/manage/forms'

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
  await ask('POST', forms, { form })
})

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH'
const ask = async (method: Method, url: string, payload?: object, account = ines) => {
  const headers = await headersOf(database, account, true)
  const response = await app.inject({ method, url, headers, ...(payload && { payload }) })
  return { status: response.statusCode, body: response.json() }
}
const publish = (revision: number, account = ines) =>
  ask('POST', `${forms}/${slug}/versions`, { revision }, account)
const save = (revision: number, next: Form) => ask('PUT', `${forms}/${slug}/draft`, { form: next, revision })
const set = (changes: object, account = ines) => ask('PATCH', `${forms}/${slug}`, changes, account)
const open = async () => (await app.inject(`/api/forms/${slug}`)).json()
const listed = async () => (await app.inject('/api/forms')).json().forms
const answer = async (key: string = crypto.randomUUID(), version = 1) => {
  const payload = { version, key, answers: { name: 'Ana' } }
  const response = await app.inject({ method: 'POST', url: `/api/forms/${slug}/submissions`, payload })
  return { status: response.statusCode, body: response.json() }
}
const refused = (status: number, error: string) => ({ status, body: { error } })

describe('to publish', () => {
  test('then it can be answered, and the draft goes on', async () => {
    expect(await open()).toEqual({ error: 'not_found' })
    const published = await publish(1)
    expect(published).toEqual({ status: 201, body: { version: 1, publishedAt: expect.any(String) } })
    expect(await open()).toEqual({ slug, version: 1, form })
    expect((await answer()).status).toBe(201)

    await save(1, { ...form, title: 'Otro título' })
    expect(await open()).toMatchObject({ version: 1, form })
    const { body: draft } = await ask('GET', `${forms}/${slug}/draft`)
    expect(draft).toMatchObject({ revision: 2, published: { ...published.body, form } })
    expect(await publish(2)).toMatchObject({ status: 201, body: { version: 2 } })
    expect(await open()).toMatchObject({ version: 2, form: { title: 'Otro título' } })
    // What was answered is read with what was asked.
    expect((await answer(crypto.randomUUID(), 1)).status).toBe(201)
  })

  test('the same thing twice is the same version', async () => {
    const first = await publish(1)
    expect(await publish(1)).toEqual({ status: 200, body: first.body })
    const both = await Promise.all([save(1, { ...form, title: 'Otro' }), publish(1)])
    expect(both.map(({ status }) => status)).not.toContain(500)
  })

  test('not without having seen what is there', async () => {
    await save(1, { ...form, title: 'De otra ventana' })
    expect(await publish(1)).toEqual(refused(409, 'changed_elsewhere'))
    expect(await open()).toEqual({ error: 'not_found' })
  })

  test('not what nobody could answer', async () => {
    await save(1, newForm('Sin preguntas'))
    expect(await publish(2)).toEqual(refused(422, 'cannot_be_published'))
    expect(await open()).toEqual({ error: 'not_found' })
  })

  test('only its owner', async () => {
    await publish(1)
    await ask('POST', `${forms}/${slug}/members`, { email: marcos.email, role: 'viewer' })
    expect(await publish(1, marcos)).toEqual(refused(403, 'not_shared'))
    expect(await set({ state: 'closed' }, marcos)).toEqual(refused(403, 'not_shared'))
  })

  test('it says who and when', async () => {
    await publish(1)
    const { rows } = await database.query(
      'select name from form_versions join users on users.id = published_by',
    )
    expect(rows).toEqual([{ name: ines.name }])
  })
})

describe('to stop receiving submissions', () => {
  test('who opens it is told so, without its questions, until it is open again', async () => {
    await publish(1)
    expect(await set({ state: 'closed' })).toMatchObject({ status: 200, body: { slug, state: 'closed' } })
    const closed = { slug, reason: 'closed', language: 'es', title: form.title, contact: form.contact }
    expect(await open()).toEqual(closed)
    expect(await answer()).toEqual(refused(410, 'closed'))

    // What is published in the meantime does not open it, and nobody sees it yet.
    await save(1, { ...form, title: 'Salida de otoño' })
    expect((await publish(2)).status).toBe(201)
    expect(await open()).toEqual({ ...closed, title: 'Salida de otoño' })

    expect(await set({ state: 'open' })).toMatchObject({ status: 200, body: { state: 'open' } })
    expect(await open()).toMatchObject({ version: 2 })
    expect((await answer(crypto.randomUUID(), 2)).status).toBe(201)
  })

  test('it still looks as it did', async () => {
    await save(1, { ...form, look: { theme: 'sea', cover: 'page' } })
    await publish(2)
    await set({ state: 'closed' })
    expect(await open()).toMatchObject({ reason: 'closed', look: { theme: 'sea', cover: 'page' } })
  })

  test('what had already arrived has its number', async () => {
    await publish(1)
    const key = crypto.randomUUID()
    const { body } = await answer(key)
    await set({ state: 'closed' })
    expect(await answer(key)).toEqual({ status: 200, body })
    expect((await ask('GET', forms)).body.forms).toMatchObject([{ state: 'closed', submissions: 1 }])
  })

  test('a draft neither receives them nor stops', async () => {
    expect(await set({ state: 'open' })).toEqual(refused(409, 'not_published'))
    expect(await set({ state: 'closed' })).toEqual(refused(409, 'not_published'))
  })
})

describe('to be in the home page', () => {
  test('only if its owner says so, and while it can be answered', async () => {
    await publish(1)
    expect(await listed()).toEqual([])
    expect(await set({ isListed: true })).toMatchObject({
      status: 200,
      body: { isListed: true, state: 'open' },
    })
    expect(await listed()).toEqual([{ slug, language: 'es', title: form.title }])
    await set({ state: 'closed' })
    expect(await listed()).toEqual([])
    await set({ state: 'open', isListed: false })
    expect(await listed()).toEqual([])
  })

  test('it can be said before it is published', async () => {
    expect((await set({ isListed: true })).status).toBe(200)
    expect(await listed()).toEqual([])
    await publish(1)
    expect(await listed()).toHaveLength(1)
  })
})

test('a form that comes from the file of another one is the same', async () => {
  await ask('POST', forms, { form: JSON.parse(writeForm(form)) })
  const { body } = await ask('GET', `${forms}/${slug}-2/draft`)
  expect(body.form).toEqual(form)
  expect(body.published).toBeUndefined()
})
