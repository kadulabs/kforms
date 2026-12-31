import { readdirSync, readFileSync } from 'node:fs'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { createDatabase } from './database.ts'
import { directoryWith } from './directory.ts'

let empty: Awaited<ReturnType<typeof createDatabase>>
let database: Database

beforeEach(async () => {
  empty = await createDatabase()
  database = openDatabase(empty.url, () => undefined)
})
afterEach(async () => {
  await database.end()
  await empty.drop()
})

const own = readdirSync(new URL('../migrations', import.meta.url)).toSorted()
const tables = async () =>
  (
    await database.query(
      "select table_name as name from information_schema.tables where table_schema = 'public'",
    )
  ).rows
    .map(({ name }) => name)
    .toSorted()

test('an empty database is prepared once', async () => {
  expect(await migrate(database)).toEqual(own)
  expect(await tables()).toContain('submissions')
  expect(await migrate(database)).toEqual([])
})

/** Only the ones before that one: what an older version left. */
const migrateBefore = (next: string) => {
  const source = new URL('../migrations/', import.meta.url)
  const before = own.filter((name) => name < next)
  const files = before.map((name) => [name, readFileSync(new URL(name, source), 'utf8')] as const)
  return migrate(database, directoryWith(Object.fromEntries(files)))
}

test('a form that was already published starts its draft with what it says', async () => {
  await migrateBefore('0004')
  await database.query(`
    with form as (insert into forms (slug) values ('trip') returning id)
    insert into form_versions (form_id, number, definition) select id, 1, '{"title": "Salida"}' from form;
    update forms set published_version = 1`)
  await migrate(database)
  const { rows } = await database.query(
    'select draft, form_addresses.slug from forms join form_addresses on form_id = id',
  )
  expect(rows).toEqual([{ draft: { title: 'Salida' }, slug: 'trip' }])
})

test('who could see the submissions still can only see them, and who invited is known', async () => {
  await migrateBefore('0027')
  await database.query(`
    insert into users (subject, name, email) values ('ines', 'Inés', 'i@example.org'), ('marcos', 'Marcos', 'm@example.org');
    with form as (insert into forms (slug, draft) values ('trip', '{}') returning id)
    insert into form_addresses (slug, form_id) select 'trip', id from form;
    insert into form_members (form_id, user_id, role)
      select forms.id, users.id, case subject when 'ines' then 'owner' else 'viewer' end from forms, users;
    insert into form_invitations (form_id, email) select id, 'n@example.org' from forms;
    insert into mailings (form_id, subject, message, is_reminder) select id, '', '', false from forms;
    insert into invitees (form_id, email, code, mailing_id) select form_id, 'a@example.org', 'A', id from mailings`)
  await migrate(database)
  const { rows } = await database.query(`
    select subject, form_access.role, (select role from form_invitations) as invited,
      (select sent_by from mailings) = users.id as sent, (select added_by from invitees) = users.id as added
    from form_access join users on users.id = user_id order by subject`)
  expect(rows).toEqual([
    { subject: 'ines', role: 'owner', invited: 'viewer', sent: true, added: true },
    { subject: 'marcos', role: 'viewer', invited: 'viewer', sent: false, added: false },
  ])
})

test('two servers that start at the same time prepare it once', async () => {
  const both = await Promise.all([migrate(database), migrate(database)])
  expect(both.flat()).toEqual(own)
})

test('they are run in order, and only the ones that are missing', async () => {
  const one = 'create table one (id integer)'
  await migrate(database, directoryWith({ '0001-one.sql': one }))
  const directory = directoryWith({
    '0001-one.sql': one,
    '0003-three.sql': 'alter table two add name text',
    '0002-two.sql': 'create table two (id integer)',
    'notes.txt': 'x',
  })
  expect(await migrate(database, directory)).toEqual(['0002-two.sql', '0003-three.sql'])
})

test('if one fails, nothing changes', async () => {
  const directory = directoryWith({
    '0001-one.sql': 'create table one (id integer)',
    '0002-two.sql': 'create tabel',
  })
  await expect(migrate(database, directory)).rejects.toThrow('tabel')
  expect(await tables()).toEqual([])
})
