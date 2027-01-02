import type { FormSettings } from '@kaduforms/api'
import { newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { changeSettings, publishForm } from '../src/publishing.ts'
import { submit } from '../src/submissions.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const form = newForm('Reserva de aulas')
form.pages[0]!.blocks[0]!.questions = [{ id: 'room', type: 'text', label: 'Aula' }]

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let owner: string
let formId: string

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
  await database.query('truncate users, forms, form_versions, submissions cascade')
  owner = await keepPerson(database, ines)
  await publishForm(database, 'rooms', form, owner)
  const { rows } = await database.query<{ id: string }>('select id from forms')
  formId = rows[0]!.id
})

const set = (settings: FormSettings) => changeSettings(database, formId, settings)
const answer = async (personId?: string) =>
  submit(
    database,
    'rooms',
    { version: 1, key: randomUUID(), answers: { room: '3.1' }, isAnonymous: false },
    { personId },
  )
/** It returns its number. */
const send = async (personId?: string) => {
  const result = await answer(personId)
  if ('refused' in result) throw new Error(result.refused)
  return result.receipt.number
}
const remove = async (path: string, { account = ines, from = app } = {}) => {
  const response = await from.inject({
    method: 'DELETE',
    url: `/api/manage/forms/rooms/submissions${path}`,
    headers: await headersOf(database, account),
  })
  return { status: response.statusCode, body: response.json() }
}
const removals = async (account = ines) => {
  const response = await app.inject({
    url: '/api/manage/forms/rooms/removals',
    headers: await headersOf(database, account),
  })
  return response.json()
}
const left = async () => {
  const { rows } = await database.query<{ number: string }>('select number from submissions order by id')
  return rows.map(({ number }) => number)
}
const byInes = { by: 'Inés Robledo', removedAt: expect.stringMatching(/^\d{4}-.*Z$/) }

describe('to remove one', () => {
  test('it is nowhere, and who did it is written down', async () => {
    const [first, second] = [await send(), await send()]
    await database.query(
      `with sent as (insert into files (form_id, submission_id, name, size)
        select form_id, id, 'cv.pdf', 3 from submissions where number = $1 returning id)
      insert into file_pieces (file_id, place, content) select id, 0, '\\x616263' from sent`,
      [first],
    )
    expect(await removals()).toEqual({ removals: [], doubts: 0, hasFiles: true })
    expect(await remove(`/${first}`)).toEqual({
      status: 200,
      body: { removals: [{ ...byInes, number: first, total: 1 }], doubts: 0, hasFiles: false },
    })
    expect(await left()).toEqual([second])
    expect((await database.query('select from file_pieces')).rowCount).toBe(0)
    expect((await remove(`/${first}`)).status).toBe(404)
  })

  test('not the one of another form', async () => {
    await publishForm(database, 'other', form, owner)
    const number = await send()
    const { statusCode } = await app.inject({
      method: 'DELETE',
      url: `/api/manage/forms/other/submissions/${number}`,
      headers: await headersOf(database, ines),
    })
    expect(statusCode).toBe(404)
    expect(await left()).toEqual([number])
  })

  test('who sent it can answer again, if it is known who it was', async () => {
    const person = await keepPerson(database, marcos)
    await set({ needsAccount: true, isOnce: true })
    const number = await send(person)
    expect(await answer(person)).toEqual({ refused: 'already_answered' })
    await remove(`/${number}`)
    const again = await send(person)

    await set({ isAnonymous: true })
    await remove(`/${again}`)
    const anonymous = await send(person)
    await remove(`/${anonymous}`)
    expect(await answer(person)).toEqual({ refused: 'already_answered' })
  })

  test('nobody is told that it has arrived', async () => {
    await database.query('insert into notices (form_id, user_id) values ($1, $2)', [formId, owner])
    const [first] = [await send(), await send()]
    await remove(`/${first}`)
    expect((await database.query('select pending from notices')).rows).toEqual([{ pending: 1 }])
  })
})

