import type { Inbox, ManagedFormList, Receipt, Session, StateMove } from '@kaduforms/api'
import { dayIn, type Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { readInbox } from '../src/inbox.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

// What waits for somebody in all its forms. Inés has created them, Marcos can see one, and Lorena sends the requests.

const aForm = (title: string, more: Partial<Form> = { request: true }): Form => ({
  schemaVersion: 1,
  language: 'es',
  title,
  ...more,
  pages: [
    {
      id: 'room',
      title: '',
      blocks: [{ id: 'what', questions: [{ id: 'why', type: 'text', label: 'Para qué' }] }],
    },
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
  const owner = await keepPerson(database, ines)
  await publishForm(database, 'room', aForm('Reserva de una sala'), owner)
  await publishForm(database, 'loan', aForm('Préstamo de un portátil'), owner)
  await publishForm(database, 'survey', aForm('Encuesta', {}), owner)
  await database.query('update forms set needs_account = true')
  await database.query(`insert into form_members select id, $1, 'viewer' from forms where slug = 'room'`, [
    await keepPerson(database, marcos),
  ])
})

type Method = 'GET' | 'PUT' | 'POST'
const ask = async (url: string, account: typeof marcos, method: Method = 'GET', payload?: object) => {
  const headers = await headersOf(database, account)
  const response = await app.inject({ url, method, headers, ...(payload && { payload }) })
  return { status: response.statusCode, body: response.json() as unknown }
}
const send = async (slug: string, isAnonymous = false) => {
  const payload = { version: 1, key: randomUUID(), answers: { why: 'Un examen' }, isAnonymous }
  const { status, body } = await ask(`/api/forms/${slug}/submissions`, lorena, 'POST', payload)
  expect(status).toBe(201)
  return (body as Receipt).number
}
const move = async (slug: string, number: string, moved: Partial<StateMove>, account = ines) => {
  const url = `/api/manage/forms/${slug}/submissions/${number}/state`
  expect((await ask(url, account, 'PUT', { from: 'received', ...moved })).status).toBe(200)
}
const askToCorrect = (slug: string, number: string) =>
  move(slug, number, {
    state: 'correcting',
    asked: { why: 'Explícalo un poco más.' },
    until: dayIn('Europe/Madrid', new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)),
    isTold: true,
  })
const inbox = async (account = ines, query = '') => {
  const { status, body } = await ask(`/api/manage/requests${query}`, account)
  expect(status).toBe(200)
  return body as Inbox
}
const numbersOf = ({ requests }: Inbox) => requests.map(({ number }) => number)
const countOf = async (account = ines) => ((await ask('/api/session', account)).body as Session).requests
const formsOf = async (account = ines) =>
  ((await ask('/api/manage/forms', account)).body as ManagedFormList).forms

describe('what waits for somebody', () => {
  test('is together, from what arrived first, whatever its form is', async () => {
    const numbers = [await send('room'), await send('loan'), await send('room')]
    await send('survey')
    const found = await inbox()
    expect(numbersOf(found)).toEqual(numbers)
    expect(found.requests[1]).toEqual({
      number: numbers[1],
      slug: 'loan',
      title: 'Préstamo de un portátil',
      submittedAt: expect.any(String),
      state: { id: 'received', kind: 'received', phase: 'open' },
      person: 'Lorena Pastor',
    })
    expect(found.forms).toEqual([
      { slug: 'loan', title: 'Préstamo de un portátil', toReview: 1, waiting: 0 },
      { slug: 'room', title: 'Reserva de una sala', toReview: 2, waiting: 0 },
    ])
    expect(await countOf()).toBe(3)
  })

  test('is only what each one can see', async () => {
    const number = await send('room')
    await send('loan')
    expect(numbersOf(await inbox(marcos))).toEqual([number])
    expect(await countOf(marcos)).toBe(1)
    expect(await inbox(lorena)).toEqual({ forms: [], doubts: [], requests: [], page: 1, pageSize: 50 })
    expect(await countOf(lorena)).toBeUndefined()
    expect((await app.inject('/api/manage/requests')).statusCode).toBe(401)
  })

  test('can be seen of only one form', async () => {
    const number = await send('room')
    await send('loan')
    const found = await inbox(ines, '?form=room')
    expect(found).toMatchObject({ form: 'room', forms: [{ slug: 'loan' }, { slug: 'room' }] })
    expect(numbersOf(found)).toEqual([number])
    // One that it cannot see is as if it was not said.
    const another = await inbox(marcos, '?form=loan')
    expect(another).not.toHaveProperty('form')
    expect(numbersOf(another)).toEqual([number])
  })

  test('says who has begun with it, and does not have what is decided', async () => {
    const [mine, others, accepted, denied] = [
      await send('room'),
      await send('room'),
      await send('room'),
      await send('room'),
    ]
    await move('room', mine, { state: 'reviewing' })
    await move('room', others, { state: 'reviewing' }, marcos)
    await move('room', accepted, { state: 'accepted' })
    await move('room', denied, { state: 'denied', message: 'No hay sitio.', isTold: true })
    expect((await inbox()).requests).toMatchObject([
      { number: mine, state: { id: 'reviewing' }, by: { isYou: true } },
      { number: others, state: { id: 'reviewing' }, by: { name: 'Marcos Vidal' } },
    ])
    expect(await countOf()).toBe(2)
  })

  test('does not have what its person has to correct, until it does it or the time ends', async () => {
    const [corrected, late] = [await send('room'), await send('room')]
    await askToCorrect('room', corrected)
    await askToCorrect('room', late)
    expect(await inbox()).toMatchObject({ requests: [], forms: [{}, { toReview: 0, waiting: 2 }] })
    expect(await countOf()).toBe(0)

    const payload = { version: 1, answers: { why: 'Un examen de Química' } }
    expect((await ask(`/api/submissions/${corrected}`, lorena, 'PUT', payload)).status).toBe(200)
    await database.query(
      `update submissions set correct_until = now() - interval '1 minute' where number = $1`,
      [late],
    )
    const { requests, forms } = await inbox()
    expect(forms[1]).toMatchObject({ toReview: 2, waiting: 0 })
    expect(requests).toMatchObject([
      { number: corrected, state: { id: 'reviewing' }, isCorrected: true },
      { number: late, state: { id: 'correcting' }, isLate: true },
    ])
    expect(requests[0]).not.toHaveProperty('by')
    expect(requests[1]).not.toHaveProperty('by')
  })

  test('does not say who has sent what is anonymous', async () => {
    await database.query('update forms set is_anonymous = true')
    await send('room', true)
    expect((await inbox()).requests[0]).not.toHaveProperty('person')
  })

  test.each([
    ['in the trash', 'trashed_at = now()'],
    ['whose submissions nobody can see', 'stopped_at = now(), hides_submissions = true'],
  ])('does not have the ones of a form %s', async (_what, change) => {
    await send('room')
    await database.query(`update forms set ${change} where slug = 'room'`)
    expect(await inbox()).toMatchObject({ requests: [], forms: [{ slug: 'loan' }] })
    expect(await countOf()).toBe(0)
  })

  test('comes in pages, and after the last one there is nothing', async () => {
    const numbers = [await send('room'), await send('room'), await send('loan')]
    const person = await keepPerson(database, ines)
    expect(numbersOf(await readInbox(database, person, {}, 2))).toEqual(numbers.slice(0, 2))
    const last = await readInbox(database, person, { page: 2 }, 2)
    expect(numbersOf(last)).toEqual(numbers.slice(2))
    // Somebody may have reviewed what there was in it.
    expect(await readInbox(database, person, { page: 7 }, 2)).toEqual(last)
  })
})

test('the list of forms says how many wait in each one', async () => {
  await send('room')
  await move('room', await send('room'), { state: 'accepted' })
  await send('survey')
  const totals = Object.fromEntries((await formsOf()).map(({ slug, toReview }) => [slug, toReview]))
  expect(totals).toEqual({ room: 1, loan: 0, survey: undefined })
  await database.query(`update forms set stopped_at = now(), hides_submissions = true where slug = 'room'`)
  expect((await formsOf()).find(({ slug }) => slug === 'room')).not.toHaveProperty('toReview')
})
