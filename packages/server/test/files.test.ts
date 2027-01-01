import type { FormSettings } from '@kaduforms/api'
import { type Form, newForm, type SentFile } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { request } from 'node:http'
import type { AddressInfo } from 'node:net'
import { unzipSync } from 'fflate'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { connectAntivirus } from '../src/antivirus.ts'
import { finishOverdue } from '../src/attempts.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { removeUnsent } from '../src/files.ts'
import { createLimit } from '../src/limits.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { startAntivirus } from './pretend-antivirus.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const form: Form = {
  ...newForm('Ayudas'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'letter', type: 'file', label: 'Carta', required: true, kinds: ['pdf'], maxFiles: 2 },
            { id: 'other', type: 'file', label: 'Lo demás', required: false, maxSize: 3 },
            { id: 'name', type: 'text', label: 'Nombre', required: false },
          ],
        },
      ],
    },
  ],
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let antivirus: Awaited<ReturnType<typeof startAntivirus>>
let app: ReturnType<typeof startApp>
let log = ''

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  antivirus = await startAntivirus()
  app = startApp(database, {
    attachments: { limit: 5, scan: connectAntivirus(antivirus.address) },
    log: { write: (line) => void (log += line) },
  })
})
afterAll(async () => {
  await app.close()
  await antivirus.stop()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'aid', form, await keepPerson(database, ines))
  antivirus.read.length = 0
  log = ''
})

type Account = typeof marcos
interface Asked {
  account?: Account | undefined
  method?: string
  payload?: object | undefined
  from?: ReturnType<typeof startApp>
}
const ask = async (url: string, { account, method = 'GET', payload, from = app }: Asked = {}) => {
  const response = await from.inject({
    url,
    method: method as 'GET',
    headers: {
      ...(account && (await headersOf(database, account, account === ines))),
      ...(payload instanceof Buffer && { 'content-type': 'application/octet-stream' }),
    },
    ...(payload && { payload }),
  })
  const { statusCode: status, headers, rawPayload } = response
  const isJson = headers['content-type']?.startsWith('application/json')
  return { status, headers, body: isJson ? response.json() : rawPayload }
}

interface Attached extends Asked {
  question?: string
  name?: string
  to?: string
}
const attach = (
  content: Buffer | string,
  { question = 'letter', name = 'carta.pdf', to = '/api/forms/aid/files', ...asked }: Attached = {},
) => {
  const query = new URLSearchParams({ question, name, ...(!to.includes('attempts') && { version: '1' }) })
  return ask(`${to}?${query}`, { ...asked, method: 'POST', payload: Buffer.from(content) })
}
const attached = async (content: Buffer | string = 'una carta', how: Attached = {}): Promise<SentFile> => {
  const { status, body } = await attach(content, how)
  expect(status, JSON.stringify(body)).toBe(201)
  return body
}
const send = (
  answers: object,
  { key = randomUUID() as string, account = undefined as Account | undefined } = {},
) =>
  ask('/api/forms/aid/submissions', {
    account,
    method: 'POST',
    payload: { version: 1, key, answers, ...(account && { isAnonymous: false }) },
  })
const set = async (payload: FormSettings) =>
  expect((await ask('/api/manage/forms/aid', { account: ines, method: 'PATCH', payload })).status).toBe(200)
const received = async (number: string) =>
  (await ask(`/api/manage/forms/aid/submissions/${number}`, { account: ines })).body.answers
const read = (number: string, id: string, account: Account | undefined = ines) =>
  ask(`/api/manage/forms/aid/submissions/${number}/files/${id}`, { account })
const countOf = async (table: string) =>
  Number((await database.query(`select count(*) from ${table}`)).rows[0].count)
const refused = (status: number, error: string) => expect.objectContaining({ status, body: { error } })

/** Longer than a piece, and never the same. */
const long = Buffer.from(Array.from({ length: 2_600_000 }, (_, index) => (index * 7919) % 251))