describe('to remove all of them', () => {
  test('only if there are as many as it has been said', async () => {
    const person = await keepPerson(database, marcos)
    await set({ needsAccount: true, isAnonymous: true, isOnce: true })
    await send(person)
    await send(owner)
    expect(await remove('?total=1')).toEqual({ status: 409, body: { error: 'other_total' } })
    expect((await remove('')).status).toBe(400)
    expect(await left()).toHaveLength(2)
    expect(await remove('?total=2')).toEqual({
      status: 200,
      body: { removals: [{ ...byInes, total: 2 }], doubts: 0, hasFiles: false },
    })
    expect(await left()).toEqual([])
    expect((await remove('?total=2')).status).toBe(409)
    // Then everybody begins again, also in an anonymous one.
    await send(person)
  })

  test('the ones of other forms stay', async () => {
    await publishForm(database, 'other', form, owner)
    const { receipt } = (await submit(database, 'other', {
      version: 1,
      key: randomUUID(),
      answers: {},
    })) as { receipt: { number: string } }
    await send()
    await remove('?total=1')
    expect(await left()).toEqual([receipt.number])
  })
})

/** It returns its identifier. */
const ask = async (text = '¿Cuál?') => {
  const id = randomUUID()
  await database.query(
    `insert into doubts (id, form_id, version, part, text, email) values ($1, $2, 1, 'room', $3, 'lucia@example.org')`,
    [id, formId, text],
  )
  return id
}
const removeDoubt = async (path: string, { account = ines, from = app } = {}) => {
  const url = `/api/manage/forms/rooms/doubts${path}`
  const headers = await headersOf(database, account)
  const { statusCode, body } = await from.inject({ method: 'DELETE', url, headers })
  return { status: statusCode, body: body && JSON.parse(body) }
}

describe('to remove what somebody has asked', () => {
  test('one is nowhere, and who did it is written down', async () => {
    const [first] = [await ask(), await ask()]
    expect((await removals()).doubts).toBe(2)
    expect((await removeDoubt(`/${first}`)).status).toBe(204)
    expect((await removeDoubt(`/${first}`)).status).toBe(404)
    expect((await removeDoubt('/1')).status).toBe(400)
    expect(await removals()).toEqual({
      removals: [{ ...byInes, total: 1, isDoubt: true }],
      doubts: 1,
      hasFiles: false,
    })
  })

  test('all of them, if there are as many as it has been said, and not the submissions', async () => {
    const number = await send()
    await ask()
    await ask()
    expect(await removeDoubt('?total=1')).toEqual({ status: 409, body: { error: 'other_total' } })
    expect((await removeDoubt('?total=2')).body).toMatchObject({
      removals: [{ total: 2, isDoubt: true }],
      doubts: 0,
    })
    expect((await removeDoubt('?total=2')).status).toBe(409)
    expect(await left()).toEqual([number])
  })

  test('only the owner, and if the university lets it', async () => {
    const id = await ask()
    await keepPerson(database, marcos)
    await database.query(
      `insert into form_members select forms.id, users.id, 'editor' from forms, users where subject = 'marcos'`,
    )
    expect((await removeDoubt(`/${id}`, { account: marcos })).status).toBe(403)
    expect((await removeDoubt('?total=1', { account: marcos })).status).toBe(403)
    const strict = startApp(database, { keepsSubmissions: true })
    expect((await removeDoubt(`/${id}`, { from: strict })).status).toBe(409)
    expect((await removeDoubt('?total=1', { from: strict })).status).toBe(409)
    await strict.close()
    expect((await removals()).doubts).toBe(1)
  })
})

describe('who can do it', () => {
  test('only the owner, and only the owner knows who has done it', async () => {
    const number = await send()
    await keepPerson(database, marcos)
    await database.query(
      `insert into form_members select forms.id, users.id, 'viewer' from forms, users where subject = 'marcos'`,
    )
    expect((await remove(`/${number}`, { account: marcos })).status).toBe(403)
    expect((await remove('?total=1', { account: marcos })).status).toBe(403)
    expect(await removals(marcos)).toEqual({ error: 'not_shared' })
    expect(await removals()).toEqual({ removals: [], doubts: 0, hasFiles: false })
    expect(await left()).toEqual([number])
  })

  test('nobody, if the university does not let it', async () => {
    const strict = startApp(database, { keepsSubmissions: true })
    const number = await send()
    for (const path of [`/${number}`, '?total=1'])
      expect(await remove(path, { from: strict })).toEqual({
        status: 409,
        body: { error: 'cannot_be_removed' },
      })
    expect(await left()).toEqual([number])
    const [open, kept] = [app, strict].map((each) => each.inject('/api/installation'))
    expect((await open!).json()).toMatchObject({ keepsSubmissions: false })
    expect((await kept!).json()).toMatchObject({ keepsSubmissions: true })
    await strict.close()
  })
})
