import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { readSheets } from './read-sheets.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

// The same hours each week, whose dates come out by themselves.

const formWith = (daysOff: object[], min: unknown = '2027-02-01'): Form => ({
  ...newForm('Aula para un curso'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'hours', type: 'schedule', label: 'Días y horas', required: true, min, daysOff } as never,
          ],
        },
      ],
    },
  ],
})
const easter = { id: 'easter', label: 'Semana Santa', from: '2027-03-22', to: '2027-03-29' }
const tuesdays = {
  from: '2027-03-15',
  to: '2027-04-04',
  slots: [
    { day: 2, start: '16:00', end: '17:30' },
    { day: 2, start: '9:00', end: '11:00' },
  ],
}
const kept = { ...tuesdays, slots: [{ day: 2, start: '09:00', end: '11:00' }, tuesdays.slots[0]] }

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database)
  await publishForm(database, 'rooms', formWith([easter]), await keepPerson(database, ines))
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})

const send = async (hours: unknown, slug = 'rooms', version = 1) => {
  const payload = { version, key: randomUUID(), answers: { hours }, isAnonymous: false }
  const headers = await headersOf(database, marcos)
  const response = await app.inject({
    method: 'POST',
    url: `/api/forms/${slug}/submissions`,
    headers,
    payload,
  })
  return { status: response.statusCode, body: response.json() }
}
const askAsInes = async (url: string) =>
  app.inject({ url: `/api/manage/forms/${url}`, headers: await headersOf(database, ines) })

test('it is kept in order, and what does not give any date is not received', async () => {
  const sent = await send(tuesdays)
  expect(sent.status).toBe(201)
  const received = await askAsInes(`rooms/submissions/${sent.body.number}`)
  expect(received.json().answers).toEqual({ hours: kept })

  const wrong = [
    undefined,
    'Los martes',
    { ...tuesdays, slots: [] },
    { ...tuesdays, from: '2027-01-15' },
    { ...tuesdays, to: '2027-03-01' },
    { ...tuesdays, to: '2029-03-01' },
    { ...tuesdays, slots: [{ day: 8, start: '09:00', end: '11:00' }] },
    { ...tuesdays, slots: [{ day: 2, start: '11:00', end: '09:00' }] },
    { ...tuesdays, slots: [...tuesdays.slots, { day: 2, start: '10:00', end: '12:00' }] },
    // All of it is in a day off.
    { ...tuesdays, from: '2027-03-22', to: '2027-03-28' },
  ]
  expect((await Promise.all(wrong.map((each) => send(each)))).map(({ status }) => status)).toEqual(
    wrong.map(() => 422),
  )
})

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)
test('it can begin some days after the one when it is sent', async () => {
  const weekly = (from: string) => ({
    from,
    to: inDays(60),
    slots: [{ day: 3, start: '09:00', end: '11:00' }],
  })
  await publishForm(
    database,
    'later',
    formWith([], { today: true, plus: 15 }),
    await keepPerson(database, ines),
  )
  expect((await send(weekly(inDays(3)), 'later')).status).toBe(422)
  expect((await send(weekly(inDays(20)), 'later')).status).toBe(201)
})

test('in a spreadsheet its dates have their own sheet, with the days off of the version that was read', async () => {
  const person = await keepPerson(database, ines)
  await publishForm(database, 'courses', formWith([easter]), person)
  const first = (await send(tuesdays, 'courses')).body.number
  await publishForm(database, 'courses', formWith([]), person)
  const again = { ...tuesdays, from: '2027-03-22', to: '2027-03-26', slots: tuesdays.slots.slice(1) }
  const second = (await send(again, 'courses', 2)).body.number

  const { rawPayload } = await askAsInes('courses/submissions.xlsx?order=asc')
  const sheets = readSheets(rawPayload)
  expect(Object.keys(sheets)).toEqual(['Respuestas', 'Días y horas'])
  expect(sheets['Respuestas']!.at(-2)!.at(-1)).toMatch(
    /15\/03\/2027 – 04\/04\/2027; Martes, 09:00–11:00; Martes, 16:00–17:30; 4 sesiones, 7\u00A0h$/,
  )
  // The one of Easter is not there, and only in the first one.
  const morning = ['C: martes', 'D: 0.375', expect.stringMatching(/^E: 0\.4583/)]
  const evening = ['C: martes', expect.stringMatching(/^D: 0\.6666/), expect.stringMatching(/^E: 0\.729/)]
  expect(sheets['Días y horas']).toEqual([
    ['A: Número', 'B: Fecha', 'C: Día', 'D: Empieza', 'E: Termina'],
    [`A: ${first}`, 'B: 46462', ...morning],
    [`A: ${first}`, 'B: 46462', ...evening],
    [`A: ${first}`, 'B: 46476', ...morning],
    [`A: ${first}`, 'B: 46476', ...evening],
    [`A: ${second}`, 'B: 46469', ...morning],
  ])
})