describe('to attach', () => {
  test('a file arrives first, and it is sent with the answers', async () => {
    const { until, ...letter } = await attached(long).then((file) => file as SentFile & { until: string })
    expect(letter).toEqual({ id: expect.any(String), name: 'carta.pdf', size: long.length })
    expect((Date.parse(until) - Date.now()) / 86_400_000).toBeCloseTo(7, 1)
    expect(antivirus.read).toEqual([long.length])
    expect(await countOf('file_pieces')).toBeGreaterThan(1)

    const { status, body } = await send({ letter: [{ ...letter, until }] })
    expect(status).toBe(201)
    expect(await received(body.number)).toEqual({ letter: [letter] })
    const kept = await read(body.number, letter.id)
    expect(kept.status).toBe(200)
    expect(long.equals(kept.body)).toBe(true)
  })

  test('it is always saved, and never opened', async () => {
    const name = `Año 1 (la "de" l'Àlex) 100%.pdf`
    const file = await attached('<script>', { name })
    const { body } = await send({ letter: [file] })
    const { headers } = await read(body.number, file.id)
    expect(headers).toMatchObject({
      'content-type': 'application/octet-stream',
      'content-length': '8',
      'x-content-type-options': 'nosniff',
      'cache-control': 'no-store',
    })
    const disposition = String(headers['content-disposition'])
    expect(disposition).toMatch(/^attachment; filename\*=UTF-8''[\w.%-]+$/)
    expect(decodeURIComponent(disposition.split("''")[1]!)).toBe(name)
  })

  test('its name cannot be a trick', async () => {
    const names = {
      '../../etc/carta.pdf': '..-..-etc-carta.pdf',
      'carta\u202Efdp.pdf': 'cartafdp.pdf',
      ' con\nlíneas.pdf ': 'conlíneas.pdf',
      [`${'larga'.repeat(100)}.pdf`]: `${'larga'.repeat(24)}.pdf`,
    }
    for (const [name, kept] of Object.entries(names)) expect((await attached('a', { name })).name).toBe(kept)
  })

  test('what its question does not take is refused', async () => {
    expect(await attach('a', { name: 'foto.png' })).toEqual(refused(422, 'other_kind'))
    expect(await attach('a', { name: 'juego.EXE', question: 'other' })).toEqual(refused(422, 'other_kind'))
    expect(await attach('', { question: 'other' })).toEqual(refused(422, 'empty_file'))
    expect(await attach(Buffer.alloc(3_000_001), { question: 'other' })).toEqual(refused(422, 'too_heavy'))
    // The question takes up to ten, and the installation up to five.
    expect(await attach(Buffer.alloc(5_000_001))).toEqual(refused(422, 'too_heavy'))
    expect(await attach('a', { question: 'name' })).toEqual(refused(404, 'not_found'))
    expect(await attach('a', { question: 'none' })).toEqual(refused(404, 'not_found'))
    expect(
      (await ask('/api/forms/aid/files?question=other&name=a&version=1', { method: 'POST' })).status,
    ).toBe(422)
    expect(
      (
        await ask('/api/forms/aid/files?question=other&name=a&version=1', {
          method: 'POST',
          payload: { a: 1 },
        })
      ).status,
    ).toBe(415)
    expect(await countOf('files')).toBe(0)
    expect(antivirus.read).toEqual([])
  })

  test('one with a virus is not kept, and it is written without saying whose it is', async () => {
    expect(await attach('a virus', { name: 'privado.pdf' })).toEqual(refused(422, 'infected'))
    expect(await countOf('files')).toBe(0)
    expect(log).toContain('"virus":"Pretend-Signature"')
    expect(log).not.toContain('privado')
  })

  test('if it is not known whether it has a virus, it is not kept', async () => {
    for (const content of ['it fails', 'it leaves'])
      expect(await attach(content)).toEqual(refused(503, 'not_scanned'))
    const from = startApp(database, { attachments: { limit: 5, scan: connectAntivirus('127.0.0.1:1') } })
    expect(await attach('a', { from })).toEqual(refused(503, 'not_scanned'))
    expect(await countOf('files')).toBe(0)
    expect(log).toContain('could not be scanned')
  })

  test('an installation that does not take files says so, and nobody can ask for them', async () => {
    const from = startApp(database)
    expect((await ask('/api/installation', { from })).body).not.toHaveProperty('files')
    expect((await ask('/api/installation')).body.files).toEqual({ limit: 5, areScanned: true })
    expect(await attach('a', { from })).toEqual(refused(409, 'no_files'))

    const { slug } = (await ask('/api/manage/forms', { account: ines, method: 'POST', payload: { form } }))
      .body
    const publish = (asked: Asked) =>
      ask(`/api/manage/forms/${slug}/versions`, {
        account: ines,
        method: 'POST',
        payload: { revision: 1 },
        ...asked,
      })
    expect(await publish({ from })).toEqual(refused(409, 'no_files'))
    expect((await publish({})).status).toBe(201)
  })

  test('nobody fills the disk', async () => {
    const from = startApp(database, { attachments: { limit: 5 }, limits: { files: createLimit(4, 60) } })
    expect((await attach(Buffer.alloc(2_500_000, 1), { from })).status).toBe(201)
    expect((await attach('a', { from })).status).toBe(201)
    const { status, body, headers } = await attach('a', { from })
    expect({ status, body }).toEqual({ status: 429, body: { error: 'too_many_requests' } })
    expect(Number(headers['retry-after'])).toBeGreaterThan(0)
  })

  test('who leaves in the middle leaves nothing', async () => {
    await app.listen({ host: '127.0.0.1', port: 0 })
    const { port } = app.server.address() as AddressInfo
    const sending = request({
      port,
      method: 'POST',
      path: '/api/forms/aid/files?version=1&question=letter&name=a.pdf',
      headers: { 'content-type': 'application/octet-stream', 'content-length': 4_000_000 },
    })
    sending.on('error', () => undefined)
    sending.write(Buffer.alloc(2_000_000, 1))
    await expect.poll(() => countOf('file_pieces')).toBeGreaterThan(0)
    sending.destroy()
    await expect.poll(() => countOf('files')).toBe(0)
    expect(log).not.toContain('"level":50')
  })

  test('a long one that is refused half way has its answer', async () => {
    const { port } = app.server.address() as AddressInfo
    const status = await new Promise((resolve, reject) => {
      // It does not say how long it is.
      const sending = request(
        {
          port,
          method: 'POST',
          path: '/api/forms/aid/files?version=1&question=other&name=a.bin',
          headers: { 'content-type': 'application/octet-stream' },
        },
        (response) => {
          response.resume()
          resolve(response.statusCode)
        },
      )
      sending.on('error', reject)
      for (let sent = 0; sent < 5; sent++) sending.write(Buffer.alloc(1_000_000, 1))
      sending.end()
    })
    expect(status).toBe(422)
    expect(await countOf('files')).toBe(0)
  })
})

