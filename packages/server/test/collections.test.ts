import type { Collection, ManagedFormList, Placement } from '@kaduforms/api'
import { type Form, newForm, newQuestion } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { createForm } from '../src/editing.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const aForm = (title: string): Form => {
  const form = newForm(title)
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), label: 'Aula' }]
  return form
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let owner: string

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
  owner = await keepPerson(database, ines)
  await publishForm(database, 'rooms', aForm('Reserva de aulas'), owner)
  await publishForm(database, 'garden', aForm('Visita al jardín'), owner)
})

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
const ask = async (method: Method, path: string, payload?: object, account = ines) => {
  const response = await app.inject({
    method,
    url: `/api/manage/${path}`,
    headers: await headersOf(database, account, account === ines),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.json() }
}
const create = async (name: string, account = ines): Promise<string> =>
  (await ask('POST', 'collections', { name }, account)).body.id
const place = async (change: { add?: Placement[]; remove?: Placement[] }, account = ines) =>
  (await ask('PATCH', 'collections', change, account)).body
const seen = async (account = ines) => {
  const { collections } = (await ask('GET', 'forms', undefined, account)).body as ManagedFormList
  return Object.fromEntries(collections.map(({ name, forms }: Collection) => [name, forms]))
}

describe('a collection', () => {
  test('is only for who creates it, in the order of its name', async () => {
    for (const name of ['  Curso   2026-27 ', 'Ágora', 'biblioteca']) await create(name)
    await create('De Marcos', marcos)
    expect(Object.keys(await seen())).toEqual(['Ágora', 'biblioteca', 'Curso 2026-27'])
    expect(await seen(marcos)).toEqual({ 'De Marcos': [] })
  })

  test('has a name, that no other one of the same person has', async () => {
    const id = await create('Curso')
    expect(await ask('POST', 'collections', { name: 'CÚRSO ' })).toEqual({
      status: 409,
      body: { error: 'name_taken' },
    })
    await create('Curso', marcos)
    for (const name of ['', '   ', 'x'.repeat(61)])
      expect((await ask('POST', 'collections', { name })).status).toBe(400)

    // It can be the same one, written in another way.
    expect((await ask('PATCH', `collections/${id}`, { name: 'CURSO' })).status).toBe(200)
    await create('Otra')
    expect((await ask('PATCH', `collections/${id}`, { name: 'otra' })).status).toBe(409)
    expect((await ask('PATCH', `collections/${id}`, { name: 'Mía' }, marcos)).status).toBe(404)
    expect(Object.keys(await seen())).toEqual(['CURSO', 'Otra'])
  })

  test('is deleted, and its forms stay', async () => {
    const collection = await create('Curso')
    await place({ add: [{ collection, form: 'rooms' }] })
    expect((await ask('DELETE', `collections/${collection}`, undefined, marcos)).status).toBe(404)
    expect((await ask('DELETE', `collections/${collection}`)).status).toBe(200)
    expect((await ask('DELETE', `collections/${collection}`)).status).toBe(404)
    const { forms, collections } = (await ask('GET', 'forms')).body
    expect([forms.length, collections]).toEqual([2, []])
  })

  test('can be created with its forms, as when it is brought back', async () => {
    const forms = ['rooms', 'nowhere', 'garden']
    expect((await ask('POST', 'collections', { name: 'Curso', forms })).status).toBe(201)
    expect(await seen()).toEqual({ Curso: ['garden', 'rooms'] })
    await ask('POST', 'collections', { name: 'Curso', forms }, marcos)
    expect(await seen(marcos)).toEqual({ Curso: [] })
  })

  test('nobody has it without signing in', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/manage/collections',
      payload: { name: 'A' },
    })
    expect(response.statusCode).toBe(401)
  })
})

