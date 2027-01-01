import type {
  AnsweredForm,
  ManagedSubmission,
  OwnSubmissionList,
  Receipt,
  StateMove,
  SubmissionTable,
} from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

// What is done with what arrives to a request, and what who has sent it knows of it. Here sends it Lorena.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Préstamo de una sala',
  request: true,
  pages: [
    {
      id: 'room',
      title: '',
      blocks: [{ id: 'what', questions: [{ id: 'why', type: 'text', label: 'Para qué' }] }],
    },
  ],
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
  await publishForm(database, 'room', form, await keepPerson(database, ines))
  await database.query('update forms set needs_account = true, allows_changes = true')
  await database.query(`insert into form_members select id, $1, 'viewer' from forms where slug = 'room'`, [
    await keepPerson(database, marcos),
  ])
})

type Method = 'GET' | 'PUT' | 'POST'
const ask = async (url: string, account: typeof marcos, method: Method = 'GET', payload?: object) => {
  const headers = await headersOf(database, account)
  const response = await app.inject({ url, method, headers, ...(payload && { payload }) })
  const isJson = `${response.headers['content-type']}`.includes('json')
  return { status: response.statusCode, body: (isJson ? response.json() : response.body) as unknown }
}
const manage = '/api/manage/forms/room'
const sendAll = async (isAnonymous = false) => {
  const payload = { version: 1, key: randomUUID(), answers: { why: 'Un examen' }, isAnonymous }
  const { status, body } = await ask('/api/forms/room/submissions', lorena, 'POST', payload)
  expect(status).toBe(201)
  return body as Receipt
}
const send = async () => (await sendAll()).number
const read = async (number: string, query = '') =>
  (await ask(`${manage}/submissions/${number}${query}`, ines)).body as ManagedSubmission
const table = async (query = '') => (await ask(`${manage}/submissions${query}`, ines)).body as SubmissionTable
const move = (number: string, moved: Partial<StateMove>, account = ines) =>
  ask(`${manage}/submissions/${number}/state`, account, 'PUT', { from: 'received', ...moved })
const own = async (number: string) => (await ask(`/api/submissions/${number}`, lorena)).body as AnsweredForm
const listed = async () => ((await ask('/api/submissions', lorena)).body as OwnSubmissionList).submissions
const change = (number: string, why: string) =>
  ask(`/api/submissions/${number}`, lorena, 'PUT', { version: 1, answers: { why } })
const republish = (next: Form) =>
  database.query(
    `with version as (
      insert into form_versions (form_id, number, definition) select id, 2, $1 from forms returning form_id
    ) update forms set published_version = 2 from version where id = form_id`,
    [JSON.stringify(next)],
  )

