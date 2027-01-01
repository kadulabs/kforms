import { dayIn, type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

// What is calculated is calculated here again: what the browser says that comes out does not count.

const form: Form = {
  ...newForm('Ayuda para un viaje'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'nights', type: 'number', label: '¿Cuántas noches?' },
            {
              id: 'total',
              type: 'number',
              label: 'Importe',
              unit: '€',
              decimals: 2,
              max: 600,
              calculation: { formula: '{nights} * 60.5' },
            },
            {
              id: 'why',
              type: 'text',
              label: '¿Por qué tantas?',
              required: true,
              showIf: { question: 'total', min: 300 },
            },
            {
              id: 'until',
              type: 'date',
              label: 'Se justifica antes del',
              calculation: { formula: 'addDays(today(), 30)' },
            },
          ],
        },
      ],
    },
  ],
}
const inDays = (days: number) => dayIn('Europe/Madrid', new Date(Date.now() + days * 86_400_000))

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database)
  await publishForm(database, 'trip', form, await keepPerson(database, ines))
  await ask('PATCH', '/api/manage/forms/trip', { needsAccount: true, allowsChanges: true }, ines)
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})

async function ask(
  method: 'PATCH' | 'POST' | 'PUT' | 'GET',
  url: string,
  payload?: object,
  account = marcos,
) {
  const headers = await headersOf(database, account)
  const response = await app.inject({ method, url, headers, ...(payload && { payload }) })
  return { status: response.statusCode, body: response.json() }
}
const send = (answers: object) =>
  ask('POST', '/api/forms/trip/submissions', { version: 1, key: randomUUID(), answers, isAnonymous: false })
const received = async (number: string) =>
  (await ask('GET', `/api/manage/forms/trip/submissions/${number}`, undefined, ines)).body.answers

test('what comes out is what counts, and not what is sent', async () => {
  const sent = await send({ nights: 3, total: 1, until: '2020-01-01' })
  expect(sent.status).toBe(201)
  expect(await received(sent.body.number)).toEqual({ nights: 3, total: 181.5, until: inDays(30) })
  // Blank, with nothing to calculate with.
  expect(await received((await send({ total: 1000 })).body.number)).toEqual({ until: inDays(30) })
})

test('its limits and the conditions that depend on it, with what comes out', async () => {
  expect((await send({ nights: 5, total: 60.5 })).status).toBe(422)
  const sent = await send({ nights: 5, why: 'El congreso dura cinco días' })
  expect(await received(sent.body.number)).toMatchObject({ total: 302.5 })
  expect((await send({ nights: 10, why: 'Me quedo unos días más' })).status).toBe(422)
})

test('when it is changed it comes out again, with the day when it was sent', async () => {
  const { number } = (await send({ nights: 1 })).body
  await database.query(
    `update submissions set submitted_at = submitted_at - interval '10 days' where number = $1`,
    [number],
  )
  const changed = await ask('PUT', `/api/submissions/${number}`, { version: 1, answers: { nights: 2 } })
  expect(changed.status).toBe(200)
  expect(await received(number)).toEqual({ nights: 2, total: 121, until: inDays(20) })
})
