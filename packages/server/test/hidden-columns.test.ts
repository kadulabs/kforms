import type { HiddenColumns, SubmissionTable } from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { submit } from '../src/submissions.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

// Who chooses which columns of the table it sees. The form is of Inés, and Marcos only sees the submissions of a faculty.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Préstamo de una sala',
  pages: [
    {
      id: 'room',
      title: '',
      blocks: [
        {
          id: 'what',
          questions: [
            { id: 'why', type: 'text', label: 'Para qué' },
            {
              id: 'faculty',
              type: 'choice',
              label: 'Facultad',
              options: [
                { id: 'law', label: 'Derecho' },
                { id: 'arts', label: 'Bellas Artes' },
              ],
            },
          ],
        },
      ],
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
  await publishForm(database, 'room', form, await keepPerson(database, ines))
  await database.query(
    `insert into form_members (form_id, user_id, role, part)
    select id, $1, 'partial', '{"question": "faculty", "options": ["law"]}' from forms`,
    [await keepPerson(database, marcos)],
  )
  await keepPerson(database, lorena)
  for (const option of ['law', 'arts'])
    await submit(database, 'room', {
      version: 1,
      key: randomUUID(),
      answers: { why: 'Ensayo', faculty: { option } },
    })
})

const ask = async (url: string, account: typeof marcos, payload?: object) => {
  const headers = await headersOf(database, account)
  return app.inject({
    url: `/api/manage/forms/room${url}`,
    method: payload ? 'PUT' : 'GET',
    headers,
    ...(payload && { payload }),
  })
}
const hide = (account: typeof marcos, hidden: string[]) => ask('/columns', account, { hidden })
const tableOf = async (account: typeof marcos, query = '') =>
  (await ask(`/submissions${query}`, account)).json<SubmissionTable>()

test('nothing is hidden at the beginning', async () => {
  expect((await tableOf(ines)).hidden).toEqual([])
})

test('each person hides its own, also who only sees some of the submissions', async () => {
  const answered = await hide(ines, ['why', 'submittedAt'])
  expect(answered.statusCode).toBe(200)
  expect(answered.json<HiddenColumns>()).toEqual({ hidden: ['why', 'submittedAt'] })
  expect((await tableOf(ines)).hidden).toEqual(['why', 'submittedAt'])
  expect((await tableOf(marcos)).hidden).toEqual([])
  await hide(marcos, ['faculty'])
  expect((await tableOf(marcos)).hidden).toEqual(['faculty'])
  expect((await tableOf(ines)).hidden).toEqual(['why', 'submittedAt'])
})

test('the last ones that are chosen are the ones that count, and all of them can be seen again', async () => {
  await hide(ines, ['why'])
  await hide(ines, ['faculty'])
  expect((await tableOf(ines)).hidden).toEqual(['faculty'])
  await hide(ines, [])
  expect((await tableOf(ines)).hidden).toEqual([])
  expect((await database.query('select from hidden_columns')).rowCount).toBe(0)
})

test('what is hidden is found, and it is in the file', async () => {
  await hide(ines, ['faculty'])
  const { found, columns } = await tableOf(ines, '?search=derecho')
  expect(found).toBe(1)
  expect(columns.map(({ id }) => id)).toEqual(['why', 'faculty'])
  expect((await ask('/submissions.csv', ines)).body).toContain('Derecho')
})

test('who cannot see the submissions chooses nothing', async () => {
  const { statusCode, body } = await hide(lorena, ['why'])
  expect({ statusCode, body }).toEqual({ statusCode: 403, body: '{"error":"not_shared"}' })
})

test.each([
  ['the same one twice', ['why', 'why']],
  ['one without a name', ['']],
])('it is not kept with %s', async (_what, hidden) => {
  expect((await hide(ines, hidden)).statusCode).toBe(400)
})
