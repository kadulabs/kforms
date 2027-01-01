import type { AnsweredForm, ManagedSubmission, Receipt, Reply, StateMove } from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { sendReplies } from '../src/reply-emails.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, pretendEmail, publicUrl, startApp } from './start-app.ts'

// To tell who has asked for something that there is news, and to read it with a link if it has sent it without its account.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Préstamo de una sala',
  responsible: 'Servicio de Espacios',
  contact: 'espacios@example.org',
  request: true,
  translations: { en: { offered: true, texts: { title: { text: 'Borrowing a room' } } } },
  pages: [
    {
      id: 'room',
      title: '',
      blocks: [
        {
          id: 'what',
          questions: [
            { id: 'why', type: 'text', label: 'Para qué' },
            { id: 'email', type: 'email', label: 'Tu correo' },
          ],
        },
      ],
    },
  ],
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let sent: Message[] = []

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { email: pretendEmail })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'room', form, await keepPerson(database, ines))
  sent = []
})

const deliver = () =>
  sendReplies({
    database,
    email: {
      send: async (message: Message) => {
        sent.push(message)
      },
    },
    institution: 'Universidad de Ejemplo',
    publicUrl,
    timeZone: 'Europe/Madrid',
  })

interface Sending {
  account?: typeof marcos
  language?: string
  isAnonymous?: boolean
  from?: typeof app
}
async function send(
  answers: Record<string, unknown> = {},
  { account, language, isAnonymous = false, from = app }: Sending = {},
) {
  const response = await from.inject({
    method: 'POST',
    url: '/api/forms/room/submissions',
    payload: {
      version: 1,
      key: randomUUID(),
      answers: { why: 'Un examen', ...answers },
      language,
      isAnonymous,
    },
    ...(account && { headers: await headersOf(database, account) }),
  })
  expect(response.statusCode).toBe(201)
  return response.json() as Receipt
}
const manage = '/api/manage/forms/room/submissions'
const move = async (number: string, moved: Partial<StateMove>, from = app) => {
  const response = await from.inject({
    method: 'PUT',
    url: `${manage}/${number}/state`,
    headers: await headersOf(database, ines),
    payload: { from: 'received', isEmailed: true, ...moved },
  })
  expect(response.statusCode).toBe(200)
}
const read = async (number: string, from = app) => {
  const headers = await headersOf(database, ines)
  return ((await from.inject({ url: `${manage}/${number}`, headers })).json() as ManagedSubmission).request!
}
const open = async (code: string | undefined) => {
  const response = await app.inject({ url: `/api/replies/${code}` })
  return { status: response.statusCode, body: response.json() as Reply }
}
const codeIn = (message: Message | undefined) => /\/reply\/([\w-]+)/.exec(message?.text ?? '')?.[1]
const reason = 'Ese día hay exámenes.'

describe('with an account', () => {
  beforeEach(() => database.query('update forms set needs_account = true'))

  test('an email says that there is news, and not what has been decided nor by who', async () => {
    const receipt = await send({}, { account: marcos })
    expect(receipt.code).toBeUndefined()
    expect(await read(receipt.number)).toMatchObject({ reader: 'account', email: 'marcos@example.org' })
    await move(receipt.number, { state: 'denied', message: reason })
    await deliver()
    expect(sent).toHaveLength(1)
    const [message] = sent as [Message]
    expect(message).toMatchObject({
      to: 'marcos@example.org',
      subject: 'Hay novedades en tu solicitud: Préstamo de una sala',
      replyTo: { name: 'Servicio de Espacios', address: 'espacios@example.org' },
    })
    expect(message.text).toContain(`Ver en qué está:\n${publicUrl}/sent/${receipt.number}`)
    for (const secret of [reason, 'Denegada', 'denegado', 'Un examen', 'Inés'])
      expect(`${message.text} ${message.html}`).not.toContain(secret)
    expect((await read(receipt.number)).changes).toMatchObject([{ state: { id: 'denied' }, isEmailed: true }])
    await deliver()
    expect(sent).toHaveLength(1)
  })

  test('the address of an account that nobody has checked does not receive anything', async () => {
    const { number } = await send({ email: 'otra@example.org' }, { account: marcos })
    await database.query('update users set is_email_verified = false')
    expect((await read(number)).email).toBeUndefined()
    await move(number, { state: 'accepted' })
    await deliver()
    expect(sent).toEqual([])
    expect((await read(number)).changes).toMatchObject([{ state: { id: 'accepted' }, isEmailed: false }])
  })

  test('without asking for it, nobody receives anything', async () => {
    const { number } = await send({}, { account: marcos })
    await move(number, { state: 'accepted', isEmailed: false })
    await deliver()
    expect(sent).toEqual([])
  })

  test('if there is something else before it is sent, one is enough', async () => {
    const { number } = await send({}, { account: marcos })
    await move(number, { state: 'denied', message: reason })
    await move(number, { from: 'denied', state: 'reviewing' })
    await move(number, { from: 'reviewing', state: 'accepted' })
    await deliver()
    expect(sent).toHaveLength(1)
  })
})