describe('the forms of a collection', () => {
  test('are put and taken out, and it says what has changed', async () => {
    const [course, garden] = [await create('Curso'), await create('Jardín')]
    const inCourse = { collection: course, form: 'rooms' }
    expect(await place({ add: [inCourse, inCourse] })).toEqual({ add: [inCourse], remove: [] })
    const others = [
      { collection: course, form: 'garden' },
      { collection: garden, form: 'garden' },
    ]
    const change = { add: [inCourse, ...others], remove: [{ collection: garden, form: 'rooms' }] }
    const done = await place(change)
    expect(done.add).toHaveLength(2)
    expect(done.add).toEqual(expect.arrayContaining(others))
    expect(done.remove).toEqual([])
    expect(await seen()).toEqual({ Curso: ['garden', 'rooms'], Jardín: ['garden'] })
    // To undo it.
    await place({ add: done.remove, remove: done.add })
    expect(await seen()).toEqual({ Curso: ['rooms'], Jardín: [] })
  })

  test('are only the ones that somebody can see, and in its own collections', async () => {
    const [mine, his] = [await create('Curso'), await create('Curso', marcos)]
    const nothing = { add: [], remove: [] }
    expect(await place({ add: [{ collection: mine, form: 'nowhere' }] })).toEqual(nothing)
    expect(await place({ add: [{ collection: his, form: 'rooms' }] })).toEqual(nothing)
    expect(await place({ add: [{ collection: his, form: 'rooms' }] }, marcos)).toEqual(nothing)

    await ask('POST', 'forms/rooms/members', { email: marcos.email, role: 'viewer' })
    expect((await place({ add: [{ collection: his, form: 'rooms' }] }, marcos)).add).toHaveLength(1)
    expect(await seen(marcos)).toEqual({ Curso: ['rooms'] })
    expect(await seen()).toEqual({ Curso: [] })

    // When it cannot enter any more, it is not said that the form is there. If it comes back, it is where it was.
    const { members } = (await ask('GET', 'forms/rooms/members')).body
    const { id } = members.find(({ email }: { email: string }) => email === marcos.email)
    await ask('DELETE', `forms/rooms/members/${id}`)
    expect(await seen(marcos)).toEqual({ Curso: [] })
    await ask('POST', 'forms/rooms/members', { email: marcos.email, role: 'editor' })
    expect(await seen(marcos)).toEqual({ Curso: ['rooms'] })
  })

  test('are found with their new address, and not in the trash', async () => {
    const collection = await create('Curso')
    await place({ add: [{ collection, form: 'rooms' }] })
    await ask('PUT', 'forms/rooms/address', { slug: 'aulas' })
    expect(await seen()).toEqual({ Curso: ['aulas'] })
    const { id } = (await ask('DELETE', 'forms/aulas')).body
    expect(await seen()).toEqual({ Curso: [] })
    await ask('POST', `trash/${id}/restore`)
    expect(await seen()).toEqual({ Curso: ['aulas'] })
    await place({ remove: [{ collection, form: 'rooms' }] })
    expect(await seen()).toEqual({ Curso: [] })
  })

  test('one can be created there', async () => {
    const collection = await create('Curso')
    const { slug } = (await ask('POST', 'forms', { form: aForm('Otro'), collection })).body
    expect(await seen()).toEqual({ Curso: [slug] })
    // In the one of another person, it is only created.
    const his = await create('Suya', marcos)
    expect((await ask('POST', 'forms', { form: aForm('Más'), collection: his })).status).toBe(201)
    expect(await seen(marcos)).toEqual({ Suya: [] })
  })
})

describe('to copy a collection', () => {
  test('copies its forms as drafts, without what they have received', async () => {
    const collection = await create('Curso 2026-27')
    await place({
      add: ['rooms', 'garden'].map((form) => ({ collection, form })),
    })
    await database.query("update forms set is_delivered = true, is_once = true where slug = 'garden'")
    const { status, body } = await ask('POST', `collections/${collection}/copy`, { name: 'Curso 2027-28' })
    expect([status, body.copied, body.left]).toEqual([201, 2, 0])
    const { forms, collections } = (await ask('GET', 'forms')).body as ManagedFormList
    expect(forms).toHaveLength(4)
    const copy = collections.find(({ id }) => id === body.id)!
    const copies = forms.filter(({ slug }) => copy.forms.includes(slug))
    expect(copies.map(({ title, state, role }) => `${title}: ${state}, ${role}`).toSorted()).toEqual([
      'Reserva de aulas: draft, owner',
      'Visita al jardín: draft, owner',
    ])
    // The ones that nobody answers are still like that. It is all that there is of the settings.
    expect(
      copies.map(({ title, isDelivered, isOnce }) => `${title}: ${isDelivered}, ${isOnce}`).toSorted(),
    ).toEqual(['Reserva de aulas: false, false', 'Visita al jardín: true, false'])
    expect(collections.find(({ id }) => id === collection)!.forms).toEqual(['garden', 'rooms'])
  })

  test('not the forms that somebody can only see', async () => {
    const hers = await keepPerson(database, marcos)
    await publishForm(database, 'survey', aForm('Encuesta'), hers)
    await createForm(database, aForm('Suyo'), hers)
    await ask('POST', 'forms/survey/members', { email: ines.email, role: 'viewer' }, marcos)
    await ask('POST', 'forms/suyo/members', { email: ines.email, role: 'editor' }, marcos)
    const collection = await create('Curso')
    await place({ add: ['rooms', 'survey', 'suyo'].map((form) => ({ collection, form })) })
    const { body } = await ask('POST', `collections/${collection}/copy`, { name: 'Copia' })
    expect(body).toMatchObject({ copied: 2, left: 1 })
  })

  test('all of it, or nothing', async () => {
    const collection = await create('Curso')
    await place({ add: [{ collection, form: 'rooms' }] })
    const path = `collections/${collection}/copy`
    expect((await ask('POST', path, { name: 'curso' })).status).toBe(409)
    expect((await ask('POST', path, { name: 'Otra' }, marcos)).status).toBe(403)
    const missing = `collections/${crypto.randomUUID()}/copy`
    expect((await ask('POST', missing, { name: 'Otra' })).status).toBe(404)
    expect((await ask('GET', 'forms')).body.forms).toHaveLength(2)
  })
})
