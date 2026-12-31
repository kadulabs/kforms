import { change, changeForm, type Form, newForm } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { createForm } from '../src/editing.ts'
import type { Account } from '../src/identity.ts'
import { keepPerson } from '../src/people.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const form = newForm('Reserva de aulas')
form.pages[0]!.blocks[0]!.questions = [
  { id: 'room', type: 'text', label: 'Aula' },
  { id: 'day', type: 'date', label: 'Día' },
]
const other = (name: string): Account => ({
  ...marcos,
  subject: name,
  name,
  email: `${name.toLowerCase()}@example.org`,
})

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

const ask = async (
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  account: Account,
  payload?: object,
) => {
  const response = await app.inject({
    method,
    url: `/api/manage/forms${path}`,
    headers: await headersOf(database, account),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.body ? response.json() : undefined }
}
const letIn = (account: Account, role = 'editor') =>
  ask('POST', '/reserva-de-aulas/members', ines, { email: account.email, role })

beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await createForm(database, form, await keepPerson(database, ines))
  await letIn(marcos)
  log = ''
})

const now = '/reserva-de-aulas/editing'
const working = { isActive: true, isInFront: true }
const stay = async (account: Account, presence: object = {}) =>
  (await ask('PUT', now, account, { ...working, ...presence })).body
/** As if all of it had happened before. */
const wait = (time: string) =>
  database.query(
    `update editing_now set until = until - $1::interval, active_at = active_at - $1::interval,
      came_at = came_at - $1::interval`,
    [time],
  )

describe('who else is in the editor', () => {
  test('each one sees the others, and where they are', async () => {
    expect(await stay(ines, { place: 'room' })).toEqual({ slug: 'reserva-de-aulas', revision: 1, people: [] })
    expect(await stay(marcos, { place: 'day', writing: 'day.label' })).toEqual({
      slug: 'reserva-de-aulas',
      revision: 1,
      people: [
        {
          id: expect.any(String),
          name: ines.name,
          email: ines.email,
          colour: 1,
          place: 'room',
          isIdle: false,
        },
      ],
    })
    expect((await stay(ines)).people).toMatchObject([
      { name: marcos.name, colour: 2, place: 'day', writing: 'day.label' },
    ])
    // Without a place, it is in the data of the form.
    expect((await ask('GET', now, marcos)).body.people[0]).not.toHaveProperty('place')
  })

  test('only to look does not say that somebody is there', async () => {
    await ask('GET', now, ines)
    expect((await stay(marcos)).people).toEqual([])
  })

  test('they go away when they say it, and also when nothing is heard', async () => {
    await stay(ines)
    await ask('DELETE', now, ines)
    expect((await stay(marcos)).people).toEqual([])
    await stay(ines)
    await wait('14 seconds')
    expect((await ask('GET', now, marcos)).body.people).toHaveLength(1)
    await wait('2 seconds')
    expect((await ask('GET', now, marcos)).body.people).toEqual([])
  })

  test('a window that is behind stays longer, and does not say where it is', async () => {
    await stay(ines, { place: 'room', writing: 'room.label' })
    await stay(ines, { place: 'day', isInFront: false, isActive: false })
    await wait('80 seconds')
    expect((await stay(marcos)).people).toMatchObject([{ place: 'room' }])
    expect((await stay(marcos)).people[0]).not.toHaveProperty('writing')
  })

  test('after some minutes without doing anything, it says it', async () => {
    await stay(ines, { place: 'room' })
    await wait('3 minutes')
    await database.query(`update editing_now set until = now() + '10 seconds'`)
    await stay(ines, { place: 'room', isActive: false })
    expect((await stay(marcos)).people).toMatchObject([{ isIdle: true }])
    await stay(ines, { place: 'room' })
    expect((await stay(marcos)).people).toMatchObject([{ isIdle: false }])
  })

  test('each one has a colour while it is there, and they are used again', async () => {
    const all = ['Ana', 'Bea', 'Carla', 'Diego', 'Elena', 'Fidel'].map(other)
    for (const each of all) {
      await letIn(each)
      await stay(each)
    }
    const seen = async () => (await stay(ines)).people.map(({ name, colour }: never) => `${name} ${colour}`)
    expect(await seen()).toEqual(['Ana 1', 'Bea 2', 'Carla 3', 'Diego 4', 'Elena 5', 'Fidel 1'])
    await ask('DELETE', now, all[1]!)
    await stay(all[5]!)
    await letIn(marcos)
    await stay(marcos)
    expect(await seen()).toEqual(['Ana 1', 'Carla 3', 'Diego 4', 'Elena 5', 'Fidel 1', `${marcos.name} 2`])
  })

  test('only who can edit it', async () => {
    await letIn(other('Ana'), 'viewer')
    for (const method of ['GET', 'PUT', 'DELETE'] as const)
      expect((await ask(method, now, other('Ana'), method === 'PUT' ? working : undefined)).status).toBe(403)
    expect((await app.inject(`/api/manage/forms${now}`)).statusCode).toBe(401)
    expect((await ask('PUT', now, ines, { ...working, place: 'x'.repeat(201) })).status).toBe(400)
  })

  test('if one changes the address of a draft, the other one still arrives', async () => {
    await stay(marcos)
    await ask('PUT', '/reserva-de-aulas/address', ines, { slug: 'aulas' })
    expect(await stay(marcos)).toMatchObject({ slug: 'aulas' })
    await ask('DELETE', '/aulas/editing', marcos)
    await ask('PUT', '/aulas/address', ines, { slug: 'salas' })
    expect((await ask('GET', now, marcos)).status).toBe(403)
  })

  test('what is asked every few seconds does not fill the log', async () => {
    await stay(ines)
    expect(log).toBe('')
  })
})

