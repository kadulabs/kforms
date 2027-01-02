import type { Progress, Results } from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { submit } from '../src/submissions.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

// How a form goes. Here the 4th of January of 2027 is a Monday, and it is read on Wednesday the 20th.

const options = [
  { id: 'law', label: 'Derecho' },
  { id: 'arts', label: 'Bellas Artes' },
]
const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Cambio de grupo',
  request: true,
  pages: [
    {
      id: 'change',
      title: '',
      blocks: [{ id: 'what', questions: [{ id: 'faculty', type: 'choice', label: 'Facultad', options }] }],
    },
  ],
}
const withoutStates: Form = { ...form, request: false }
const withItsOwn: Form = {
  ...form,
  requestStates: [
    { id: 'committee', kind: 'reviewing', label: 'En la comisión' },
    { id: 'accepted', kind: 'accepted', label: 'Concedida' },
    { id: 'in-part', kind: 'accepted', label: 'Concedida en parte' },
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
})

const publish = async (next: Form) => publishForm(database, 'change', next, await keepPerson(database, ines))

/** It returns its number. */
async function arrive(at: string, option = 'law'): Promise<string> {
  const answers = { faculty: { option } }
  const result = await submit(database, 'change', { version: 1, key: randomUUID(), answers })
  if ('refused' in result) throw new Error(result.refused)
  const { number } = result.receipt
  await database.query('update submissions set submitted_at = $2 where number = $1', [number, at])
  return number
}

/** Each move, with the state and when. The last one is the one that stays. */
async function move(number: string, ...moves: [state: string, at: string, own?: string][]) {
  for (const [state, at, own] of moves) {
    // oxlint-disable-next-line no-await-in-loop -- One after another, as they happen.
    await database.query(
      `with moved as (
        update submissions set state = $2, own_state = $4 where number = $1 returning id
      ) insert into state_changes (submission_id, state, own_state, changed_at, is_told)
      select id, $2, $4, $3, true from moved`,
      [number, state, at, own],
    )
  }
}

const results = async (query = '', account = ines) => {
  const headers = await headersOf(database, account)
  return (await app.inject({ url: `/api/manage/forms/change/results${query}`, headers })).json() as Results
}
const progress = async (account = ines) => (await results('', account)).progress as Progress
const requests = async (account = ines) => (await progress(account)).requests!

describe('when what a form receives arrives', () => {
  test('each day, in the time zone of the installation, and nothing of states if they are not requests', async () => {
    await publish(withoutStates)
    expect((await results()).progress).toBeUndefined()
    await arrive('2027-01-04T22:59:00Z')
    // In Madrid it is already Tuesday.
    await arrive('2027-01-04T23:01:00Z')
    await arrive('2027-01-07T10:00:00Z')
    const { arrivals, ...rest } = await progress()
    expect(rest).toEqual({})
    expect(arrivals).toMatchObject({ min: '2027-01-04', max: '2027-01-07', unit: 'day' })
    expect(arrivals.groups.map(({ count }) => count)).toEqual([1, 1, 0, 1])
  })
})