describe('what arrives to a request', () => {
  test('is received until somebody does something with it', async () => {
    const receipt = await sendAll()
    expect(receipt).toMatchObject({ isRequest: true, canChange: true })
    const { request } = await read(receipt.number)
    expect(request).toEqual({
      state: 'received',
      phase: 'open',
      next: [
        { id: 'reviewing', phase: 'open' },
        { id: 'correcting', phase: 'waiting' },
        { id: 'denied', phase: 'denied', needsReason: true },
        { id: 'accepted', phase: 'accepted' },
      ],
      changes: [],
      reader: 'account',
    })
    expect((await table()).states).toEqual([
      { id: 'received', phase: 'open', total: 1 },
      { id: 'reviewing', phase: 'open', total: 0 },
      { id: 'correcting', phase: 'waiting', total: 0 },
      { id: 'accepted', phase: 'accepted', total: 0 },
      { id: 'denied', phase: 'denied', total: 0 },
      { id: 'withdrawn', phase: 'withdrawn', total: 0 },
    ])
    expect((await table()).submissions[0]).toMatchObject({ state: 'received' })
  })

  test('goes from one state to another, and it is kept who has done it', async () => {
    const number = await send()
    expect(await move(number, { state: 'reviewing' }, marcos)).toEqual({
      status: 200,
      body: { state: 'reviewing' },
    })
    await move(number, { from: 'reviewing', state: 'denied', message: ' No hay sitio. ' })
    const { request } = await read(number)
    expect(request).toMatchObject({ state: 'denied', phase: 'denied', next: [{ id: 'reviewing' }] })
    expect(request!.changes).toEqual([
      {
        state: 'reviewing',
        at: expect.any(String),
        by: { name: 'Marcos Vidal', isYou: false },
        isTold: false,
        isEmailed: false,
      },
      {
        state: 'denied',
        at: expect.any(String),
        by: { name: 'Inés Robledo', isYou: true },
        message: 'No hay sitio.',
        isTold: true,
        isEmailed: false,
      },
    ])
  })

  test.each([
    ['without saying why it is denied', { state: 'denied', message: '  ' }, 422, 'no_reason'],
    ['to the one in which it already is', { state: 'received' }, 422, 'invalid_state'],
    ['to one that does not exist', { state: 'lost' }, 400, 'invalid_request'],
    ['from one that it no longer has', { from: 'accepted', state: 'reviewing' }, 409, 'changed'],
  ])('does not go %s', async (_name, moved, status, error) => {
    const number = await send()
    expect(await move(number, moved as Partial<StateMove>)).toEqual({ status, body: { error } })
    expect((await read(number)).request).toMatchObject({ state: 'received', changes: [] })
  })

  test('only who can see it can do something with it', async () => {
    const number = await send()
    expect((await move(number, { state: 'accepted' }, lorena)).status).toBe(403)
    expect((await move('2345-6789-ABCD', { state: 'accepted' })).status).toBe(404)
  })

  test('is not decided if its person has changed it in the meantime', async () => {
    const number = await send()
    expect((await change(number, 'Una fiesta')).status).toBe(200)
    expect((await move(number, { state: 'accepted' })).body).toEqual({ error: 'changed' })
    const { changedAt } = await read(number)
    expect((await move(number, { state: 'accepted', changedAt: changedAt! })).status).toBe(200)
  })

  test('two people that decide it at once do not both do it', async () => {
    const number = await send()
    const answers = await Promise.all([
      move(number, { state: 'accepted' }),
      move(number, { state: 'denied', message: 'No hay sitio.' }, marcos),
    ])
    expect(answers.map(({ status }) => status).toSorted()).toEqual([200, 409])
    expect((await read(number)).request!.changes).toHaveLength(1)
  })

  test('has no state if the form is not a request', async () => {
    const number = await send()
    await move(number, { state: 'accepted' })
    const { request: _request, ...other } = form
    await republish(other)
    expect(await read(number)).not.toHaveProperty('request')
    expect(await table()).not.toHaveProperty('states')
    expect(await own(number)).not.toHaveProperty('state')
    expect((await move(number, { from: 'accepted', state: 'reviewing' })).status).toBe(422)
    // It is still there, if it is one again.
    await database.query(
      `update form_versions set definition = definition || '{"request": true}' where number = 2`,
    )
    expect((await read(number)).request).toMatchObject({ state: 'accepted' })
  })
})

