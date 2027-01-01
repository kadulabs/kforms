import type {
  AnsweredForm,
  Inbox,
  ManagedSubmission,
  OwnSubmissionList,
  Receipt,
  StateMove,
  SubmissionTable,
} from '@kaduforms/api'
import { dayIn, type Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, startApp } from './start-app.ts'

// A request whose form says how its states are called. Inés reviews them, and Lorena sends them.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Ayuda para un congreso',
  request: true,
  requestStates: [
    {
      id: 'report',
      kind: 'reviewing',
      label: 'Pendiente de informe',
      meaning: 'Lo escribe su departamento.',
    },
    { id: 'committee', kind: 'reviewing', label: 'En la comisión' },
    { id: 'accepted', kind: 'accepted', label: 'Concedida' },
    { id: 'in-part', kind: 'accepted', label: 'Concedida en parte', meaning: 'Se paga una parte.' },
  ],
  translations: {
    en: {
      offered: true,
      texts: {
        'requestStates.in-part.label': { text: 'Partly granted', from: 'Concedida en parte' },
      },
    },
  },
  pages: [
    {
      id: 'aid',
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
  await publishForm(database, 'aid', form, await keepPerson(database, ines))
  await database.query('update forms set needs_account = true')
})

const ask = async (
  url: string,
  account: typeof ines,
  method: 'GET' | 'PUT' | 'POST' = 'GET',
  payload?: object,
) => {
  const headers = await headersOf(database, account)
  const response = await app.inject({ url, method, headers, ...(payload && { payload }) })
  const isJson = `${response.headers['content-type']}`.includes('json')
  return { status: response.statusCode, body: (isJson ? response.json() : response.body) as unknown }
}
const manage = '/api/manage/forms/aid/submissions'
const send = async (language?: string, version = 1) => {
  const payload = {
    version,
    key: randomUUID(),
    answers: { why: 'Un congreso' },
    isAnonymous: false,
    ...(language && { language }),
  }
  const { status, body } = await ask('/api/forms/aid/submissions', lorena, 'POST', payload)
  expect(status).toBe(201)
  return (body as Receipt).number
}
const move = async (number: string, from: string, state: string, moved: Partial<StateMove> = {}) =>
  (await ask(`${manage}/${number}/state`, ines, 'PUT', { from, state, ...moved })).status
const read = async (number: string) => (await ask(`${manage}/${number}`, ines)).body as ManagedSubmission
const table = async (query = '') => (await ask(`${manage}${query}`, ines)).body as SubmissionTable
const own = async (number: string) => (await ask(`/api/submissions/${number}`, lorena)).body as AnsweredForm
const publishAnother = (next: Form, number = 2) =>
  database.query(
    `with version as (
      insert into form_versions (form_id, number, definition) select id, $2, $1 from forms returning form_id
    ) update forms set published_version = $2 from version where id = form_id`,
    [JSON.stringify(next), number],
  )
const correct = (number: string, why: string) =>
  ask(`/api/submissions/${number}`, lorena, 'PUT', { version: 1, answers: { why } })
const withdraw = async (number: string) =>
  (await ask(`/api/submissions/${number}/withdrawal`, lorena, 'PUT', {})).status
const totals = ({ states }: SubmissionTable) =>
  Object.fromEntries(states!.filter(({ total }) => total > 0).map(({ id, total }) => [id, total]))

describe('who reviews it', () => {
  test('puts it in the ones of the form, and it is kept how each one is called', async () => {
    const number = await send()
    expect((await read(number)).request!.next.map(({ id }) => id)).toEqual([
      'report',
      'committee',
      'correcting',
      'denied',
      'accepted',
      'in-part',
    ])
    expect(await move(number, 'received', 'report')).toBe(200)
    expect(await move(number, 'report', 'committee')).toBe(200)
    expect((await read(number)).request!.next.map(({ id }) => id)).toContain('report')
    expect(await move(number, 'committee', 'in-part')).toBe(200)
    const { request } = await read(number)
    expect(request!.state).toEqual({
      id: 'in-part',
      kind: 'accepted',
      phase: 'accepted',
      label: 'Concedida en parte',
      meaning: 'Se paga una parte.',
    })
    expect(request!.changes.map(({ state }) => state.label)).toEqual([
      'Pendiente de informe',
      'En la comisión',
      'Concedida en parte',
    ])
  })

  test('does not do it if somebody else has put it in another one of the same kind', async () => {
    const number = await send()
    await move(number, 'received', 'report')
    expect(await move(number, 'committee', 'accepted')).toBe(409)
    // The usual one is not in this form.
    expect(await move(number, 'report', 'reviewing')).toBe(422)
    expect(await move(number, 'report', 'report')).toBe(422)
    const both = await Promise.all([move(number, 'report', 'accepted'), move(number, 'report', 'in-part')])
    expect(both.toSorted()).toEqual([200, 409])
  })

  test('sees how many there are in each one, and only the ones of one', async () => {
    const [first, second, third] = [await send(), await send(), await send()]
    await move(first, 'received', 'in-part')
    await move(second, 'received', 'accepted')
    const all = await table()
    expect(all.states!.map(({ id, total }) => `${id} ${total}`)).toEqual([
      'received 1',
      'report 0',
      'committee 0',
      'correcting 0',
      'accepted 1',
      'in-part 1',
      'denied 0',
      'withdrawn 0',
    ])
    const numbers = async (query: string) => (await table(query)).submissions.map(({ number }) => number)
    expect(await numbers('?state=accepted')).toEqual([second])
    expect(await numbers('?state=in-part')).toEqual([first])
    expect(await numbers('?sort=requestState&order=asc')).toEqual([third, second, first])
  })

  test('has them in the page of what waits, as they are called', async () => {
    const number = await send()
    await move(number, 'received', 'committee')
    const { requests } = (await ask('/api/manage/requests', ines)).body as Inbox
    expect(requests).toMatchObject([{ number, state: { id: 'committee', label: 'En la comisión' } }])
    await move(number, 'committee', 'in-part')
    expect((await ask('/api/manage/requests', ines)).body).toMatchObject({ requests: [] })
  })

  test('downloads them with their name', async () => {
    const number = await send()
    await move(number, 'received', 'in-part')
    expect((await ask(`${manage}.csv`, ines)).body).toContain('Concedida en parte')
    const { submissions } = (await ask(`${manage}.json`, ines)).body as { submissions: unknown[] }
    const state = { id: 'in-part', kind: 'accepted', label: 'Concedida en parte' }
    expect(submissions).toMatchObject([{ state, stateChanges: [{ state }] }])
  })
})