describe('how the requests go', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-20T10:00:00Z') })
    return () => vi.useRealTimers()
  })

  test('in which state they are, and for how long the first one has waited', async () => {
    await publish(form)
    await arrive('2027-01-14T10:00:00Z')
    await move(await arrive('2027-01-15T10:00:00Z'), ['reviewing', '2027-01-18T10:00:00Z'])
    await move(await arrive('2027-01-04T10:00:00Z'), ['correcting', '2027-01-05T10:00:00Z'])
    await move(await arrive('2027-01-04T10:00:00Z'), ['withdrawn', '2027-01-05T10:00:00Z'])
    expect(await requests()).toEqual({
      states: [
        { id: 'received', kind: 'received', count: 1 },
        { id: 'reviewing', kind: 'reviewing', count: 1 },
        { id: 'correcting', kind: 'correcting', count: 1 },
        { id: 'withdrawn', kind: 'withdrawn', count: 1 },
      ],
      // What who has sent it has to correct waits for somebody else.
      toReview: 2,
      waiting: 4,
    })
  })

  test('how many days of work they take, until the last time that they were resolved', async () => {
    await publish(form)
    await move(await arrive('2027-01-04T10:00:00Z'), ['accepted', '2027-01-04T12:00:00Z'])
    await move(
      await arrive('2027-01-05T10:00:00Z'),
      ['denied', '2027-01-06T10:00:00Z'],
      ['reviewing', '2027-01-07T10:00:00Z'],
      ['accepted', '2027-01-12T10:00:00Z'],
    )
    // It was resolved, but it is not any more.
    await move(
      await arrive('2027-01-05T10:00:00Z'),
      ['accepted', '2027-01-06T10:00:00Z'],
      ['reviewing', '2027-01-07T10:00:00Z'],
    )
    const { arrivals, requests: going } = await progress()
    expect(going!.toReview).toBe(1)
    expect(going!.resolved).toMatchObject({ total: 2, days: { min: 0, max: 5, average: 2.5 } })
    // Until the day on which the last one was resolved, and not only until the last one that arrived.
    expect(arrivals).toMatchObject({ min: '2027-01-04', max: '2027-01-12' })
    expect(arrivals.groups.map(({ count }) => count)).toEqual([1, 2, 0, 0, 0, 0, 0, 0, 0])
    expect(going!.resolved!.groups).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 1])
  })

  test('with the states that the form has', async () => {
    await publish(withItsOwn)
    await arrive('2027-01-05T10:00:00Z')
    await move(await arrive('2027-01-05T10:00:00Z'), ['accepted', '2027-01-06T10:00:00Z', 'in-part'])
    const { states, resolved } = await requests()
    expect(states).toEqual([
      { id: 'received', kind: 'received', count: 1 },
      { id: 'in-part', kind: 'accepted', label: 'Concedida en parte', count: 1 },
    ])
    expect(resolved!.total).toBe(1)
  })

  test('of each group, in which state they are and how long they take', async () => {
    await publish(withItsOwn)
    await arrive('2027-01-05T10:00:00Z')
    await move(await arrive('2027-01-05T10:00:00Z'), ['accepted', '2027-01-07T10:00:00Z', 'in-part'])
    await move(await arrive('2027-01-05T10:00:00Z', 'arts'), ['accepted', '2027-01-06T10:00:00Z', 'in-part'])
    const { compared, resolved } = (await results('?by=faculty')).progress!.requests!
    expect(compared).toEqual({
      options: [
        { id: 'received', label: 'Recibida' },
        { id: 'in-part', label: 'Concedida en parte' },
      ],
      groups: [
        { id: 'law', label: 'Derecho', count: 2, counts: [1, 1] },
        { id: 'arts', label: 'Bellas Artes', count: 1, counts: [0, 1] },
      ],
    })
    expect(resolved!.compared!.groups).toMatchObject([{ average: 2 }, { average: 1 }])
  })

  test('only of the ones that who looks sees', async () => {
    await publish(form)
    await move(await arrive('2027-01-05T10:00:00Z', 'arts'), ['denied', '2027-01-06T10:00:00Z'])
    await arrive('2027-01-19T10:00:00Z')
    await keepPerson(database, marcos)
    const part = { question: 'faculty', options: ['law'] }
    const added = await app.inject({
      url: '/api/manage/forms/change/members',
      method: 'POST',
      headers: await headersOf(database, ines),
      payload: { email: marcos.email, role: 'partial', part },
    })
    expect(added.statusCode).toBe(200)
    expect(await requests()).toMatchObject({ toReview: 1, resolved: { total: 1 } })
    expect(await requests(marcos)).toEqual({
      states: [{ id: 'received', kind: 'received', count: 1 }],
      toReview: 1,
      waiting: 1,
    })
  })
})

describe('how the requests of some days go', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-20T10:00:00Z') })
    return () => vi.useRealTimers()
  })

  test('the ones that arrived on them, and apart the ones that were resolved on them', async () => {
    await publish(form)
    // It arrived before, but it has been work of these days.
    await move(await arrive('2026-12-30T10:00:00Z'), ['accepted', '2027-01-05T10:00:00Z'])
    await move(await arrive('2026-12-30T10:00:00Z', 'arts'), ['accepted', '2027-01-05T10:00:00Z'])
    await move(await arrive('2027-01-05T10:00:00Z'), ['accepted', '2027-01-15T10:00:00Z'])
    await arrive('2027-01-06T10:00:00Z')
    await arrive('2027-01-12T10:00:00Z')
    const { total, all, progress: going } = await results('?from=2027-01-04&to=2027-01-08')
    expect({ total, all }).toEqual({ total: 2, all: 5 })
    expect(going!.arrivals.groups.map(({ count }) => count)).toEqual([1, 1])
    expect(going!.requests).toMatchObject({
      states: [
        { id: 'received', count: 1 },
        { id: 'accepted', count: 1 },
      ],
      toReview: 1,
      waiting: 10,
      resolved: { total: 2, groups: [2, 0], days: { average: 4 } },
    })
    const { requests: ofArts } = (await results('?from=2027-01-04&to=2027-01-08&only=faculty.arts')).progress!
    expect(ofArts).toMatchObject({ states: [], toReview: 0, resolved: { total: 1 } })
    expect((await results('?from=2027-01-18')).progress).toBeUndefined()
  })
})