describe('the table', () => {
  test('has the ones of a state, and they can be put in order by it', async () => {
    const [denied, accepted, received] = [await send(), await send(), await send()]
    await move(accepted, { state: 'accepted' })
    await move(denied, { state: 'denied', message: 'No hay sitio.' })
    const numbersIn = async (query: string) => (await table(query)).submissions.map(({ number }) => number)
    expect(await numbersIn('?state=accepted')).toEqual([accepted])
    expect(await numbersIn('?state=reviewing')).toEqual([])
    expect((await table('?state=accepted')).states!.map(({ total }) => total)).toEqual([1, 0, 0, 1, 1, 0])
    expect(await numbersIn('?sort=requestState&order=asc')).toEqual([received, accepted, denied])
    expect(await numbersIn('?sort=requestState&order=desc')).toEqual([denied, accepted, received])
    expect((await ask(`${manage}/submissions?state=lost`, ines)).status).toBe(400)
  })

  test('from one to the next one that is still to be decided', async () => {
    const [first, second, third] = [await send(), await send(), await send()]
    await move(second, { state: 'accepted' })
    await move(first, { state: 'reviewing' })
    expect((await read(third)).nextPending).toBe(first)
    expect((await read(first)).nextPending).toBe(third)
    await move(first, { from: 'reviewing', state: 'accepted' })
    expect(await read(third)).not.toHaveProperty('nextPending')
  })

  test('is downloaded with the state, since when, and what was said the last time', async () => {
    const number = await send()
    await move(number, { state: 'accepted', message: 'La llave, en conserjería.' })
    const csv = (await ask(`${manage}/submissions.csv`, ines)).body as string
    const [heading, line] = csv.replace('\uFEFF', '').split('\r\n') as [string, string]
    expect(heading).toMatch(/Estado[;,]Desde[;,]Comentario[;,]Para qué$/)
    expect(line).toMatch(/Aceptada[;,].*[;,]"?La llave, en conserjería\."?[;,]Un examen$/)
    const json = (await ask(`${manage}/submissions.json`, ines)).body as { submissions: unknown[] }
    expect(json.submissions[0]).toMatchObject({
      state: 'accepted',
      stateChanges: [{ state: 'accepted', message: 'La llave, en conserjería.', isTold: false }],
    })
    expect(JSON.stringify(json)).not.toContain('Inés')
  })
})

describe('who has sent it', () => {
  test('knows in what state it is, and in which ones it was before', async () => {
    const number = await send()
    expect((await listed())[0]).toMatchObject({ state: { id: 'received', phase: 'open' } })
    await move(number, { state: 'reviewing', message: 'Falta preguntar a Secretaría.' }, marcos)
    await move(number, { from: 'reviewing', state: 'accepted', message: 'Está lista.', isTold: true })
    expect((await listed())[0]).toMatchObject({ state: { id: 'accepted', phase: 'accepted' } })
    const found = await own(number)
    expect(found.state).toEqual({ id: 'accepted', phase: 'accepted' })
    expect(found.stateChanges).toEqual([
      { id: 'accepted', phase: 'accepted', at: expect.any(String), message: 'Está lista.' },
      { id: 'reviewing', phase: 'open', at: expect.any(String) },
      { id: 'received', phase: 'open', at: found.submittedAt },
    ])
  })

  test('never knows who has done it, nor what is not for it', async () => {
    const number = await send()
    await move(number, { state: 'reviewing', message: 'Falta preguntar a Secretaría.' }, marcos)
    const said = JSON.stringify([await own(number), await listed()])
    expect(said).not.toMatch(/Secretaría|Marcos|isTold/)
  })

  test('can change it until somebody begins to review it', async () => {
    const number = await send()
    expect((await listed())[0]).toMatchObject({ changes: 'open' })
    await move(number, { state: 'reviewing' })
    expect((await listed())[0]).toMatchObject({ changes: 'over' })
    expect((await change(number, 'Una fiesta')).status).toBe(410)
    expect((await ask(`/api/submissions/${number}/change`, lorena)).status).toBe(410)
    expect((await own(number)).answers).toEqual({ why: 'Un examen' })
  })

  test('if it is anonymous, only sees it with its link', async () => {
    await database.query('update forms set is_anonymous = true, allows_changes = false')
    const receipt = await sendAll(true)
    expect(receipt).toMatchObject({ isRequest: true, isNamed: false, code: expect.any(String) })
    expect((await read(receipt.number)).request).toMatchObject({ reader: 'link' })
    expect(await listed()).toEqual([])
  })
})
