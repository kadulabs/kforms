import type { FilledSheet, SheetToFillIn, TeamSheet } from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { submit } from '../src/submissions.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

// The unit fills in many submissions at once with a spreadsheet. The form is of Inés, and Marcos only sees the ones of Derecho.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Ayudas de viaje',
  request: true,
  pages: [
    {
      id: 'aid',
      title: '',
      blocks: [
        {
          id: 'what',
          questions: [
            {
              id: 'faculty',
              type: 'choice',
              label: 'Facultad',
              options: [
                { id: 'law', label: 'Derecho' },
                { id: 'arts', label: 'Bellas Artes' },
              ],
            },
            { id: 'asked', type: 'number', label: 'Importe', unit: '€' },
          ],
        },
      ],
    },
  ],
  team: {
    id: 'team',
    title: '',
    blocks: [
      {
        id: 'inside',
        questions: [
          { id: 'file', type: 'text', label: 'Expediente' },
          { id: 'given', type: 'number', label: 'Importe', unit: '€', max: 1000, told: true },
          { id: 'state', type: 'text', label: 'Estado' },
          {
            id: 'left',
            type: 'number',
            label: 'Sin pagar',
            calculation: { formula: '{asked} - {given}' },
          },
          {
            id: 'why',
            type: 'text',
            label: 'Por qué no es todo',
            showIf: { question: 'given', max: 99 },
          },
        ],
      },
    ],
  },
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let law: string
let arts: string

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
const send = async (faculty: string) => {
  const answers = { faculty: { option: faculty }, asked: 300 }
  const sent = await submit(database, 'aid', { version: 1, key: randomUUID(), answers })
  if ('refused' in sent) throw new Error(sent.refused)
  return sent.receipt.number
}
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'aid', form, await keepPerson(database, ines))
  await database.query(
    `insert into form_members (form_id, user_id, role, part)
    select id, $1, 'partial', '{"question": "faculty", "options": ["law"]}' from forms`,
    [await keepPerson(database, marcos)],
  )
  await keepPerson(database, lorena)
  law = await send('law')
  arts = await send('arts')
})

const ask = async (url: string, account: typeof ines, payload?: object) => {
  const headers = await headersOf(database, account)
  const method = payload ? 'PUT' : 'GET'
  return app.inject({ url: `/api/manage/forms/aid${url}`, method, headers, ...(payload && { payload }) })
}
const fill = async (sheet: SheetToFillIn, account = ines) => {
  const response = await ask('/team', account, sheet)
  expect(response.statusCode).toBe(200)
  return response.json<FilledSheet>()
}
/** As somebody does it: it looks at what is going to change, and then it says that it is right. */
const fillAndKeep = async (sheet: SheetToFillIn, account = ines) =>
  fill({ ...sheet, seen: (await fill(sheet, account)).seen }, account)
const filled = async () => {
  const { rows } = await database.query<{ number: string; team: object | null }>(
    'select number, team_answers as team from submissions',
  )
  return new Map(rows.map(({ number, team }) => [number, team]))
}

test('the titles are the ones of the file, and none of them is like another one', async () => {
  const { columns } = (await ask('/team', ines)).json<TeamSheet>()
  expect(columns).toEqual([
    { id: 'file', heading: 'Expediente', isTold: false },
    { id: 'given', heading: 'Importe (€) (unidad)', isTold: true },
    { id: 'state', heading: 'Estado (unidad)', isTold: false },
    { id: 'why', heading: 'Por qué no es todo', isTold: false },
  ])
  const [titles] = (await ask('/submissions.csv', ines)).body.split('\r\n')
  expect(titles).toBe(
    '\uFEFFNúmero,Fecha,Estado,Desde,Facultad,Importe (€),Expediente,Importe (€) (unidad),Estado (unidad),Sin pagar,Por qué no es todo',
  )
  expect((await ask('/submissions', ines)).json()).toMatchObject({ hasTeamSheet: true })
})

test('until the form is published there is nothing to fill in', async () => {
  await database.query(
    `delete from submissions; update forms set published_version = null; delete from form_versions`,
  )
  const table = await ask('/submissions', ines)
  expect(table.statusCode).toBe(200)
  expect(table.json()).toMatchObject({ columns: [], submissions: [] })
  expect(table.json()).not.toHaveProperty('hasTeamSheet')
  expect((await ask('/team', ines)).json()).toEqual({ columns: [] })
  const sheet = { columns: ['file'], rows: [{ number: law, cells: ['1'] }] }
  expect((await ask('/team', ines, sheet)).statusCode).toBe(409)
})

