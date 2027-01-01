import { createHash } from 'node:crypto'
import { type Form, newForm } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import type { Scan } from '../src/antivirus.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { addExamples } from '../src/examples.ts'
import { removeUnused } from '../src/kept.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

// What a form gives to download: who writes it sends it, and anybody can have it.

const content = Buffer.from('Nombre: ____')
const sha256 = createHash('sha256').update(content).digest('hex')
const formWith = (fingerprint: string): Form => ({
  ...newForm('Ayudas'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          documents: [{ id: 'model', title: 'Modelo', name: 'modelo.odt', size: 12, sha256: fingerprint }],
          questions: [{ id: 'name', type: 'text', label: 'Nombre' }],
        },
      ],
    },
  ],
})

/** It says that there is a virus where it is written. */
const scan: Scan = async (parts) => {
  let whole = ''
  for await (const part of parts) whole += part.toString()
  if (whole.includes('nobody answers')) throw new Error('It does not answer')
  return whole.includes('a virus') ? 'Test.Virus' : undefined
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { attachments: { limit: 50, scan } })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions, form_documents cascade')
})

const send = async (payload: Buffer | string, { name = 'modelo.odt', account = ines, to = app } = {}) => {
  const response = await to.inject({
    method: 'POST',
    url: `/api/manage/documents?${new URLSearchParams({ name })}`,
    headers: {
      ...(await headersOf(database, account, account === ines)),
      'content-type': 'application/octet-stream',
    },
    payload,
  })
  return [response.statusCode, response.json<{ error?: string }>().error ?? response.json()]
}
const create = async (form: Form) => {
  const headers = await headersOf(database, ines, true)
  const response = await app.inject({ method: 'POST', url: '/api/manage/forms', headers, payload: { form } })
  return [response.statusCode, response.json()]
}
const daysLater = (days: number) =>
  database.query(`update form_documents set used_at = used_at - $1 * interval '1 day'`, [days])
const areThere = async () => (await database.query('select from form_documents')).rowCount

test('anybody can download it, with its name', async () => {
  expect(await send(content, { name: 'C:\\Modelo (2027).odt' })).toEqual([
    201,
    { sha256, name: 'C:-Modelo (2027).odt', size: content.length },
  ])
  const response = await app.inject(`/api/documents/${sha256}/${encodeURIComponent('Modelo (2027) ñ.odt')}`)
  expect(response.rawPayload).toEqual(content)
  expect(response.headers).toMatchObject({
    'content-type': 'application/octet-stream',
    'content-disposition': "attachment; filename*=UTF-8''Modelo%20%282027%29%20%C3%B1.odt",
    'cache-control': 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
  })
  expect((await app.inject(`/api/documents/${'0'.repeat(64)}/modelo.odt`)).statusCode).toBe(404)
  // With an address that somebody has invented.
  expect((await app.inject(`/api/documents/${sha256}/modelo.exe`)).statusCode).toBe(404)
})

describe('what is not taken', () => {
  test.each<[string, Parameters<typeof send>, [number, string]]>([
    ['a program', ['x', { name: 'modelo.exe' }], [422, 'other_kind']],
    ['nothing', [''], [422, 'empty_file']],
    ['one with a virus', ['a virus'], [422, 'infected']],
    ['one that could not be looked at', ['nobody answers'], [503, 'not_scanned']],
    ['too much', [Buffer.alloc(10_000_001)], [413, 'invalid_request']],
    ['the one of who does not write forms', ['x', { account: marcos }], [403, 'may_not_create']],
  ])('%s', async (_what, asked, answer) => {
    expect(await send(...asked)).toEqual(answer)
    expect(await areThere()).toBe(0)
  })

  test('any, if here nobody can send files', async () => {
    expect(await send(content, { to: startApp(database) })).toEqual([409, 'no_files'])
  })
})

test('a form can only have the ones that are here', async () => {
  expect(await create(formWith(sha256))).toEqual([422, { error: 'missing_document' }])
  await send(content)
  expect((await create(formWith(sha256)))[0]).toBe(201)
})

test('one that no form has goes some days later', async () => {
  await send(content)
  await send('Otro')
  await create(formWith(sha256))
  await daysLater(6)
  await removeUnused(database)
  expect(await areThere()).toBe(2)
  await daysLater(2)
  await removeUnused(database)
  expect(await areThere()).toBe(1)
  expect((await app.inject(`/api/documents/${sha256}/modelo.odt`)).statusCode).toBe(200)
})

test('the examples have theirs inside', async () => {
  const documents = { [sha256]: `data:;base64,${content.toString('base64')}` }
  await addExamples(database, new Map([['ayudas', { form: formWith(sha256), images: {}, documents }]]))
  expect((await app.inject(`/api/documents/${sha256}/modelo.odt`)).rawPayload).toEqual(content)
  const other = formWith('1'.repeat(64))
  const wrong = { form: other, images: {}, documents: { ['1'.repeat(64)]: documents[sha256]! } }
  await expect(addExamples(database, new Map([['otras', wrong]]))).rejects.toThrow('is another one')
})
