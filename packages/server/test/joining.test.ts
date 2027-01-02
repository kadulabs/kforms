import type { JoinedRequest, ManagedSubmission, Receipt, Reply, SubmissionTable } from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { connectAntivirus } from '../src/antivirus.ts'
import { receiveEmail } from '../src/by-email.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { sendReplies } from '../src/reply-emails.ts'
import { createDatabase } from './database.ts'
import { emailWith, emailWithFiles } from './emails.ts'
import { startAntivirus } from './pretend-antivirus.ts'
import { headersOf, ines, marcos, publicUrl, startApp } from './start-app.ts'

// Vega writes two emails about the same thing, and Inés, who reviews them, makes them only one request.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Ayudas de matrícula',
  request: true,
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'what', type: 'text', label: 'Qué necesitas', multiline: true },
            { id: 'email', type: 'email', label: 'Tu correo' },
            {
              id: 'centre',
              type: 'choice',
              label: 'Centro',
              options: [
                { id: 'law', label: 'Derecho' },
                { id: 'arts', label: 'Artes' },
              ],
            },
          ],
        },
      ],
    },
  ],
  team: {
    id: 'team',
    title: '',
    blocks: [{ id: 'ours', questions: [{ id: 'file', type: 'text', label: 'Expediente' }] }],
  },
}
const address = 'solicitudes@example.org'
const vega = 'vega@example.org'

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let antivirus: Awaited<ReturnType<typeof startAntivirus>>
let attachments: NonNullable<Parameters<typeof receiveEmail>[0]['attachments']>

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  antivirus = await startAntivirus()
  attachments = { limit: 1, scan: connectAntivirus(antivirus.address) }
  app = startApp(database, { inbox: address, attachments, email: { send: async () => undefined } })
})
afterAll(async () => {
  await app.close()
  await antivirus.stop()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'ayudas', form, await keepPerson(database, ines))
  await database.query('update forms set takes_email = true')
})

