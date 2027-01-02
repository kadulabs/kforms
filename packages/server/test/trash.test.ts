import type { FormSettings } from '@kaduforms/api'
import { newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { finishOverdue, startAttempt } from '../src/attempts.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { createForm } from '../src/editing.ts'
import { keepPerson } from '../src/people.ts'
import { changeSettings, publishForm } from '../src/publishing.ts'
import { submit } from '../src/submissions.ts'
import { emptyTrash } from '../src/trash.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const form = newForm('Reserva de aulas')
form.pages[0]!.blocks[0]!.questions = [{ id: 'room', type: 'text', label: 'Aula' }]

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let owner: string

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
  await database.query('truncate users, forms, form_versions, submissions cascade')
  owner = await keepPerson(database, ines)
  await publishForm(database, 'rooms', form, owner)
})

const ask = async (method: 'GET' | 'POST' | 'DELETE', path: string, { account = ines, from = app } = {}) => {
  const response = await from.inject({
    method,
    url: `/api/${path}`,
    headers: await headersOf(database, account),
  })
  return { status: response.statusCode, body: response.json() }
}
const idOf = async (slug = 'rooms') => {
  const { rows } = await database.query<{ id: string }>('select id from forms where slug = $1', [slug])
  return rows[0]!.id
}
const set = async (settings: FormSettings) => changeSettings(database, await idOf(), settings)
const answer = (slug = 'rooms', personId?: string) =>
  submit(
    database,
    slug,
    { version: 1, key: randomUUID(), answers: { room: '3.1' }, isAnonymous: false },
    { personId },
  )
const trash = async () => (await ask('GET', 'manage/trash')).body.forms
const slugs = async (account = ines) =>
  (await ask('GET', 'manage/forms', { account })).body.forms.map(({ slug }: { slug: string }) => slug)
const makeOld = (days: number) =>
  database.query('update forms set trashed_at = trashed_at - make_interval(days => $1)', [days])

/** It returns how it is then. */
const removeAndUndo = async () => {
  const { id } = (await ask('DELETE', 'manage/forms/rooms')).body
  await ask('POST', `manage/trash/${id}/restore?undo=true`)
  return (await ask('GET', 'manage/forms/rooms')).body.state
}
/** What there is of a form in each table. */
const leftOf = async (id: string) => {
  const { rows } = await database.query<{ name: string }>(
    `select table_name as name from information_schema.columns
    where table_schema = 'public' and column_name = 'form_id'`,
  )
  const counts = await Promise.all(
    rows.map(async ({ name }) => {
      const { rowCount } = await database.query(`select from ${name} where form_id = $1`, [id])
      return [name, rowCount] as const
    }),
  )
  return Object.fromEntries(counts.filter(([, count]) => count))
}
/** One that has something in each table. */
const fill = async () => {
  const [id, person] = [await idOf(), await keepPerson(database, marcos)]
  await set({ needsAccount: true, isOnce: true })
  await answer('rooms', person)
  await set({ timeLimit: 10 })
  await startAttempt(database, id, { personId: owner })
  await database.query(`insert into form_members values ($1, $2, 'viewer')`, [id, person])
  await database.query('insert into notices (form_id, user_id) values ($1, $2)', [id, person])
  await database.query(
    `insert into form_invitations (form_id, email, role) values ($1, 'a@example.org', 'viewer')`,
    [id],
  )
  await database.query('insert into form_visits (form_id, user_id) values ($1, $2)', [id, person])
  await database.query(`insert into hidden_columns values ($1, $2, '{room}')`, [id, person])
  await database.query(
    `insert into doubts (id, form_id, version, part, text, email) values (gen_random_uuid(), $1, 1, 'room', '¿Cuál?', 'a@example.org')`,
    [id],
  )
  await database.query(
    `insert into help_opinions (form_id, version, part, solved) values ($1, 1, 'room', 1)`,
    [id],
  )
  await database.query('insert into doubt_notices (form_id, user_id) values ($1, $2)', [id, person])
  await database.query(
    `insert into not_needed (form_id, question, option, reason) values ($1, 'room', 'a', 'Está en obras')`,
    [id],
  )
  await database.query(
    `insert into in_charge (form_id, question, option, email) values ($1, 'room', 'a', 'a@example.org')`,
    [id],
  )
  await database.query(
    `with mailing as (
      insert into mailings (form_id, subject, message, is_reminder, sent_by) values ($1, 'Falta', '', true, $2) returning id
    )
    insert into in_charge_emails (form_id, email, code, question, mailing_id, asked_by)
    select $1, 'a@example.org', $3, 'room', id, $2 from mailing`,
    [id, person, `code-${id}`],
  )
  await database.query(
    `with collection as (insert into collections (user_id, name, key) values ($2, 'Una', 'una') returning id)
    insert into collection_forms select id, $1 from collection`,
    [id, person],
  )
  await database.query(`insert into form_groups (form_id, name, role) values ($1, 'teachers', 'editor')`, [
    id,
  ])
  await database.query(
    `insert into access_emails (form_id, email, sent_by) values ($1, 'a@example.org', $2)`,
    [id, owner],
  )
  await database.query(
    `insert into handovers (form_id, asked_by, email, until) values ($1, $2, 'a@example.org', now())`,
    [id, owner],
  )
  await database.query(`insert into form_allowlist (form_id, email) values ($1, 'a@example.org')`, [id])
  await database.query(
    `insert into editing_now (form_id, user_id, colour, until) values ($1, $2, 1, now())`,
    [id, owner],
  )
  await database.query(
    `insert into draft_authors (form_id, part, user_id, revision) values ($1, 'room', $2, 1)`,
    [id, owner],
  )
  await database.query(
    `insert into next_forms (form_id, next_id) select $1, id from forms where slug = 'other'`,
    [id],
  )
  await database.query('insert into removals (form_id, user_id, total) values ($1, $2, 1)', [id, owner])
  await database.query(
    `insert into public_results (form_id, taken_at, version, total, first_day, last_day, told, questions)
    values ($1, now(), 1, 5, now(), now(), '[]', '{}')`,
    [id],
  )
  await database.query(
    `insert into files (form_id, submission_id, name) select form_id, id, 'cv.pdf' from submissions
    union all select $1, null, 'other.pdf'`,
    [id],
  )
  return id
}