const save = async (account: Account, revision: number, next: Form) =>
  (await ask('PUT', '/reserva-de-aulas/draft', account, { form: next, revision })).status
const authors = async (account = ines) => {
  const { body } = await ask('GET', '/reserva-de-aulas/draft', account)
  return body.authors.map(
    ({ part, name, isYou, revision }: Record<string, unknown>) =>
      `${String(part)} ${isYou ? 'you' : String(name)} ${String(revision)}`,
  )
}

describe('who has changed each thing', () => {
  const mine = changeForm(form, { title: 'Aulas' })
  const theirs = change(change(mine, 'room', { label: 'Sala' }), 'day', { required: true })

  test('it is known until it is published', async () => {
    expect(await authors()).toEqual([])
    await save(ines, 1, mine)
    await save(marcos, 2, theirs)
    await save(ines, 3, change(theirs, 'day', { required: undefined }))
    expect(await authors()).toEqual([
      'day you 4',
      `day ${marcos.name} 3`,
      `room ${marcos.name} 3`,
      '/card you 2',
    ])
    expect(await authors(marcos)).toContain('room you 3')
    expect((await ask('POST', '/reserva-de-aulas/versions', ines, { revision: 4 })).status).toBe(201)
    expect(await authors()).toEqual([])
  })

  test('to save the same thing again does not say anything', async () => {
    await save(ines, 1, mine)
    expect(await save(marcos, 1, mine)).toBe(200)
    expect(await authors()).toEqual(['/card you 2'])
    expect(await save(marcos, 1, theirs)).toBe(409)
  })

  test('what somebody has seen can be published, also if another one goes on', async () => {
    await save(ines, 1, mine)
    await save(marcos, 2, theirs)
    const publish = (revision: number, seen?: object) =>
      ask('POST', '/reserva-de-aulas/versions', ines, { revision, ...(seen && { seen }) })
    expect((await publish(2)).status).toBe(409)
    expect(await publish(2, { form: mine })).toMatchObject({ status: 201, body: { version: 1 } })
    const { body } = await ask('GET', '/reserva-de-aulas/draft', ines)
    expect([body.published.form, body.form]).toEqual([mine, theirs])
    expect(await authors()).toEqual([`day ${marcos.name} 3`, `room ${marcos.name} 3`])
    // The same again, because the answer did not arrive.
    expect((await publish(2, { form: mine })).status).toBe(200)
    // With the last revision, what is said to have been seen does not matter.
    expect((await publish(3, { form: mine, version: 1 })).status).toBe(201)
    expect((await ask('GET', '/reserva-de-aulas/draft', ines)).body.published.form).toEqual(theirs)
    // Somebody had seen what goes before the version that there is now: it would take it away.
    expect((await publish(1, { form, version: 1 })).status).toBe(409)
    expect((await publish(1, { form: { title: 'Nada' } })).status).toBe(422)
  })
})