describe('to send them', () => {
  test('what the browser says of a file is not believed', async () => {
    const file = await attached()
    const { body } = await send({ letter: [{ ...file, name: 'otra.pdf', size: 1 }] })
    expect((await received(body.number)).letter).toEqual([
      expect.objectContaining({ name: 'carta.pdf', size: 9 }),
    ])
  })

  test('one that is not there, that is of another form or that was already sent cannot be sent', async () => {
    const gone = { id: randomUUID(), name: 'carta.pdf', size: 9 }
    expect(await send({ letter: [gone] })).toEqual(refused(422, 'files_gone'))

    const file = await attached()
    await publishForm(database, 'other', form, await keepPerson(database, ines))
    const payload = { version: 1, key: randomUUID(), answers: { letter: [file] } }
    expect(await ask('/api/forms/other/submissions', { method: 'POST', payload })).toEqual(
      refused(422, 'files_gone'),
    )
    expect((await send({ letter: [file] })).status).toBe(201)
    expect(await send({ letter: [file] })).toEqual(refused(422, 'files_gone'))
  })

  test('one of a question cannot be in another that does not take it', async () => {
    const file = await attached('a', { name: 'foto.png', question: 'other' })
    expect(await send({ letter: [file] })).toEqual(refused(422, 'invalid_answers'))
  })

  test('to send the same thing again gives the same number', async () => {
    const key = randomUUID()
    const answers = { letter: [await attached()] }
    const first = await send(answers, { key })
    const second = await send(answers, { key })
    expect([first.status, second.status]).toEqual([201, 200])
    expect(second.body.number).toBe(first.body.number)
  })

  test('who thinks better of it takes it away, but not what was already sent', async () => {
    const file = await attached()
    const remove = () => ask(`/api/files/${file.id}`, { method: 'DELETE' })
    const { body } = await send({ letter: [file] })
    expect((await remove()).status).toBe(204)
    expect((await read(body.number, file.id)).status).toBe(200)

    const other = await attached()
    expect((await ask(`/api/files/${other.id}`, { method: 'DELETE' })).status).toBe(204)
    expect(await countOf('files')).toBe(1)
    expect(log).not.toContain(other.id)
  })

  test('the ones that nobody sends go after a week', async () => {
    const [sentFile, old] = [await attached(), await attached()]
    await send({ letter: [sentFile] })
    await database.query(`update files set arrived_at = now() - interval '8 days'`)
    await attached()
    await removeUnsent(database)
    expect(await countOf('files')).toBe(2)
    expect(await send({ letter: [old] })).toEqual(refused(422, 'files_gone'))
  })
})

