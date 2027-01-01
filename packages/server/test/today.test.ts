import { dayIn, type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, onTestFinished, test, vi } from 'vitest'
import { finishAttempt } from '../src/attempts.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { checkToday } from '../src/today.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

// The limits that depend on the day when somebody answers.

const form: Form = {
  ...newForm('Salida'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'leaves', type: 'date', label: '¿Qué día?', min: { today: true, plus: 15 } },
            { id: 'phone', type: 'text', label: 'Teléfono' },
          ],
        },
      ],
    },
  ],
}
const madrid = 'Europe/Madrid'
const inDays = (days: number) => dayIn(madrid, new Date(Date.now() + days * 86_400_000))

test('it is the day of the university, and not the one of the server', () => {
  const at = [new Date('2027-03-10T23:30:00Z')]
  const limit = (timeZone: string) => checkToday(form, { leaves: '2027-01-01' }, timeZone, at).problems[0]
  expect(limit(madrid)).toMatchObject({ code: 'too-early', limit: '2027-03-26' })
  expect(limit('Atlantic/Canary')).toMatchObject({ limit: '2027-03-25' })
})

test('with two moments, any of them is good, and what is wrong is said with the first one', () => {
  const moments = [new Date('2027-03-11T00:20:00+01:00'), new Date('2027-03-10T23:20:00+01:00')]
  expect(checkToday(form, { leaves: '2027-03-25' }, madrid, moments).problems).toEqual([])
  expect(checkToday(form, { leaves: '2027-03-24' }, madrid, moments).problems).toEqual([
    { question: 'leaves', code: 'too-early', limit: '2027-03-26' },
  ])
})

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database)
  await publishForm(database, 'trip', form, await keepPerson(database, ines))
  await set({ needsAccount: true, allowsChanges: true })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})

const ask = async (method: 'PATCH' | 'POST' | 'PUT', url: string, payload: object, account = marcos) => {
  const response = await app.inject({ method, url, payload, headers: await headersOf(database, account) })
  return { status: response.statusCode, body: response.json() }
}
const set = async (payload: object) =>
  expect((await ask('PATCH', '/api/manage/forms/trip', payload, ines)).status).toBe(200)
const send = (leaves: string) =>
  ask('POST', '/api/forms/trip/submissions', {
    version: 1,
    key: randomUUID(),
    answers: { leaves },
    isAnonymous: false,
  })

test('what arrives is checked with the day that it is', async () => {
  // Nobody knows if it is midnight now.
  expect(await send(inDays(13))).toEqual({ status: 422, body: { error: 'invalid_answers' } })
  expect((await send(inDays(16))).status).toBe(201)
})

test('to change it days later, the day is the one when it was sent', async () => {
  const leaves = inDays(16)
  const { number } = (await send(leaves)).body
  await database.query(
    "update submissions set submitted_at = submitted_at - interval '10 days' where number = $1",
    [number],
  )
  const change = (answers: object) => ask('PUT', `/api/submissions/${number}`, { version: 1, answers })
  expect((await change({ leaves: inDays(6), phone: '600 123 456' })).status).toBe(200)
  expect((await change({ leaves: inDays(3) })).status).toBe(422)
})

test('with a time limit, also the day when it was begun', async () => {
  await set({ timeLimit: 60 })
  const started = await ask('POST', '/api/forms/trip/attempts', { isAnonymous: false })
  expect(started.status).toBe(200)
  const { id } = started.body
  const [early, right] = [inDays(14), inDays(15)]
  // It is sent the next day.
  vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 86_400_000 })
  onTestFinished(() => void vi.useRealTimers())
  const finish = (leaves: string) => finishAttempt(database, id, { answers: { leaves }, sendsEmail: false })
  expect(await finish(early)).toEqual({ refused: 'invalid_answers' })
  expect(await finish(right)).toHaveProperty('receipt')
})