test('first it is said what would change, and then it is kept', async () => {
  const sheet: SheetToFillIn = {
    columns: ['file', 'given'],
    rows: [
      { number: law.toLowerCase(), cells: ['2027/1', 200] },
      { number: arts, cells: [null, ''] },
      { number: 'XXXX-XXXX', cells: ['2027/3', 5] },
    ],
  }
  const first = await fill(sheet)
  expect(first).toEqual({
    isSaved: false,
    seen: expect.any(String),
    total: 1,
    changes: [
      {
        number: law,
        changed: [
          { label: 'Expediente', after: ['2027/1'] },
          { label: 'Importe', after: ['200\u00a0€'] },
          { label: 'Sin pagar', after: ['100'] },
        ],
      },
    ],
    same: 1,
    unknown: ['XXXX-XXXX'],
    wrong: 0,
    problems: [],
  })
  expect((await filled()).get(law)).toBeNull()

  expect(await fill({ ...sheet, seen: first.seen })).toEqual({ ...first, isSaved: true })
  expect((await filled()).get(law)).toEqual({ file: '2027/1', given: 200, left: 100 })
  const { rows } = await database.query(
    `select users.name, changed from team_changes join users on users.id = changed_by`,
  )
  expect(rows).toEqual([
    { name: ines.name, changed: { file: { after: '2027/1' }, given: { after: 200 }, left: { after: 100 } } },
  ])

  // The same one again says nothing new, and a blank cell removes nothing.
  expect(await fill(sheet)).toMatchObject({ total: 0, same: 2 })
  expect(await fill({ columns: ['given'], rows: [{ number: law, cells: [''] }] })).toMatchObject({ total: 0 })
  const other = await fillAndKeep({ columns: ['given'], rows: [{ number: law, cells: ['250 €'] }] })
  expect(other).toMatchObject({
    isSaved: true,
    changes: [
      {
        changed: [
          { label: 'Importe', before: ['200\u00a0€'], after: ['250\u00a0€'] },
          { label: 'Sin pagar', before: ['100'], after: ['50'] },
        ],
      },
    ],
  })
  expect((await filled()).get(law)).toEqual({ file: '2027/1', given: 250, left: 50 })
})

describe('nothing is kept', () => {
  test('if something is wrong, and all of it is said', async () => {
    const sheet: SheetToFillIn = {
      columns: ['file', 'given', 'why'],
      rows: [
        { number: law, cells: ['2027/1', 'mil', null] },
        { number: arts, cells: [null, 2000, 'Falta la factura'] },
        { number: law, cells: ['2027/2', null, null] },
      ],
    }
    const { problems, ...rest } = await fillAndKeep(sheet)
    expect(problems).toEqual([
      { row: 0, number: law, label: 'Importe', problem: 'Escribe un número.' },
      {
        row: 1,
        number: arts,
        label: 'Por qué no es todo',
        problem: 'Con lo que respondió, aquí no se pregunta. Déjala en blanco.',
      },
      { row: 1, number: arts, label: 'Importe', problem: 'El máximo es 1000\u00a0€.' },
      { row: 2, number: law, problem: 'Está en dos filas. Deja sólo una.' },
    ])
    expect(rest).toMatchObject({ isSaved: false, wrong: 4 })
    expect([...(await filled()).values()]).toEqual([null, null])
  })

  test('if somebody has changed something since it was seen', async () => {
    const sheet: SheetToFillIn = { columns: ['file'], rows: [{ number: law, cells: ['2027/1'] }] }
    const { seen } = await fill(sheet)
    await database.query(
      `update submissions set team_answers = '{"file": "2027/9"}', team_revision = team_revision + 1`,
    )
    const again = await fill({ ...sheet, seen })
    expect(again).toMatchObject({
      isSaved: false,
      changes: [
        {
          changed: [
            { label: 'Expediente', before: ['2027/9'], after: ['2027/1'] },
            { label: 'Sin pagar', after: ['300'] },
          ],
        },
      ],
    })
    expect((await fill({ ...sheet, seen: again.seen })).isSaved).toBe(true)
  })

  test('if the form no longer asks it', async () => {
    const sheet = { columns: ['left'], rows: [{ number: law, cells: [5] }] }
    const { statusCode, body } = await ask('/team', ines, sheet)
    expect({ statusCode, body }).toEqual({ statusCode: 409, body: '{"error":"other_columns"}' })
  })
})

test('who only sees some of the submissions only fills in those', async () => {
  const sheet: SheetToFillIn = {
    columns: ['file'],
    rows: [law, arts].map((number, index) => ({ number, cells: [`2027/${index}`] })),
  }
  expect(await fillAndKeep(sheet, marcos)).toMatchObject({ isSaved: true, total: 1, unknown: [arts] })
  expect((await filled()).get(arts)).toBeNull()
  expect((await ask('/team', marcos)).statusCode).toBe(200)
  expect((await ask('/team', lorena)).statusCode).toBe(403)
  expect((await ask('/team', lorena, sheet)).statusCode).toBe(403)
})

test('what was there and is no longer asked stays', async () => {
  await database.query(
    `update submissions set team_answers = '{"gone": "x", "file": "1"}' where number = $1`,
    [law],
  )
  await fillAndKeep({ columns: ['file'], rows: [{ number: law, cells: ['2'] }] })
  expect((await filled()).get(law)).toEqual({ gone: 'x', file: '2', left: 300 })
})
