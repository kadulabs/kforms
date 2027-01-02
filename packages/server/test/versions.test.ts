import type { VersionHistory } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { createForm, readDraft, saveDraft } from '../src/editing.ts'
import { keepPerson } from '../src/people.ts'
import { publishDraft, publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const withQuestion = (label: string, help = ''): Form => ({
  ...newForm('Talleres'),
  pages: [
    {
      id: 'p1',
      title: '',
      blocks: [{ id: 'b1', questions: [{ id: 'topic', type: 'text', label, ...(help && { help }) }] }],
    },
  ],
})

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let owner: string
let formId: string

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
  owner = await keepPerson(database, ines)
  await publishForm(database, 'talleres', withQuestion('Tema'), owner)
  const { rows } = await database.query<{ id: string }>('select id from forms')
  formId = rows[0]!.id
})

const publish = async (form: Form, note?: string, personId = owner) => {
  const { revision } = await readDraft(database, formId)
  const saved = await saveDraft(database, formId, form, revision, personId)
  return publishDraft(database, formId, saved!.revision, { personId, note })
}
const ask = async (path = '', who = ines, slug = 'talleres') =>
  app.inject({
    url: `/api/manage/forms/${slug}/versions${path}`,
    headers: await headersOf(database, who),
  })
const read = async (path?: string) => (await ask(path)).json<VersionHistory>()

test('each version is there with who published it and what was said of it, from the last one', async () => {
  const other = await keepPerson(database, marcos)
  await publish(withQuestion('Tema del taller'), ' Se entendía mal. ', other)
  await publish(withQuestion('Tema del taller', 'En pocas palabras.'), '  ')
  const { versions, ...rest } = await read()
  expect(rest).toEqual({ total: 3, page: 1, pageSize: 10 })
  expect(versions).toMatchObject([
    { version: 3, by: { name: ines.name, isYou: true }, isOnlyHelp: true },
    { version: 2, by: { name: marcos.name, isYou: false }, isOnlyHelp: false, note: 'Se entendía mal.' },
    { version: 1, isOnlyHelp: false },
  ])
  expect(versions[0]).not.toHaveProperty('note')
  expect(versions[1]!.form).toEqual(withQuestion('Tema del taller'))
})

test('the ones that do not fit are in other pages, with what there was before each page', async () => {
  for (let number = 2; number <= 12; number++) {
    // oxlint-disable-next-line no-await-in-loop -- Each one goes after the other.
    await publish(withQuestion(`Tema ${number}`))
  }
  const first = await read()
  expect(first.versions.map(({ version }) => version)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3])
  expect(first.before).toEqual({ form: withQuestion('Tema 2') })
  const second = await read('?page=2')
  expect(second.versions.map(({ version }) => version)).toEqual([2, 1])
  expect(second).not.toHaveProperty('before')
  // It can be from a link of another time.
  expect(await read('?page=9')).toEqual(second)
})

test('one of them is read whole, as it was', async () => {
  await publish(withQuestion('Otro'))
  const found = await ask('/1')
  expect(found.json()).toMatchObject({ version: 1, form: withQuestion('Tema') })
  expect((await ask('/3')).statusCode).toBe(404)
  expect((await ask('/0')).statusCode).toBe(400)
})

test('a form that has never been published has none', async () => {
  const slug = await createForm(database, withQuestion('Tema'), owner)
  expect((await ask('', ines, slug)).json()).toEqual({ total: 0, page: 1, pageSize: 10, versions: [] })
})

describe('who can see them', () => {
  test('only who can change the form', async () => {
    const other = await keepPerson(database, marcos)
    expect((await ask('', marcos)).statusCode).toBe(403)
    await database.query(`insert into form_members (form_id, user_id, role) values ($1, $2, 'viewer')`, [
      formId,
      other,
    ])
    expect((await ask('', marcos)).statusCode).toBe(403)
    expect((await ask('/1', marcos)).statusCode).toBe(403)
    await database.query(`update form_members set role = 'editor' where user_id = $1`, [other])
    expect((await ask('', marcos)).statusCode).toBe(200)
  })
})

test('what is said of a version is published with it, and nothing if nothing else changes', async () => {
  const { revision } = await readDraft(database, formId)
  await saveDraft(database, formId, withQuestion('Otro'), revision, owner)
  const send = async (note: string) =>
    app.inject({
      method: 'POST',
      url: '/api/manage/forms/talleres/versions',
      headers: await headersOf(database, ines, true),
      payload: { revision: revision + 1, note },
    })
  expect((await send('x'.repeat(501))).statusCode).toBe(400)
  expect((await send('La de este curso')).statusCode).toBe(201)
  expect((await send('La misma')).statusCode).toBe(200)
  expect((await read()).versions).toMatchObject([{ version: 2, note: 'La de este curso' }, { version: 1 }])
})
