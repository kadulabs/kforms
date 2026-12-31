import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { createDatabase } from './database.ts'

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

function directoryWith(files: Record<string, string>) {
  const directory = mkdtempSync(join(tmpdir(), 'kforms-migrations-'))
  for (const [name, content] of Object.entries(files)) writeFileSync(join(directory, name), content)
  return directory
}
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

test('a form that was already published starts its draft with what it says', async () => {
  const source = new URL('../migrations/', import.meta.url)
  const before = own.filter((name) => name < '0004')
  const files = before.map((name) => [name, readFileSync(new URL(name, source), 'utf8')] as const)
  await migrate(database, directoryWith(Object.fromEntries(files)))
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
