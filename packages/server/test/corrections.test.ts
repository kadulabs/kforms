import type {
  AnsweredForm,
  ArrivedFile,
  ChangeableForm,
  ManagedSubmission,
  OwnSubmissionList,
  Receipt,
  Reply,
  StateMove,
  SubmissionTable,
} from '@kaduforms/api'
import { dayIn, type Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { sendReplies } from '../src/reply-emails.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, pretendEmail, publicUrl, startApp } from './start-app.ts'

// To ask who has sent a request to correct something of it. It sends it Marcos, and Inés reviews it.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Ayudas de viaje',
  contact: 'ayudas@example.org',
  request: true,
  pages: [
    {
      id: 'trip',
      title: '',
      blocks: [
        {
          id: 'what',
          questions: [
            { id: 'why', type: 'text', label: 'Para qué', required: true },
            { id: 'nights', type: 'number', label: 'Noches' },
            { id: 'invoice', type: 'file', label: 'Factura' },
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

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { email: pretendEmail, attachments: { limit: 5 } })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'aid', form, await keepPerson(database, ines))
  await database.query('update forms set needs_account = true')
})

type Method = 'GET' | 'PUT' | 'POST'
const ask = async (
  url: string,
  { account, method = 'GET', payload }: { account?: typeof marcos; method?: Method; payload?: object } = {},
) => {
  const headers = account && (await headersOf(database, account))
  const response = await app.inject({
    url,
    method,
    ...(headers && { headers }),
    ...(payload && { payload }),
  })
  const isJson = `${response.headers['content-type']}`.includes('json')
  return { status: response.statusCode, body: (isJson ? response.json() : response.body) as unknown }
}
const manage = '/api/manage/forms/aid/submissions'
const asMarcos = { account: marcos }
const send = async (answers: object = {}, account: typeof marcos | undefined = marcos) => {
  const payload = {
    version: 1,
    key: randomUUID(),
    answers: { why: 'Un congreso', nights: 2, ...answers },
    isAnonymous: false,
  }
  const { status, body } = await ask('/api/forms/aid/submissions', {
    ...(account && { account }),
    method: 'POST',
    payload,
  })
  expect(status).toBe(201)
  return body as Receipt
}
const inDays = (days: number) => dayIn('Europe/Madrid', new Date(Date.now() + days * 86_400_000))
const move = (number: string, moved: Partial<StateMove>) =>
  ask(`${manage}/${number}/state`, { account: ines, method: 'PUT', payload: { from: 'received', ...moved } })
const asked = { nights: 'El congreso sólo dura una noche.' }
const askFor = async (number: string, moved: Partial<StateMove> = {}) => {
  const answer = await move(number, { state: 'correcting', asked, until: inDays(3), ...moved })
  expect(answer).toEqual({ status: 200, body: { state: 'correcting' } })
}
const read = async (number: string) =>
  (await ask(`${manage}/${number}`, { account: ines })).body as ManagedSubmission
const table = async () => (await ask(manage, { account: ines })).body as SubmissionTable
const own = async (number: string) => (await ask(`/api/submissions/${number}`, asMarcos)).body as AnsweredForm
const toCorrect = async (address: string, as: object = {}) => {
  const { status, body } = await ask(`${address}/change`, as)
  return { status, body: body as ChangeableForm }
}
const correct = (number: string, answers: object, message?: string) =>
  ask(`/api/submissions/${number}`, {
    account: marcos,
    method: 'PUT',
    payload: { version: 1, answers: { why: 'Un congreso', nights: 2, ...answers }, message },
  })
const usual = (id: string, phase: string) => ({ id, kind: id, phase })
const publishAnother = (next: Form) =>
  database.query(
    `with version as (
      insert into form_versions (form_id, number, definition) select id, 2, $1 from forms returning form_id
    ) update forms set published_version = 2 from version where id = form_id`,
    [JSON.stringify(next)],
  )
const end = () => database.query(`update submissions set correct_until = now() - interval '1 minute'`)

describe('to ask for it', () => {
  test('says what, why and until when', async () => {
    const { number } = await send()
    await askFor(number, { message: ' Mira también la factura. ' })
    const { request, answers } = await read(number)
    expect(request).toMatchObject({ state: { id: 'correcting', phase: 'waiting' } })
    expect(request!.next.map(({ id }) => id)).toEqual(['correcting', 'reviewing', 'denied', 'accepted'])
    expect(request!.changes).toEqual([
      {
        state: usual('correcting', 'waiting'),
        at: expect.any(String),
        by: { name: 'Inés Robledo', isYou: true },
        message: 'Mira también la factura.',
        isTold: true,
        isEmailed: false,
        asked,
        until: expect.any(String),
      },
    ])
    // Until the last minute of that day, where the installation is.
    const until = new Date(request!.changes[0]!.until!)
    expect(dayIn('Europe/Madrid', until)).toBe(inDays(3))
    expect(dayIn('Europe/Madrid', new Date(until.getTime() + 60_000))).toBe(inDays(4))
    expect(answers).toMatchObject({ nights: 2 })
  })

  test('can be only a message, and the last day can be today', async () => {
    const { number } = await send()
    await askFor(number, { asked: {}, message: 'Falta el programa del congreso.', until: inDays(0) })
    expect((await own(number)).correction).toEqual({
      asked: {},
      message: 'Falta el programa del congreso.',
      until: expect.any(String),
      isOver: false,
    })
  })

  test.each([
    ['without saying what', { asked: {} }, 'no_reason'],
    ['without saying why', { asked: { nights: ' ' } }, 'no_reason'],
    ['of something that was not asked', { asked: { days: 'Son dos.' } }, 'unknown_question'],
    ['without a last day', { until: undefined }, 'invalid_until'],
    ['until a day that is past', { until: inDays(-1) }, 'invalid_until'],
    ['until a day of another century', { until: '2207-01-15' }, 'invalid_until'],
  ])('is not done %s', async (_name, moved, error) => {
    const { number } = await send()
    const next = { state: 'correcting', asked, until: inDays(3), ...moved } as Partial<StateMove>
    expect(await move(number, next)).toEqual({
      status: 422,
      body: { error },
    })
    expect((await read(number)).request).toMatchObject({ state: { id: 'received' }, changes: [] })
  })

  test('is not done if nobody can correct it', async () => {
    await database.query('update forms set needs_account = false')
    const { number } = await send({}, undefined)
    await database.query('update submissions set reply_code = null')
    expect((await read(number)).request!.next.map(({ id }) => id)).not.toContain('correcting')
    expect(await move(number, { state: 'correcting', asked, until: inDays(3) })).toEqual({
      status: 422,
      body: { error: 'unreachable' },
    })
  })

  test('can be asked for again, with more time, and nobody has to wait for it', async () => {
    const { number } = await send()
    await askFor(number)
    await askFor(number, { from: 'correcting', asked: { why: '¿Cuál?' }, until: inDays(9) })
    expect((await own(number)).correction).toMatchObject({ asked: { why: '¿Cuál?' }, isOver: false })
    await move(number, { from: 'correcting', state: 'reviewing' })
    expect(await own(number)).not.toHaveProperty('correction')
    expect((await toCorrect(`/api/submissions/${number}`, asMarcos)).status).toBe(409)
    expect((await read(number)).request!.changes.map(({ state }) => state.id)).toEqual([
      'correcting',
      'correcting',
      'reviewing',
    ])
  })

  test('is not to be reviewed until there is no more time', async () => {
    const [waiting, other] = [(await send()).number, (await send()).number]
    await askFor(waiting)
    expect((await table()).states).toContainEqual({ ...usual('correcting', 'waiting'), total: 1 })
    expect((await table()).submissions.find(({ number }) => number === waiting)).toMatchObject({
      state: { id: 'correcting' },
      correctUntil: expect.any(String),
    })
    expect(await read(other)).not.toHaveProperty('nextPending')
    await end()
    expect((await read(other)).nextPending).toBe(waiting)
  })
})

describe('to correct it', () => {
  test('sends it back to be reviewed, with what there was before', async () => {
    const { number } = await send()
    await askFor(number, { message: 'Mira la factura.' })
    const listed = (await ask('/api/submissions', asMarcos)).body as OwnSubmissionList
    expect(listed.submissions[0]).toMatchObject({
      state: { ...usual('correcting', 'waiting'), until: expect.any(String) },
      changes: 'never',
    })
    const { status, body } = await toCorrect(`/api/submissions/${number}`, asMarcos)
    expect(status).toBe(200)
    expect(body).toMatchObject({
      number,
      version: 1,
      isNewVersion: false,
      correction: { asked, message: 'Mira la factura.' },
      answers: { nights: 2 },
    })
    expect(new Date(body.closesAt!)).toEqual(new Date(body.correction!.until))
    expect(await correct(number, { nights: 1 }, ' Me equivoqué. ')).toEqual({
      status: 200,
      body: { isCorrected: true },
    })
    const { request, answers, changedAt } = await read(number)
    expect(answers).toEqual({ why: 'Un congreso', nights: 1 })
    expect(changedAt).toEqual(expect.any(String))
    expect(request).toMatchObject({ state: { id: 'reviewing', phase: 'open' } })
    expect(request!.changes[1]).toEqual({
      state: usual('reviewing', 'open'),
      at: expect.any(String),
      message: 'Me equivoqué.',
      isTold: true,
      isEmailed: false,
      corrected: { nights: { before: 2, after: 1 } },
    })
    expect((await own(number)).stateChanges).toMatchObject([
      { id: 'reviewing', message: 'Me equivoqué.', isYours: true },
      { id: 'correcting', asked, message: 'Mira la factura.' },
      { id: 'received' },
    ])
    // Only once.
    expect((await correct(number, { nights: 3 })).status).toBe(409)
  })

  test('tells it to who receives an email with each submission', async () => {
    const { number } = await send()
    await database.query(
      `insert into notices (form_id, user_id) select forms.id, users.id from forms, users where users.email = $1`,
      [ines.email],
    )
    await askFor(number)
    await correct(number, { nights: 1 })
    const { rows } = await database.query('select changes from notices')
    expect(rows).toEqual([{ changes: 1 }])
  })

  test('can be to answer something, or to leave it blank', async () => {
    const { number } = await send({ email: 'marcos@example.org' })
    await askFor(number)
    await correct(number, { nights: undefined, why: 'Un curso' })
    expect((await read(number)).request!.changes[1]!.corrected).toEqual({
      why: { before: 'Un congreso', after: 'Un curso' },
      nights: { before: 2 },
      email: { before: 'marcos@example.org' },
    })
  })

  test('changes something, or says why not', async () => {
    const { number } = await send()
    await askFor(number)
    expect(await correct(number, {})).toEqual({ status: 422, body: { error: 'nothing_changed' } })
    expect((await read(number)).request).toMatchObject({ state: { id: 'correcting' } })
    expect((await correct(number, {}, 'Fueron dos noches, por el horario de los trenes.')).status).toBe(200)
    const found = await read(number)
    expect(found).not.toHaveProperty('changedAt')
    expect(found.request!.changes[1]).toMatchObject({ corrected: {}, message: expect.any(String) })
  })

  test('has to be right, as the first time', async () => {
    const { number } = await send()
    await askFor(number)
    expect((await correct(number, { why: '' })).body).toEqual({ error: 'invalid_answers' })
  })

  test('can be done although the form is closed, but not when the time is over', async () => {
    const { number } = await send()
    await askFor(number)
    await database.query('update forms set closed_at = now()')
    expect((await toCorrect(`/api/submissions/${number}`, asMarcos)).status).toBe(200)
    await end()
    expect((await toCorrect(`/api/submissions/${number}`, asMarcos)).status).toBe(409)
    expect((await correct(number, { nights: 1 })).status).toBe(409)
    expect((await own(number)).correction).toMatchObject({ isOver: true })
  })

  test('cannot be done if the university has suspended the form', async () => {
    const { number } = await send()
    await askFor(number)
    await database.query('update forms set stopped_at = now()')
    expect((await correct(number, { nights: 1 })).status).toBe(409)
  })

  test('is of the version that was answered', async () => {
    await database.query('update forms set allows_changes = true')
    const { number } = await send()
    await publishAnother({ ...form, title: 'Otras ayudas' })
    expect((await toCorrect(`/api/submissions/${number}`, asMarcos)).body).toMatchObject({ version: 2 })
    await askFor(number)
    expect((await toCorrect(`/api/submissions/${number}`, asMarcos)).body).toMatchObject({
      version: 1,
      isNewVersion: false,
      form: { title: 'Ayudas de viaje' },
    })
    // It had already opened the other one.
    const payload = { version: 2, answers: { why: 'Un congreso', nights: 1 } }
    expect(await ask(`/api/submissions/${number}`, { ...asMarcos, method: 'PUT', payload })).toEqual({
      status: 409,
      body: { error: 'not_changeable' },
    })
  })

  test('keeps the file that there was before', async () => {
    const attach = async (address: string, name: string) => {
      const response = await app.inject({
        method: 'POST',
        url: `${address}/files?question=invoice&version=1&name=${name}`,
        headers: {
          ...(await headersOf(database, marcos)),
          'content-type': 'application/octet-stream',
          'content-length': '3',
        },
        payload: Buffer.from('abc'),
      })
      expect(response.statusCode).toBe(201)
      const { id, name: kept, size } = response.json() as ArrivedFile
      return { id, name: kept, size }
    }
    const before = await attach('/api/forms/aid', 'billete.pdf')
    const { number } = await send({ invoice: [before] })
    expect(
      (await app.inject({ method: 'POST', url: `/api/submissions/${number}/files` })).statusCode,
    ).not.toBe(201)
    await askFor(number, { asked: { invoice: 'No es la factura.' } })
    const after = await attach(`/api/submissions/${number}`, 'factura.pdf')
    expect((await correct(number, { invoice: [after] })).status).toBe(200)
    const { answers, request } = await read(number)
    expect(answers.invoice).toEqual([after])
    expect(request!.changes[1]!.corrected).toEqual({ invoice: { before: [before], after: [after] } })
    for (const { id } of [before, after])
      expect((await ask(`${manage}/${number}/files/${id}`, { account: ines })).status).toBe(200)
  })

  test('is only for who has sent it', async () => {
    const { number } = await send()
    await askFor(number)
    expect((await toCorrect(`/api/submissions/${number}`, { account: ines })).status).toBe(404)
    expect((await toCorrect(`/api/submissions/${number}`)).status).toBe(401)
  })
})

describe('without an account', () => {
  beforeEach(() => database.query('update forms set needs_account = false'))

  test('is done with the link of the request', async () => {
    const { number, code } = await send({}, undefined)
    const address = `/api/replies/${code}`
    expect((await toCorrect(address)).status).toBe(409)
    await askFor(number)
    expect((await ask(address)).body as Reply).toMatchObject({ correction: { asked, isOver: false } })
    expect((await toCorrect(address)).body).toMatchObject({ number, answers: { nights: 2 } })
    const payload = { version: 1, answers: { why: 'Un congreso', nights: 1 } }
    expect(await ask(address, { method: 'PUT', payload })).toEqual({
      status: 200,
      body: { isCorrected: true },
    })
    expect((await read(number)).answers).toMatchObject({ nights: 1 })
    expect((await ask(address, { method: 'PUT', payload })).status).toBe(409)
    expect((await ask('/api/replies/2345-6789-ABCD', { method: 'PUT', payload })).status).toBe(404)
  })

  test('an email says that there is something to correct and until when, and not what', async () => {
    const sent: Message[] = []
    const deliver = () =>
      sendReplies({
        database,
        email: { send: async (message) => void sent.push(message) },
        institution: 'Universidad de Ejemplo',
        publicUrl,
        timeZone: 'Europe/Madrid',
      })
    const { number, code } = await send({ email: 'marcos@example.net' }, undefined)
    await askFor(number, { isEmailed: true })
    await deliver()
    expect(sent).toHaveLength(1)
    const [{ to, subject, text, html }] = sent as [Message]
    expect({ to, subject }).toEqual({
      to: 'marcos@example.net',
      subject: 'Tienes que corregir tu solicitud: Ayudas de viaje',
    })
    const last = new Date(`${inDays(3)}T12:00:00Z`).toLocaleDateString('es-ES', { dateStyle: 'long' })
    expect(text).toContain(`Puedes hacerlo hasta el ${last}, ese día incluido.`)
    expect(text).toContain(`Ver qué hay que corregir:\n${publicUrl}/reply/${code}`)
    expect(`${text} ${html}`).not.toMatch(/una noche|Noches|Inés/)

    // It is no longer asked for when it is going to be sent.
    await askFor(number, { from: 'correcting', isEmailed: true })
    await move(number, { from: 'correcting', state: 'reviewing' })
    await deliver()
    expect(sent[1]!.subject).toBe('Hay novedades en tu solicitud: Ayudas de viaje')
    // And nobody has to be told of what it has already done.
    await askFor(number, { from: 'reviewing', isEmailed: true })
    const payload = { version: 1, answers: { why: 'Un congreso', nights: 1 } }
    await ask(`/api/replies/${code}`, { method: 'PUT', payload })
    await deliver()
    expect(sent).toHaveLength(2)
  })
})
