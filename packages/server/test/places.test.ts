import { type Form, newForm, type Question, questionsOf } from '@kaduforms/core'
import type { FormSettings } from '@kaduforms/api'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

/** Such as `clay:2 photo:1 talk`. */
const optionsOf = (written: string) =>
  written.split(' ').map((each) => {
    const [id = '', places] = each.split(':')
    return { id, label: id.toUpperCase(), ...(places !== undefined && { places: Number(places) }) }
  })
/** The workshops of an open day. */
const openDay = (
  workshops: string,
  { visits = 'library lab', ...more }: { visits?: string; request?: true } = {},
) =>
  ({
    ...newForm('Talleres'),
    ...more,
    pages: [
      {
        id: 'page',
        title: '',
        blocks: [
          {
            id: 'block',
            questions: [
              {
                id: 'workshop',
                type: 'choice',
                label: 'Taller',
                required: true,
                options: optionsOf(workshops),
              },
              { id: 'visits', type: 'choices', label: 'Visitas', options: optionsOf(visits) },
              { id: 'notes', type: 'text', label: 'Algo más' },
            ],
          },
        ],
      },
    ],
  }) as Form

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

type Account = typeof marcos
const ask = async (
  url: string,
  {
    account,
    method = 'GET',
    payload,
  }: { account?: Account | undefined; method?: string; payload?: object } = {},
) => {
  const response = await app.inject({
    url,
    method: method as 'GET',
    ...(account && { headers: await headersOf(database, account) }),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.json() }
}
const publish = async (form: Form, settings?: FormSettings) => {
  const version = await publishForm(database, 'day', form, await keepPerson(database, ines))
  if (settings)
    expect(
      (await ask('/api/manage/forms/day', { account: ines, method: 'PATCH', payload: settings })).status,
    ).toBe(200)
  return version
}
interface Sending {
  account?: Account
  version?: number
  key?: string
  visits?: string[]
}
const send = (workshop: string, { account, version = 1, key = randomUUID(), visits }: Sending = {}) =>
  ask('/api/forms/day/submissions', {
    account,
    method: 'POST',
    payload: {
      version,
      key,
      answers: {
        workshop: { option: workshop },
        ...(visits && { visits: visits.map((option) => ({ option })) }),
      },
      isAnonymous: false,
    },
  })
/** Such as `clay:2 photo:1 talk`, as it arrives to who is going to answer. */
const written = (form: Form, question = 'workshop') => {
  const { options } = questionsOf(form.pages).find(({ id }) => id === question) as Extract<
    Question,
    { type: 'choice' }
  >
  return options.map(({ id, places }) => (places === undefined ? id : `${id}:${places}`)).join(' ')
}
const left = async (question?: string) => written((await ask('/api/forms/day')).body.form, question)
const full = { status: 409, body: { error: 'full' } }
const kept = async () => (await database.query('select from submissions')).rowCount

/** Of who has sent it. */
const change = (number: string, workshop: string, version = 1) =>
  ask(`/api/submissions/${number}`, {
    account: marcos,
    method: 'PUT',
    payload: { version, answers: { workshop: { option: workshop } } },
  })
const offeredToChange = async (number: string) =>
  written((await ask(`/api/submissions/${number}/change`, { account: marcos })).body.form)
const sendOne = async (workshop = 'clay') => (await send(workshop, { account: marcos })).body.number as string
const offeredToMarcos = async () => written((await ask('/api/forms/day', { account: marcos })).body.form)
const manage = (number: string, what: string, payload: object) =>
  ask(`/api/manage/forms/day/submissions/${number}/${what}`, { account: ines, method: 'PUT', payload })
const start = async () =>
  (await ask('/api/forms/day/attempts', { method: 'POST', payload: {} })) as {
    status: number
    body: { id: string; form: Form; error?: string }
  }
const finish = (id: string, workshop: string) =>
  ask(`/api/attempts/${id}/finish`, {
    method: 'POST',
    payload: { answers: { workshop: { option: workshop } } },
  })

describe('each option', () => {
  test('says how many are left, and nobody else can choose the one that is full', async () => {
    await publish(openDay('clay:2 photo:1 talk', { visits: 'library:2 lab:1' }))
    expect(await left()).toBe('clay:2 photo:1 talk')
    expect((await send('photo', { visits: ['library', 'lab'] })).status).toBe(201)
    expect([await left(), await left('visits')]).toEqual(['clay:2 photo:0 talk', 'library:1 lab:0'])
    expect(await send('photo')).toEqual(full)
    expect(await send('clay', { visits: ['library', 'lab'] })).toEqual(full)
    expect((await send('clay', { visits: ['library'] })).status).toBe(201)
    expect(
      (await Promise.all([send('talk'), send('talk'), send('talk')])).map(({ status }) => status),
    ).toEqual([201, 201, 201])
    expect([await left(), await left('visits')]).toEqual(['clay:1 photo:0 talk', 'library:0 lab:0'])
  })

  test('the last place is only for one, also if several arrive at the same time', async () => {
    await publish(openDay('clay:3 talk'))
    const all = await Promise.all(Array.from({ length: 12 }, () => send('clay')))
    expect(all.map(({ status }) => status).toSorted()).toEqual([...Array(3).fill(201), ...Array(9).fill(409)])
    expect(await kept()).toBe(3)
  })

  test('to send the same thing again is not another place', async () => {
    await publish(openDay('clay:1 talk'))
    const key = randomUUID()
    const first = await send('clay', { key })
    expect(await send('clay', { key })).toEqual({ status: 200, body: first.body })
    expect(await kept()).toBe(1)
  })

  test('what is removed leaves its place free', async () => {
    await publish(openDay('clay:1 talk'))
    const { body } = await send('clay')
    await database.query('delete from submissions where number = $1', [body.number])
    expect((await send('clay')).status).toBe(201)
  })
})

describe('when another version is published', () => {
  test('its limits are the ones that count, also for who had the one of before open', async () => {
    await publish(openDay('clay:1 photo'))
    await send('clay')
    await publish(openDay('clay:2 photo:1'))
    expect(await left()).toBe('clay:1 photo:1')
    expect((await send('clay')).status).toBe(201)
    expect((await send('photo')).status).toBe(201)
    expect(await send('photo')).toEqual(full)
  })

  test('with fewer than the ones that are taken, nothing is left', async () => {
    await publish(openDay('clay:3 talk'))
    await send('clay')
    await send('clay')
    await publish(openDay('clay:1 talk'))
    expect(await left()).toBe('clay:0 talk')
    await publish(openDay('clay talk'))
    expect(await left()).toBe('clay talk')
  })
})

describe('a form where nothing is left', () => {
  test('says so, without its questions', async () => {
    await publish(openDay('clay:1'))
    await send('clay')
    const { status, body } = await ask('/api/forms/day')
    expect([status, body.reason, body.title]).toEqual([200, 'full', 'Talleres'])
    expect(body).not.toHaveProperty('form')
  })

  test('not if what is full can be left blank', async () => {
    await publish(openDay('clay talk', { visits: 'lab:1' }))
    await send('talk', { visits: ['lab'] })
    expect(await left('visits')).toBe('lab:0')
  })

  test('who cannot send another one is told that first', async () => {
    await publish(openDay('clay:1'), { needsAccount: true, isOnce: true })
    await send('clay', { account: marcos })
    expect((await ask('/api/forms/day', { account: marcos })).body.reason).toBe('already_answered')
    expect((await ask('/api/forms/day', { account: lorena })).body.reason).toBe('full')
    expect((await ask('/api/forms/day')).body.reason).toBe('not_signed_in')
    expect(await send('clay', { account: marcos })).toEqual({
      status: 409,
      body: { error: 'already_answered' },
    })
  })
})

describe('who changes what it sent', () => {
  const settings = { needsAccount: true, allowsChanges: true }

  test('keeps its place, and can go to another one that has room', async () => {
    await publish(openDay('clay:1 photo:1 talk'), settings)
    const { number } = (await send('clay', { account: marcos })).body
    await send('photo', { account: lorena })
    expect(await offeredToChange(number)).toBe('clay:1 photo:0 talk')
    expect((await change(number, 'clay')).status).toBe(200)
    expect(await change(number, 'photo')).toEqual(full)
    expect((await change(number, 'talk')).status).toBe(200)
    expect((await send('clay', { account: lorena })).status).toBe(201)
    expect(await change(number, 'clay')).toEqual(full)
  })

  test('does not lose it if there are now fewer', async () => {
    await publish(openDay('clay:2 talk'), settings)
    const { number } = (await send('clay', { account: marcos })).body
    await send('clay', { account: lorena })
    await publish(openDay('clay:1 talk'))
    expect(await offeredToChange(number)).toBe('clay:1 talk')
    expect((await change(number, 'clay', 2)).status).toBe(200)
  })
})

describe('of a request', () => {
  beforeEach(() => publish(openDay('clay:1 talk', { request: true }), { needsAccount: true }))

  test('the one that is denied leaves its place free', async () => {
    const number = await sendOne()
    expect(await offeredToMarcos()).toBe('clay:0 talk')
    const denied = { from: 'received', state: 'denied', message: 'No cumple los requisitos.' }
    expect((await manage(number, 'state', denied)).status).toBe(200)
    expect(await offeredToMarcos()).toBe('clay:1 talk')
  })

  test('and the one that is withdrawn too', async () => {
    const number = await sendOne()
    await ask(`/api/submissions/${number}/withdrawal`, { account: marcos, method: 'PUT', payload: {} })
    expect(await offeredToMarcos()).toBe('clay:1 talk')
  })

  test('who reviews it can put somebody where there is no place', async () => {
    await sendOne()
    const number = await sendOne('talk')
    const payload = { answers: { workshop: { option: 'clay' } }, reason: 'Ha llamado por teléfono.' }
    expect((await manage(number, 'answers', payload)).status).toBe(200)
    expect(await offeredToMarcos()).toBe('clay:0 talk')
  })
})

describe('with a time limit', () => {
  test('the place is taken when it is sent, and not when it is begun', async () => {
    await publish(openDay('clay:1 talk'), { timeLimit: 10 })
    const [one, other] = [await start(), await start()]
    expect(written(other.body.form)).toBe('clay:1 talk')
    expect((await finish(one.body.id, 'clay')).status).toBe(200)
    expect(written((await ask(`/api/attempts/${other.body.id}`)).body.form)).toBe('clay:0 talk')
    expect(await finish(other.body.id, 'clay')).toEqual(full)
    expect((await finish(other.body.id, 'talk')).status).toBe(200)
  })

  test('if the time is over, it is sent without what has no place', async () => {
    await publish(openDay('clay:1 talk'), { timeLimit: 10 })
    const [one, other] = [await start(), await start()]
    await finish(one.body.id, 'clay')
    await database.query(`update attempts set started_at = started_at - interval '601 seconds'`)
    const { status, body } = await finish(other.body.id, 'clay')
    expect([status, body.answers]).toEqual([200, {}])
  })

  test('when nothing is left it cannot be begun', async () => {
    await publish(openDay('clay:1'), { timeLimit: 10 })
    await finish((await start()).body.id, 'clay')
    expect((await ask('/api/forms/day')).body.reason).toBe('full')
    expect(await start()).toEqual(full)
  })
})

test('who sees what has been sent knows how many are left', async () => {
  await publish(openDay('clay:2 talk'))
  await send('clay')
  const { body } = await ask('/api/manage/forms/day/results', { account: ines })
  expect(body.questions.map(({ id, left: free }: { id: string; left?: object }) => [id, free])).toEqual([
    ['workshop', { clay: 1 }],
    ['visits', undefined],
    ['notes', undefined],
  ])
  // Who only sees some of them would know how many the others are.
  const part = { question: 'workshop', options: ['clay'] }
  const payload = { email: marcos.email, role: 'partial', part }
  expect(
    (await ask('/api/manage/forms/day/members', { account: ines, method: 'POST', payload })).status,
  ).toBe(200)
  const { body: seen } = await ask('/api/manage/forms/day/results', { account: marcos })
  expect(seen.total).toBe(1)
  expect(seen.questions[0]).not.toHaveProperty('left')
})
