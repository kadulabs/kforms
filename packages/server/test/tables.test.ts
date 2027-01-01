import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const form: Form = {
  ...newForm('Gastos de un viaje'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            {
              id: 'costs',
              type: 'table',
              label: 'Gastos',
              required: true,
              maxRows: 3,
              columns: [
                { id: 'what', type: 'text', label: 'Concepto', required: true },
                { id: 'day', type: 'date', label: 'Fecha' },
                { id: 'amount', type: 'number', label: 'Importe', decimals: 2, unit: '€', min: 0 },
              ],
            },
          ],
        },
      ],
    },
  ],
}
const train = { what: 'Tren', day: '2026-11-20', amount: 45.5 }

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database)
  await publishForm(database, 'costs', form, await keepPerson(database, ines))
  await ask('PATCH', '/api/manage/forms/costs', { needsAccount: true, allowsChanges: true }, ines)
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
const send = (costs: unknown) =>
  ask('POST', '/api/forms/costs/submissions', {
    version: 1,
    key: randomUUID(),
    answers: { costs },
    isAnonymous: false,
  })
const received = async (number: string) =>
  (await ask('GET', `/api/manage/forms/costs/submissions/${number}`, undefined, ines)).body.answers

test('what is blank is not kept, and what is wrong is not received', async () => {
  const sent = await send([{}, train, { what: ' ' }, { what: 'Hotel' }])
  expect(sent.status).toBe(201)
  expect(await received(sent.body.number)).toEqual({ costs: [train, { what: 'Hotel' }] })

  // Something missing in a row, a number out of its limits, too many of them, none, and what is not a table.
  const wrong = [
    [train, { amount: 3 }],
    [train, { what: 'Hotel', amount: -3 }],
    [train, train, train, train],
    [{}],
    'Tren',
    [{ ...train, other: 'x' }],
  ]
  expect((await Promise.all(wrong.map(send))).map(({ status }) => status)).toEqual(wrong.map(() => 422))
})

test('it is changed as any other answer, and it is downloaded in one cell', async () => {
  const { number } = (await send([train])).body
  const answers = { costs: [train, { what: 'Hotel', amount: 1200 }] }
  const changed = await ask('PUT', `/api/submissions/${number}`, { version: 1, answers })
  expect(changed.status).toBe(200)
  expect(await received(number)).toEqual(answers)

  const file = await app.inject({
    url: '/api/manage/forms/costs/submissions.csv?order=asc',
    headers: await headersOf(database, ines),
  })
  const rows = file.body.trim().split('\r\n')
  expect(rows[0]).toMatch(/,Gastos$/)
  expect(rows.at(-1)).toContain(
    '"Concepto: Tren · Fecha: 20/11/2026 · Importe: 45,50\u00a0€; Concepto: Hotel · Importe: 1200\u00a0€"',
  )
})