describe('to read them', () => {
  test('only who can see the answer, and only from it', async () => {
    const files = [await attached('una'), await attached('otra')]
    const [first, second] = await Promise.all(files.map((file) => send({ letter: [file] })))
    const [one, other] = files.map(({ id }) => id) as [string, string]
    expect((await read(first!.body.number, one)).body.toString()).toBe('una')
    expect((await read(second!.body.number, other)).body.toString()).toBe('otra')
    expect(await read(first!.body.number, other)).toEqual(refused(404, 'not_found'))
    expect(await read(first!.body.number, one, marcos)).toEqual(refused(403, 'not_shared'))
    const url = `/api/manage/forms/aid/submissions/${first!.body.number}/files/${one}`
    expect(await ask(url)).toEqual(refused(401, 'not_signed_in'))
    // Without its name, nobody has it as its own.
    expect(await ask(`/api/submissions/${first!.body.number}/files/${one}`, { account: marcos })).toEqual(
      refused(404, 'not_found'),
    )
  })

  test('who sent it with its account, too', async () => {
    await set({ needsAccount: true })
    expect(await attach('a')).toEqual(refused(401, 'not_signed_in'))
    const file = await attached('mía', { account: marcos })
    const { body } = await send({ letter: [file] }, { account: marcos })
    const url = `/api/submissions/${body.number}/files/${file.id}`
    expect((await ask(url, { account: marcos })).body.toString()).toBe('mía')
    expect(await ask(url, { account: ines })).toEqual(refused(404, 'not_found'))
    expect(await ask(url)).toEqual(refused(401, 'not_signed_in'))
  })

  test('in the downloads there are their names', async () => {
    const files = [await attached('a', { name: 'una.pdf' }), await attached('b', { name: 'dos.pdf' })]
    await send({ letter: files })
    const { body } = await ask('/api/manage/forms/aid/submissions.csv', { account: ines })
    expect(body.toString()).toContain('una.pdf / dos.pdf')
  })

  test('who has sent them downloads all of them, in the folder of each submission', async () => {
    await set({ needsAccount: true })
    const { number } = (
      await send({ letter: [await attached('a', { account: marcos })] }, { account: marcos })
    ).body
    await send({ letter: [await attached('b', { account: ines })] }, { account: ines })
    expect((await ask('/api/submissions', { account: marcos })).body.filesSize).toBe(1)
    const { headers, body } = await ask('/api/submissions.zip?lang=gl', { account: marcos })
    expect(headers['content-disposition']).toBe('attachment; filename="os-meus-envios.zip"')
    expect(headers['content-length']).toBe(`${body.length}`)
    expect(
      Object.entries(unzipSync(body)).map(([path, content]) => [path, Buffer.from(content).toString()]),
    ).toEqual([[`${number} Ayudas/Carta - carta.pdf`, 'a']])
  })

  test('all of them in a `.zip`, each one in the folder of its submission', async () => {
    const zipOf = async (search = '', question = '') => {
      const url = `/api/manage/forms/aid/submissions.zip?search=${search}&timeZone=Europe/Madrid&question=${question}`
      const { headers, body, status } = await ask(url, { account: ines })
      expect(status).toBe(200)
      expect(headers['content-length']).toBe(`${body.length}`)
      expect(headers['content-disposition']).toBe('attachment; filename="aid-ficheros.zip"')
      return Object.entries(unzipSync(body)).map(([path, content]) => [path, Buffer.from(content).toString()])
    }
    const large = 'Una prueba. '.repeat(200_000)
    const letters = [await attached('a', { name: 'Una.pdf' }), await attached('b', { name: 'una.pdf' })]
    const other = await attached(large, { question: 'other', name: '¿qué? <1>.txt' })
    const { number } = (await send({ letter: letters, other: [other], name: 'Ana' })).body
    const second = (await send({ letter: [await attached('c')], name: 'Hugo' })).body.number
    // Nobody has sent it.
    await attached('d')

    const table = (search: string) =>
      ask(`/api/manage/forms/aid/submissions?search=${search}`, { account: ines })
    expect((await table('')).body.filesSize).toBe(large.length + 3)
    expect((await table('hugo')).body.filesSize).toBe(1)
    expect(await zipOf('hugo')).toEqual([[`${second}/Carta - carta.pdf`, 'c']])
    expect(new Map((await zipOf()) as [string, string][])).toEqual(
      new Map([
        [`${second}/Carta - carta.pdf`, 'c'],
        [`${number}/Carta - Una.pdf`, 'a'],
        [`${number}/Carta - una (2).pdf`, 'b'],
        [`${number}/Lo demás - ¿qué 1.txt`, large],
      ]),
    )
    expect(await zipOf('', 'other')).toEqual([[`${number}/Lo demás - ¿qué 1.txt`, large]])
    const address = '/api/manage/forms/aid/submissions.zip'
    expect(await ask(address, { account: marcos })).toEqual(refused(403, 'not_shared'))
    expect(await ask(address)).toEqual(refused(401, 'not_signed_in'))
    expect(await ask(`${address}?timeZone=Nowhere/City`, { account: ines })).toEqual(
      refused(400, 'invalid_request'),
    )
  })
})