describe('when the form changes them', () => {
  test('the usual one with another name is called so also where it already was', async () => {
    const { requestStates: _states, translations: _texts, ...usual } = form
    await publishAnother(usual)
    const number = await send('es', 2)
    await move(number, 'received', 'accepted')
    expect((await read(number)).request!.state).not.toHaveProperty('label')
    await publishAnother(form, 3)
    expect((await read(number)).request!.state).toMatchObject({ id: 'accepted', label: 'Concedida' })
  })

  test('one that is not there any more is still the one of what was in it', async () => {
    const [done, waiting] = [await send(), await send()]
    await move(done, 'received', 'in-part')
    await move(waiting, 'received', 'report')
    const { requestStates: _states, translations: _texts, ...usual } = form
    await publishAnother(usual)
    const { request } = await read(waiting)
    expect(request!.state).toMatchObject({ id: 'report', label: 'Pendiente de informe' })
    expect(request!.next.map(({ id }) => id)).toEqual(['reviewing', 'correcting', 'denied', 'accepted'])
    expect((await own(done)).state).toMatchObject({ label: 'Concedida en parte' })
    const all = await table()
    expect(totals(all)).toEqual({ report: 1, 'in-part': 1 })
    expect(all.states!.map(({ id }) => id)).not.toContain('committee')
    // And it can go out of it.
    expect(await move(waiting, 'report', 'accepted')).toBe(200)
    expect(totals(await table())).toEqual({ accepted: 1, 'in-part': 1 })
    expect((await table()).states!.map(({ id }) => id)).not.toContain('report')
  })
})

describe('who has sent it', () => {
  test('reads how it is called and what it means, in the language in which it answered', async () => {
    const [inSpanish, inEnglish] = [await send(), await send('en')]
    for (const number of [inSpanish, inEnglish]) await move(number, 'received', 'in-part')
    expect((await own(inSpanish)).state).toMatchObject({
      label: 'Concedida en parte',
      meaning: 'Se paga una parte.',
    })
    expect((await own(inEnglish)).stateChanges![0]).toMatchObject({ label: 'Partly granted' })
    const { submissions } = (await ask('/api/submissions', lorena)).body as OwnSubmissionList
    expect(submissions.map(({ state }) => state!.label)).toEqual(['Partly granted', 'Concedida en parte'])
  })

  test('corrects it, and it goes back to where it was', async () => {
    const until = dayIn('Europe/Madrid', new Date(Date.now() + 3 * 86_400_000))
    const asking = { asked: { why: 'Falta el nombre.' }, until }
    const [reviewed, received] = [await send(), await send()]
    await move(reviewed, 'received', 'committee')
    await move(reviewed, 'committee', 'correcting', asking)
    await move(received, 'received', 'correcting', asking)
    expect((await correct(reviewed, 'El congreso de Oviedo')).status).toBe(200)
    expect((await correct(received, 'El congreso de Vigo')).status).toBe(200)
    expect((await read(reviewed)).request!.state).toMatchObject({ id: 'committee' })
    // It was not in any of them: in the first one.
    expect((await read(received)).request!.state).toMatchObject({ id: 'report' })
  })

  test('withdraws it from any of them, if it is not decided', async () => {
    const [open, done] = [await send(), await send()]
    await move(open, 'received', 'committee')
    await move(done, 'received', 'in-part')
    expect(await withdraw(open)).toBeLessThan(300)
    expect(await withdraw(done)).toBeGreaterThanOrEqual(400)
    expect((await read(open)).request).toMatchObject({
      state: { id: 'withdrawn' },
      next: [{ id: 'report' }, { id: 'committee' }],
    })
    expect(await move(open, 'withdrawn', 'committee')).toBe(200)
  })
})