describe('without an account', () => {
  test('the link is there as soon as it is sent, and it says in what state it is', async () => {
    const { number, code, isNamed } = await send()
    expect({ isNamed, code }).toEqual({
      isNamed: false,
      code: expect.stringMatching(/^[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}$/),
    })
    expect(await read(number)).toMatchObject({ reader: 'link' })
    expect((await open(code)).body).toMatchObject({ number, stateChanges: [{ id: 'received' }] })

    await move(number, { state: 'reviewing', message: 'Lo mira Marcos.' })
    await move(number, { from: 'reviewing', state: 'denied', message: reason })
    const { status, body } = await open(code)
    expect(status).toBe(200)
    expect(body.stateChanges).toMatchObject([
      { id: 'denied', message: reason },
      { id: 'reviewing' },
      { id: 'received' },
    ])
    for (const secret of ['Lo mira Marcos', 'Inés']) expect(JSON.stringify(body)).not.toContain(secret)
  })

  test('the same link arrives where its person wrote its email', async () => {
    const { number, code } = await send({ email: 'lucia@example.org' })
    expect(await read(number)).toMatchObject({ reader: 'link', email: 'lucia@example.org' })
    await move(number, { state: 'accepted' })
    await deliver()
    expect(sent[0]).toMatchObject({ to: 'lucia@example.org' })
    expect(codeIn(sent[0])).toBe(code)
    expect(sent[0]!.text).toContain('Este enlace es sólo tuyo')
  })

  test('what arrived before it was a request receives its link with the first email', async () => {
    const { number } = await send({ email: 'lucia@example.org' })
    await database.query('update submissions set reply_code = null')
    await move(number, { state: 'accepted' })
    await deliver()
    expect((await open(codeIn(sent[0]))).body).toMatchObject({
      number,
      stateChanges: [{ id: 'accepted' }, {}],
    })
  })

  test('it is in the language in which it was answered', async () => {
    const { number } = await send({ email: 'lucia@example.org' }, { language: 'en' })
    await move(number, { state: 'accepted' })
    await deliver()
    expect(sent[0]!.subject).toBe('There is news about your request: Borrowing a room')
  })

  test('to send the same thing twice gives the same link', async () => {
    const payload = { version: 1, key: randomUUID(), answers: { why: 'Un examen' } }
    const again = async () =>
      (await app.inject({ method: 'POST', url: '/api/forms/room/submissions', payload })).json() as Receipt
    expect((await again()).code).toBe((await again()).code)
  })

  test('nobody can open it if the form is removed, or if it is no longer a request', async () => {
    const { code } = await send()
    await database.query('update forms set trashed_at = now()')
    expect((await open(code)).status).toBe(404)
    await database.query('update forms set trashed_at = null')
    expect((await open(code)).status).toBe(200)
    await database.query(`update form_versions set definition = definition - 'request'`)
    expect((await open(code)).status).toBe(404)
    expect((await open('2222-2222-2222')).status).toBe(404)
  })

  test('without a server of email, the link is enough', async () => {
    const quiet = startApp(database)
    const { number, code } = await send({ email: 'lucia@example.org' }, { from: quiet })
    expect(code).toBeDefined()
    expect(await read(number, quiet)).toMatchObject({ reader: 'link' })
    expect((await read(number, quiet)).email).toBeUndefined()
    await move(number, { state: 'accepted' }, quiet)
    await deliver()
    expect(sent).toEqual([])
    await quiet.close()
  })
})

test('of an anonymous one nobody knows who sent it, and who has its link reads what is said', async () => {
  await database.query('update forms set needs_account = true, is_anonymous = true')
  const { number, code } = await send({}, { account: marcos, isAnonymous: true })
  expect(await read(number)).toMatchObject({ reader: 'link' })
  await move(number, { state: 'accepted', message: 'La llave está en conserjería.', isTold: true })
  expect((await open(code)).body.stateChanges).toMatchObject([
    { message: 'La llave está en conserjería.' },
    {},
  ])
  const headers = await headersOf(database, marcos)
  const own = (await app.inject({ url: `/api/submissions/${number}`, headers })).json() as AnsweredForm
  expect(own).toEqual({ error: 'not_found' })
})

test('a form that is not a request gives no link', async () => {
  await database.query(`update form_versions set definition = definition - 'request'`)
  expect((await send()).code).toBeUndefined()
})

test('where there is no email to ask, the contact of the form is written', async () => {
  await database.query(
    `update form_versions set definition = jsonb_set(definition, '{contact}', '"Edificio de Gestión, planta 2"')`,
  )
  const { number } = await send({ email: 'lucia@example.org' })
  await move(number, { state: 'accepted' })
  await deliver()
  expect(sent[0]!.text).toContain('¿Tienes dudas? Pregunta aquí: Edificio de Gestión, planta 2')
  expect(sent[0]!.replyTo).toBeUndefined()
})