describe('to change what was sent', () => {
  test('one stays, another goes, and there is a new one', async () => {
    await set({ needsAccount: true, allowsChanges: true })
    const account = marcos
    const [stays, goes] = [await attached('queda', { account }), await attached('fuera', { account })]
    const { number } = (await send({ letter: [stays, goes] }, { account })).body
    const to = `/api/submissions/${number}/files`
    expect(await attach('a', { to, account: ines })).toEqual(refused(404, 'not_found'))
    const fresh = await attached('nueva', { to, account, name: 'nueva.pdf' })
    const change = (letter: object[]) =>
      ask(`/api/submissions/${number}`, {
        account,
        method: 'PUT',
        payload: { version: 1, answers: { letter } },
      })
    expect((await change([stays, fresh])).status).toBe(200)
    expect((await received(number)).letter.map(({ id }: SentFile) => id)).toEqual([stays.id, fresh.id])
    expect((await read(number, goes.id)).status).toBe(404)
    expect((await read(number, fresh.id)).body.toString()).toBe('nueva')
    expect(await countOf('files')).toBe(2)
    expect(await change([goes])).toEqual(refused(422, 'files_gone'))

    await set({ allowsChanges: false })
    expect(await attach('a', { to, account })).toEqual(refused(409, 'not_changeable'))
  })
})

const start = async (account?: Account) =>
  (await ask('/api/forms/aid/attempts', { account, method: 'POST', payload: { isAnonymous: false } })).body
    .id as string

describe('with a time limit', () => {
  test('what was attached is sent with the rest when the time is over', async () => {
    await set({ timeLimit: 30 })
    expect(await attach('a')).toEqual(refused(409, 'not_started'))
    const id = await start()
    const to = `/api/attempts/${id}/files`
    const file = await attached('a tiempo', { to })
    const answers = { letter: [file, { id: randomUUID(), name: 'no-está.pdf', size: 1 }] }
    expect((await ask(`/api/attempts/${id}`, { method: 'PUT', payload: { answers } })).status).toBe(200)
    expect(await ask(`/api/attempts/${id}/finish`, { method: 'POST', payload: { answers } })).toEqual(
      refused(422, 'files_gone'),
    )
    await database.query(`update attempts set started_at = started_at - interval '1 hour'`)
    expect(await attach('tarde', { to })).toEqual(refused(410, 'time_over'))
    await finishOverdue({ database, sendsEmail: false }, (error) => {
      throw error
    })
    const { receipt } = (await ask(`/api/attempts/${id}`)).body
    expect((await received(receipt.number)).letter.map(({ name }: SentFile) => name)).toEqual(['carta.pdf'])
    expect((await read(receipt.number, file.id)).body.toString()).toBe('a tiempo')
  })

  test('nobody attaches to what somebody else is answering', async () => {
    await set({ timeLimit: 30, needsAccount: true })
    const to = `/api/attempts/${await start(marcos)}/files`
    expect(await attach('a', { to, account: ines })).toEqual(refused(410, 'time_over'))
    expect((await attach('a', { to, account: marcos })).status).toBe(201)
  })
})