describe('in the trash', () => {
  test('nobody finds it, and it says until when it is there', async () => {
    await answer()
    const { status, body } = await ask('DELETE', 'manage/forms/rooms')
    expect(status).toBe(200)
    expect(body).toEqual({
      id: await idOf(),
      slug: 'rooms',
      title: 'Reserva de aulas',
      isPublished: true,
      submissions: 1,
      trashedAt: expect.any(String),
      until: expect.any(String),
    })
    expect(Date.parse(body.until) - Date.parse(body.trashedAt)).toBeCloseTo(30 * 86_400_000, -7)
    expect(await trash()).toEqual([body])
    expect((await ask('GET', 'manage/forms')).body).toEqual({
      forms: [],
      trashed: 1,
      handovers: [],
      collections: [],
    })
    expect((await ask('GET', 'forms')).body).toEqual({ forms: [], sections: [] })
    for (const path of ['forms/rooms', 'manage/forms/rooms', 'manage/forms/rooms/draft'])
      expect([path, (await ask('GET', path)).status]).toEqual([path, path === 'forms/rooms' ? 404 : 403])
    expect(await answer()).toEqual({ refused: 'not_found' })
    // Its address is still its own.
    expect(await createForm(database, { ...form, title: 'Rooms' }, owner)).toBe('rooms-2')
  })

  test('who has answered still has what it sent, and what was being answered with a time limit is sent', async () => {
    const person = await keepPerson(database, marcos)
    await set({ needsAccount: true })
    await answer('rooms', person)
    await set({ timeLimit: 10 })
    await startAttempt(database, await idOf(), { personId: person })
    await ask('DELETE', 'manage/forms/rooms')
    await database.query(`update forms set closed_at = closed_at - interval '1 minute'`)
    await finishOverdue({ database, sendsEmail: false }, (error) => expect(error).toBeUndefined())
    const { body } = await ask('GET', 'submissions', { account: marcos })
    expect(body.submissions).toHaveLength(2)
  })

  test('it is recovered as it was, but closed', async () => {
    await answer()
    await set({ isListed: true })
    const { id } = (await ask('DELETE', 'manage/forms/rooms')).body
    expect(await ask('POST', `manage/trash/${id}/restore`)).toEqual({ status: 200, body: { slug: 'rooms' } })
    expect((await ask('GET', 'manage/forms/rooms')).body).toMatchObject({
      state: 'closed',
      submissions: 1,
      isListed: true,
    })
    expect(await trash()).toEqual([])
    expect((await ask('POST', `manage/trash/${id}/restore`)).status).toBe(404)
  })

  test('if it is being undone, as open as it was', async () => {
    expect(await removeAndUndo()).toBe('open')
    await set({ state: 'closed' })
    expect(await removeAndUndo()).toBe('closed')
  })

  test('also a draft, that is again a draft', async () => {
    const slug = await createForm(database, form, owner)
    const { id, isPublished } = (await ask('DELETE', `manage/forms/${slug}`)).body
    expect(isPublished).toBe(false)
    await ask('POST', `manage/trash/${id}/restore`)
    expect((await ask('GET', `manage/forms/${slug}`)).body).toMatchObject({ state: 'draft' })
  })
})