type Method = 'GET' | 'PUT' | 'POST' | 'PATCH' | 'DELETE'
const ask = async <Body>(url: string, account?: typeof ines, method: Method = 'GET', payload?: object) => {
  const headers = account && (await headersOf(database, account))
  const response = await app.inject({
    url,
    method,
    ...(headers && { headers }),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.json() as Body }
}
const manage = '/api/manage/forms/ayudas'
const receive = (raw: Uint8Array) =>
  receiveEmail({ database, address, attachments, timeZone: 'Europe/Madrid' }, raw)
const table = async (search = '') =>
  (await ask<SubmissionTable>(`${manage}/submissions?search=${search}`, ines)).body.submissions
const read = async (number: string) =>
  (await ask<ManagedSubmission>(`${manage}/submissions/${number}`, ines)).body
/** It arrives by email, and it is the last one. */
const byEmail = async (text: string, from = `Vega Ruiz <${vega}>`) => {
  await receive(emailWith({ from, 'message-id': `<${randomUUID()}@example.org>` }, text))
  return (await table())[0]!.number
}
/** It is sent with the form. */
const byForm = async (answers: object) =>
  (
    await ask<Receipt>('/api/forms/ayudas/submissions', undefined, 'POST', {
      version: 1,
      key: randomUUID(),
      answers,
    })
  ).body.number
const join = (number: string, into: string, account = ines) =>
  ask<{ error?: string }>(`${manage}/submissions/${number}/joined`, account, 'POST', { into })
/** What is told of the requests that have arrived. */
const told = async () => {
  const sent: Message[] = []
  await sendReplies({
    database,
    email: { send: async (message: Message) => void sent.push(message) },
    institution: 'Universidad de Ejemplo',
    publicUrl,
    timeZone: 'Europe/Madrid',
    inbox: address,
  })
  return sent
}
const codeIn = ({ text }: Message) => /\/reply\/(\S+)/.exec(text)![1]!

describe('two requests of the same person', () => {
  test('are seen in each one, whatever way they arrived', async () => {
    const first = await byForm({ what: 'Una ayuda', email: 'Vega@example.org' })
    const other = await byForm({ what: 'Otra cosa', email: 'otra@example.org' })
    const second = await byEmail('Se me olvidaba una cosa.')
    expect((await read(second)).request).toMatchObject({
      canJoin: true,
      others: [{ number: first, state: { id: 'received' } }],
    })
    expect((await read(first)).request!.others).toMatchObject([{ number: second }])
    expect((await read(first)).request).not.toHaveProperty('canJoin')
    expect((await read(other)).request).not.toHaveProperty('others')
    expect((await read(await byForm({ what: 'Nadie' }))).request).not.toHaveProperty('others')
  })

  test('become one: what the email said is a message, with what came with it', async () => {
    const first = await byForm({ what: 'Una ayuda', email: vega })
    await receive(
      emailWithFiles({ subject: 'El papel' }, 'Aquí va el papel.\n\n> Hola.', [
        { name: 'papel.txt', content: 'Un papel.' },
      ]),
    )
    const { number } = (await table())[0]!
    await ask(`${manage}/submissions/${number}/notes`, ines, 'POST', { text: 'La he llamado.' })
    await ask(`${manage}/submissions/${number}/state`, ines, 'PUT', { from: 'received', state: 'reviewing' })
    expect((await join(number, first)).status).toBe(200)
    expect((await table()).map((each) => each.number)).toEqual([first])
    const found = await read(first)
    expect(found).toMatchObject({
      answers: { what: 'Una ayuda' },
      notes: [{ text: 'La he llamado.' }],
      request: {
        state: { id: 'received' },
        isUnanswered: true,
        messages: [
          {
            text: 'Aquí va el papel.',
            arrivedAs: number,
            email: { files: [{ name: 'papel.txt' }], lost: [] },
          },
        ],
      },
    })
    expect(found.request).not.toHaveProperty('others')
    expect(found.request!.messages[0]!.email).not.toHaveProperty('from')
    const [file] = found.request!.messages[0]!.email!.files
    const at = `${manage}/submissions/${first}/files/${file!.id}`
    const { statusCode, body } = await app.inject({ url: at, headers: await headersOf(database, ines) })
    expect([statusCode, body]).toEqual([200, 'Un papel.'])
    // Its number is still in what its person has, and it is found with it.
    expect((await table(number)).map((each) => each.number)).toEqual([first])
  })

  test('are still one for what arrives later', async () => {
    const first = await byForm({ what: 'Una ayuda', email: vega })
    await receive(emailWith({ 'message-id': '<second@example.org>' }, 'Otra cosa.'))
    const second = (await table())[0]!.number
    const [acknowledged] = await told()
    await join(second, first)
    const to = acknowledged!.replyTo!.address
    await receive(emailWith({ to, 'message-id': '<third@example.org>' }, 'Y otra más.'))
    const again = { 'message-id': '<fourth@example.org>', 'in-reply-to': '<second@example.org>' }
    await receive(emailWith(again, 'Y la última.'))
    expect((await read(first)).request!.messages.map(({ text }) => text)).toEqual([
      'Otra cosa.',
      'Y otra más.',
      'Y la última.',
    ])
    expect(await table()).toHaveLength(1)
  })

  test('can be joined one after another', async () => {
    const first = await byEmail('Uno.')
    const second = await byEmail('Dos.')
    const third = await byEmail('Tres.')
    const links = (await told()).map(codeIn)
    await join(third, second)
    // It is no longer only an email.
    expect((await join(second, first)).status).toBe(200)
    expect((await read(first)).request!.messages).toMatchObject([
      { text: 'Dos.', arrivedAs: second },
      { text: 'Tres.', arrivedAs: third },
    ])
    const results = await Promise.all(links.map((link) => ask<JoinedRequest>(`/api/replies/${link}`)))
    expect(results.map(({ status }) => status)).toEqual([200, 410, 410])
    expect(results[2]!.body).toEqual({
      error: 'joined',
      number: third,
      into: first,
      address: `/reply/${links[0]}`,
    })
    const mine = (await ask<Reply>(`/api/replies/${links[0]}`)).body
    expect(mine.messages).toMatchObject([
      { text: 'Dos.', arrivedAs: second, isYours: true },
      { text: 'Tres.', arrivedAs: third, isYours: true },
    ])
  })
})

describe('a request', () => {
  test('of another person can also be joined, but its link does not open the other one', async () => {
    const first = await byEmail('Uno.')
    const second = await byEmail('Dos.', 'otra@example.org')
    const [, link] = (await told()).map(codeIn)
    await join(second, first)
    expect((await read(first)).request!.messages).toMatchObject([{ email: { from: 'otra@example.org' } }])
    expect(await ask(`/api/replies/${link}`)).toEqual({
      status: 410,
      body: { error: 'joined', number: second, into: first },
    })
    expect((await ask(`/api/replies/${link}/messages`, undefined, 'POST', { text: 'Hola' })).status).toBe(404)
  })

  test('with an account is opened with it', async () => {
    await database.query('update forms set needs_account = true')
    const payload = { version: 1, key: randomUUID(), answers: { what: 'Una ayuda' }, isAnonymous: false }
    const { body } = await ask<Receipt>('/api/forms/ayudas/submissions', marcos, 'POST', payload)
    const second = await byEmail('Dos.', marcos.email)
    const [link] = (await told()).map(codeIn)
    await join(second, body.number)
    expect((await ask(`/api/replies/${link}`)).body).toMatchObject({ address: `/sent/${body.number}` })
  })

  test('is not joined if something would be lost, or if there is no other', async () => {
    const first = await byEmail('Uno.')
    const sent = await byForm({ what: 'Una ayuda', email: vega })
    expect(await join(sent, first)).toMatchObject({ status: 409, body: { error: 'changed' } })
    const second = await byEmail('Dos.')
    expect(await join(second, second)).toMatchObject({ status: 422, body: { error: 'unknown_request' } })
    expect((await join(second, 'XXXX-XXXX')).status).toBe(422)
    expect((await join('XXXX-XXXX', first)).status).toBe(404)
    await ask(`${manage}/submissions/${second}/team`, ines, 'PUT', { revision: 0, answers: { file: '27/1' } })
    expect((await read(second)).request).not.toHaveProperty('canJoin')
    expect((await join(second, first)).status).toBe(409)
    const third = await byEmail('Tres.')
    await ask(`${manage}/submissions/${third}/state`, ines, 'PUT', { from: 'received', state: 'accepted' })
    expect((await join(third, first)).status).toBe(409)
    expect(await table()).toHaveLength(4)
  })

  test('is only joined by who can see both', async () => {
    const first = await byForm({ what: 'Una ayuda', centre: { option: 'law' } })
    const other = await byForm({ what: 'Una ayuda', centre: { option: 'arts' } })
    const second = await byEmail('Dos.')
    await database.query(
      `update submissions set answers = answers || '{"centre": {"option": "law"}}' where number = $1`,
      [second],
    )
    await keepPerson(database, marcos)
    await ask(`${manage}/members`, ines, 'POST', {
      email: marcos.email,
      role: 'partial',
      part: { question: 'centre', options: ['law'] },
    })
    expect((await join(second, other, marcos)).status).toBe(422)
    expect((await join(second, first, marcos)).status).toBe(200)
  })

  test('that had been answered does not wait for another answer', async () => {
    const first = await byForm({ what: 'Una ayuda', email: vega })
    const second = await byEmail('Dos.')
    await ask(`${manage}/submissions/${second}/messages`, ines, 'POST', { text: 'Ya lo miramos.' })
    await join(second, first)
    const { request } = await read(first)
    expect(request).not.toHaveProperty('isUnanswered')
    expect(request!.messages.map(({ text }) => text)).toEqual(['Dos.', 'Ya lo miramos.'])
  })
})
