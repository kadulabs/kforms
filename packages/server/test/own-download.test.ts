import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { readSheets } from './read-sheets.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const formWith = (title: string, questions: Form['pages'][0]['blocks'][0]['questions']): Form => ({
  ...newForm(title),
  pages: [{ id: 'page', title: '', blocks: [{ id: 'block', questions }] }],
})
const trip: Form = {
  ...formWith('Viaje', [
    { id: 'where', type: 'text', label: 'Destino' },
    { id: 'day', type: 'date', label: 'Día' },
    { id: 'again', type: 'yes-no', label: '¿Es la primera vez?' },
    { id: 'total', type: 'number', label: 'Total', decimals: 2, unit: '€' },
    {
      id: 'costs',
      type: 'table',
      label: 'Gastos',
      columns: [
        { id: 'what', type: 'text', label: 'Concepto' },
        { id: 'amount', type: 'number', label: 'Importe', decimals: 2, unit: '€' },
      ],
    },
  ]),
  translations: {
    en: {
      offered: true,
      texts: {
        title: { text: 'Trip' },
        'where.label': { text: 'Destination' },
        'costs.label': { text: 'Costs' },
      },
    },
  },
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let sent: string[]

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database)
  const owner = await keepPerson(database, ines)
  await publishForm(database, 'trip', trip, owner)
  await publishForm(database, 'room', formWith('Sala', [{ id: 'what', type: 'text', label: 'Cuál' }]), owner)
  await database.query('update forms set needs_account = true')
  const costs = [{ what: 'Tren', amount: 45.5 }, { what: 'Taxi' }]
  const first = await send('trip', { where: 'Soria', day: '2027-03-15', again: true, total: 45.5, costs })
  // The form is another one now, and each one is read as it was answered.
  await publishForm(
    database,
    'trip',
    formWith('Viajes', [{ id: 'where', type: 'text', label: 'A dónde' }]),
    owner,
  )
  const second = await send('room', { what: 'La del fondo' })
  const third = await send('trip', { where: 'Teruel' }, { version: 2 })
  await send('room', { what: 'Un secreto' }, { account: ines })
  sent = [first, second, third]
  await database.query(`update submissions set submitted_at = '2026-12-31T11:00Z'`)
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})

async function send(slug: string, answers: object, { version = 1, account = marcos } = {}): Promise<string> {
  const response = await app.inject({
    method: 'POST',
    url: `/api/forms/${slug}/submissions`,
    payload: { version, key: randomUUID(), answers, isAnonymous: false },
    headers: await headersOf(database, account),
  })
  expect(response.statusCode, response.body).toBe(201)
  return response.json().number
}
const download = async (path: string, account = marcos) =>
  app.inject({ url: `/api/submissions.${path}`, headers: await headersOf(database, account) })
const plain = (sheets: Record<string, string[][]>) =>
  Object.fromEntries(
    Object.entries(sheets).map(([name, rows]) => [
      name,
      rows.map((row) => row.map((cell) => cell.replace(/^[A-Z]+: /, ''))),
    ]),
  )

test('a spreadsheet with the list, and a sheet for each form and for each of its tables', async () => {
  const response = await download('xlsx?timeZone=Europe/Madrid')
  expect(response.headers['content-disposition']).toBe('attachment; filename="mis-envios.xlsx"')
  const sheets = plain(readSheets(response.rawPayload))
  expect(Object.keys(sheets)).toEqual(['Mis envíos', 'Viajes', 'Gastos', 'Sala'])
  const [first, second, third] = sent
  const at = '46387.5'
  const list = sheets['Mis envíos']!
  expect(list[0]).toEqual(['Formulario', 'Número', 'Enviado'])
  expect(new Set(list.slice(1).map(String))).toEqual(
    new Set([`Viaje,${first},${at}`, `Sala,${second},${at}`, `Viajes,${third},${at}`]),
  )
  const [titles, ...rows] = sheets.Viajes!
  expect(titles).toEqual([
    'Número',
    'Enviado',
    'A dónde',
    'Día',
    '¿Es la primera vez?',
    'Total (€)',
    'Gastos',
  ])
  expect(new Set(rows.map(String))).toEqual(
    new Set([
      `${first},${at},Soria,46461,Sí,45.5,Concepto: Tren · Importe: 45,50\u00a0€; Concepto: Taxi`,
      `${third},${at},Teruel`,
    ]),
  )
  expect(sheets.Gastos).toEqual([
    ['Número', 'Fila', 'Concepto', 'Importe (€)'],
    [first, '1', 'Tren', '45.5'],
    [first, '2', 'Taxi'],
  ])
  expect(sheets.Sala).toEqual([
    ['Número', 'Enviado', 'Cuál'],
    [second, at, 'La del fondo'],
  ])
})

test('in another language, with the forms that have it', async () => {
  const response = await download('xlsx?lang=en')
  expect(response.headers['content-disposition']).toBe('attachment; filename="my-submissions.xlsx"')
  const sheets = plain(readSheets(response.rawPayload))
  expect(Object.keys(sheets)).toEqual(['My submissions', 'Viajes', 'Costs', 'Sala'])
  expect(sheets['My submissions']!.map(([title]) => title).toSorted()).toEqual([
    'Form',
    'Sala',
    'Trip',
    'Viajes',
  ])
  expect(sheets.Costs![0]!.slice(0, 2)).toEqual(['Number', 'Row'])
  expect(sheets.Viajes!.flat()).toContain('Yes')
})

test('for programs, each one with its form, and only its own ones', async () => {
  const { submissions } = (await download('json')).json()
  expect(submissions).toHaveLength(3)
  const found = submissions.find(({ number }: { number: string }) => number === sent[0])
  expect(found).toMatchObject({ form: { title: 'Viaje' }, answers: { where: 'Soria', again: true } })
  expect(found).not.toHaveProperty('again')
  expect((await download('json', ines)).json().submissions).toMatchObject([
    { answers: { what: 'Un secreto' } },
  ])
  expect((await app.inject({ url: '/api/submissions.json' })).statusCode).toBe(401)
  expect((await download('json?timeZone=Nowhere/City')).statusCode).toBe(400)
})