describe('to delete it for ever', () => {
  test('with all that it has, and its address is free', async () => {
    await publishForm(database, 'other', form, owner)
    await answer('other')
    const [id, other] = [await fill(), await idOf('other')]
    const before = await leftOf(other)
    expect(Object.keys(await leftOf(id)).length).toBeGreaterThan(10)
    expect((await ask('DELETE', `manage/trash/${id}`)).status).toBe(404)
    await ask('DELETE', 'manage/forms/rooms')
    expect(await ask('DELETE', `manage/trash/${id}`)).toEqual({ status: 200, body: { forms: [] } })
    expect(await leftOf(id)).toEqual({})
    expect(await leftOf(other)).toEqual(before)
    expect(await slugs()).toEqual(['other'])
    expect(await createForm(database, { ...form, title: 'Rooms' }, owner)).toBe('rooms')
  })

  test('by itself, after thirty days', async () => {
    const id = await fill()
    await ask('DELETE', 'manage/forms/rooms')
    await makeOld(29)
    await emptyTrash(database, false)
    expect(await trash()).toHaveLength(1)
    await makeOld(1)
    await emptyTrash(database, false)
    expect(await trash()).toEqual([])
    expect(await leftOf(id)).toEqual({})
  })
})

describe('who can do it', () => {
  test('only its owner', async () => {
    const [id, person] = [await idOf(), await keepPerson(database, marcos)]
    await database.query(`insert into form_members values ($1, $2, 'viewer')`, [id, person])
    expect((await ask('DELETE', 'manage/forms/rooms', { account: marcos })).status).toBe(403)
    await ask('DELETE', 'manage/forms/rooms')
    expect(await slugs(marcos)).toEqual([])
    expect((await ask('GET', 'manage/trash', { account: marcos })).body).toEqual({ forms: [] })
    for (const [method, path] of [
      ['POST', `manage/trash/${id}/restore`],
      ['DELETE', `manage/trash/${id}`],
    ] as const)
      expect((await ask(method, path, { account: marcos })).status).toBe(404)
    expect(await trash()).toHaveLength(1)
  })

  test('if the university keeps the submissions, only one without them', async () => {
    const from = startApp(database, { keepsSubmissions: true })
    await createForm(database, form, owner)
    await answer()
    expect(await ask('DELETE', 'manage/forms/rooms', { from })).toEqual({
      status: 409,
      body: { error: 'cannot_be_removed' },
    })
    expect((await ask('DELETE', 'manage/forms/reserva-de-aulas', { from })).status).toBe(200)
    // One that was there before the university decided it.
    const { id } = (await ask('DELETE', 'manage/forms/rooms')).body
    expect((await ask('DELETE', `manage/trash/${id}`, { from })).status).toBe(404)
    await makeOld(30)
    await emptyTrash(database, true)
    expect((await trash()).map(({ slug }: { slug: string }) => slug)).toEqual(['rooms'])
    await from.close()
  })
})
