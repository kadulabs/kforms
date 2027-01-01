import type { ManagedSubmission, Receipt, SubmissionTable } from '@kaduforms/api'
import { type Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

// What is written down of a submission. The form is of Inés, Marcos can see what arrives, and Lorena has sent it.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Préstamo de una sala',
  request: true,
  pages: [
    {
      id: 'room',
      title: '',
      blocks: [{ id: 'what', questions: [{ id: 'why', type: 'text', label: 'Para qué' }] }],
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
  await database.query('update forms set needs_account = true')
  await database.query(`insert into form_members select id, $1, 'viewer' from forms`, [
    await keepPerson(database, marcos),
  ])
})

const ask = async (
  url: string,
  account: typeof marcos,
  method: 'GET' | 'POST' | 'DELETE' = 'GET',
  payload?: object,
) => {
  const headers = await headersOf(database, account)
  const response = await app.inject({ url, method, headers, ...(payload && { payload }) })
  const isJson = `${response.headers['content-type']}`.includes('json')
  return { status: response.statusCode, body: (isJson ? response.json() : response.body) as unknown }
}
const manage = '/api/manage/forms/room'
const send = async () => {
  const payload = { version: 1, key: randomUUID(), answers: { why: 'Un examen' }, isAnonymous: false }
  const { status, body } = await ask('/api/forms/room/submissions', lorena, 'POST', payload)
  expect(status).toBe(201)
  return (body as Receipt).number
}
const write = (number: string, text: string, account = ines) =>
  ask(`${manage}/submissions/${number}/notes`, account, 'POST', { text })
const notesOf = async (number: string, account = ines) =>
  ((await ask(`${manage}/submissions/${number}`, account)).body as ManagedSubmission).notes
const remove = (number: string, id: string, account = ines) =>
  ask(`${manage}/submissions/${number}/notes/${id}`, account, 'DELETE')

test('who sees the submissions writes them, and reads the ones of the others', async () => {
  const number = await send()
  expect(await notesOf(number)).toEqual([])
  expect(await write(number, ' He llamado: viene el martes. ', marcos)).toMatchObject({ status: 201 })
  expect(await write(number, 'Ya ha venido.')).toMatchObject({ status: 201 })
  expect(await notesOf(number)).toEqual([
    {
      id: expect.any(String),
      at: expect.any(String),
      by: { name: 'Marcos Vidal', isYou: false },
      text: 'He llamado: viene el martes.',
      // The form is its own.
      canRemove: true,
    },
    {
      id: expect.any(String),
      at: expect.any(String),
      by: { name: 'Inés Robledo', isYou: true },
      text: 'Ya ha venido.',
      canRemove: true,
    },
  ])
  const byMarcos = await notesOf(number, marcos)
  expect(byMarcos.map(({ by, canRemove }) => [by?.isYou, canRemove])).toEqual([
    [true, true],
    [false, undefined],
  ])
  const other = await send()
  const { submissions } = (await ask(`${manage}/submissions`, marcos)).body as SubmissionTable
  expect(Object.fromEntries(submissions.map((each) => [each.number, each.notes]))).toEqual({
    [number]: 2,
    [other]: undefined,
  })
})

test('who has sent it reads none, in no place', async () => {
  const number = await send()
  await write(number, 'Parece que hay un error.')
  const { body } = await ask(`/api/submissions/${number}`, lorena)
  expect(body).toMatchObject({ number })
  expect(JSON.stringify(body)).not.toContain('Parece que hay un error')
  expect(await write(number, 'Hola', lorena)).toEqual({ status: 403, body: { error: 'not_shared' } })
})

test('a note says something, and is of a submission of that form', async () => {
  const number = await send()
  expect((await write(number, '  \n ')).status).toBe(400)
  expect((await write(number, 'a'.repeat(2001))).status).toBe(400)
  expect((await write('AAAA-BBBB', 'Hola')).status).toBe(404)
  expect(await notesOf(number)).toEqual([])
})

test('each one removes its own, and who owns the form any of them', async () => {
  const number = await send()
  await write(number, 'De Inés')
  await write(number, 'De Marcos', marcos)
  const [ofInes, ofMarcos] = await notesOf(number)
  expect((await remove(number, ofInes!.id, marcos)).status).toBe(404)
  expect((await remove(await send(), ofInes!.id)).status).toBe(404)
  expect((await remove(number, ofMarcos!.id)).status).toBe(200)
  expect((await notesOf(number)).map(({ text }) => text)).toEqual(['De Inés'])
  expect((await remove(number, ofInes!.id)).status).toBe(200)
  expect((await remove(number, ofInes!.id)).status).toBe(404)
})

test('it stays without a name when who wrote it is no longer here, and goes with its submission', async () => {
  const number = await send()
  await write(number, 'De Marcos', marcos)
  await database.query(`delete from form_members where role = 'viewer'`)
  await database.query(`delete from users where subject = 'marcos'`)
  expect(await notesOf(number)).toEqual([
    { id: expect.any(String), at: expect.any(String), text: 'De Marcos', canRemove: true },
  ])
  expect((await ask(`${manage}/submissions/${number}`, ines, 'DELETE')).status).toBe(200)
  const { rowCount } = await database.query('select from submission_notes')
  expect(rowCount).toBe(0)
})

test('of the downloads, only the one that has everything has them, and not who has written them', async () => {
  const number = await send()
  await write(number, 'He llamado.', marcos)
  const json = (await ask(`${manage}/submissions.json`, ines)).body as {
    submissions: { notes?: object[] }[]
  }
  expect(json.submissions[0]!.notes).toEqual([{ at: expect.any(String), text: 'He llamado.' }])
  const { status, body } = await ask(`${manage}/submissions.csv`, ines)
  expect(status).toBe(200)
  expect(body).not.toContain('He llamado')
})
