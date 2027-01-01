import type {
  AmendedAnswers,
  AnsweredForm,
  ArrivedFile,
  ManagedSubmission,
  Receipt,
  Reply,
  StateMove,
} from '@kaduforms/api'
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

// Who reviews a request corrects something of what was sent. It sends it Marcos, and Inés reviews it.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Ayudas de viaje',
  request: true,
  translations: { en: { offered: true, texts: { 'nights.label': { text: 'Nights' } } } },
  pages: [
    {
      id: 'trip',
      title: '',
      blocks: [
        {
          id: 'what',
          questions: [
            { id: 'why', type: 'text', label: 'Para qué', required: true },
            { id: 'nights', type: 'number', label: 'Noches', max: 30 },
            {
              id: 'campus',
              type: 'choice',
              label: 'Campus',
              options: [
                { id: 'north', label: 'Norte' },
                { id: 'south', label: 'Sur' },
              ],
            },
            { id: 'invoice', type: 'file', label: 'Factura' },
            { id: 'email', type: 'email', label: 'Tu correo' },
            { id: 'total', type: 'number', label: 'Total', calculation: { formula: '{nights} * 50' } },
          ],
        },
      ],
    },
  ],
  team: {
    id: 'team',
    title: '',
    blocks: [
      {
        id: 'ours',
        questions: [
          { id: 'half', type: 'number', label: 'La mitad', calculation: { formula: '{total} / 2' } },
          { id: 'file-number', type: 'text', label: 'Expediente' },
        ],
      },
    ],
  },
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
  await database.query('update forms set allows_changes = true')
})

type Method = 'GET' | 'PUT' | 'POST'
const ask = async (
  url: string,
  { account, method = 'GET', payload }: { account?: typeof marcos; method?: Method; payload?: object } = {},
) => {
  const response = await app.inject({
    url,
    method,
    ...(account && { headers: await headersOf(database, account) }),
    ...(payload && { payload }),
  })
  const isJson = `${response.headers['content-type']}`.includes('json')
  return { status: response.statusCode, body: (isJson ? response.json() : response.body) as unknown }
}
const needAccount = () => database.query('update forms set needs_account = true')
const manage = '/api/manage/forms/aid/submissions'
const usual = { why: 'Un congreso', nights: 2, campus: { option: 'north' } }
const send = async (answers: object = {}, account?: typeof marcos, language?: string) => {
  const payload = {
    version: 1,
    key: randomUUID(),
    answers: { ...usual, ...answers },
    isAnonymous: false,
    language,
  }
  const options = { ...(account && { account }), method: 'POST' as const, payload }
  const { status, body } = await ask('/api/forms/aid/submissions', options)
  expect(status).toBe(201)
  return body as Receipt
}
const read = async (number: string) =>
  (await ask(`${manage}/${number}`, { account: ines })).body as ManagedSubmission
/** As it is seen now, with something else. */
const amend = async (
  number: string,
  { answers = {}, ...others }: Partial<AmendedAnswers>,
  account = ines,
) => {
  const now = await read(number)
  return ask(`${manage}/${number}/answers`, {
    account,
    method: 'PUT',
    payload: {
      answers: { ...now.answers, ...answers },
      ...(now.changedAt && { changedAt: now.changedAt }),
      reason: 'La factura dice una noche.',
      ...others,
    },
  })
}
const move = async (number: string, moved: Partial<StateMove>) => {
  const { status } = await ask(`${manage}/${number}/state`, { account: ines, method: 'PUT', payload: moved })
  expect(status).toBe(200)
}
const wrong = (error: string) => ({ status: 422, body: { error } })
const done = { status: 200, body: { isSeen: true } }

describe('who reviews a request', () => {
  test('corrects something of it, with why, and both things are kept', async () => {
    const { number } = await send()
    expect(await amend(number, { answers: { nights: 1 }, reason: ' La factura dice una noche. ' })).toEqual(
      done,
    )
    const { answers, changedAt, request } = await read(number)
    expect(answers).toEqual({ ...usual, nights: 1, total: 50 })
    expect(changedAt).toBeDefined()
    expect(request!.state.id).toBe('received')
    expect(request!.amendments).toEqual([
      {
        at: expect.any(String),
        by: { name: ines.name, isYou: true },
        reason: 'La factura dice una noche.',
        isEmailed: false,
        changed: { nights: { before: 2, after: 1 }, total: { before: 100, after: 50 } },
      },
    ])
  })

  test('puts it as it was', async () => {
    const { number } = await send()
    await amend(number, { answers: { nights: 1 } })
    expect(await amend(number, { answers: { nights: 2 }, reason: 'Eran dos.' })).toEqual(done)
    const { answers, request } = await read(number)
    expect(answers).toEqual({ ...usual, total: 100 })
    expect(request!.amendments.map(({ reason }) => reason)).toEqual([
      'La factura dice una noche.',
      'Eran dos.',
    ])
  })

  test('has to say why, to change something, and to leave it right', async () => {
    const { number } = await send()
    expect(await amend(number, { answers: { nights: 1 }, reason: ' ' })).toEqual(wrong('no_reason'))
    expect(await amend(number, {})).toEqual(wrong('nothing_changed'))
    expect(await amend(number, { answers: { nights: 31 } })).toEqual(wrong('invalid_answers'))
    expect(await amend(number, { answers: { why: '' } })).toEqual(wrong('invalid_answers'))
    expect(await amend(number, { answers: { other: 1 } })).toEqual(wrong('invalid_answers'))
    expect((await read(number)).request!.amendments).toEqual([])
  })

  test('does it also when it is decided, but not while its person has to, nor if it is withdrawn', async () => {
    const { number } = await send({ email: 'eva@example.org' })
    await move(number, { state: 'accepted', from: 'received' })
    expect(await amend(number, { answers: { nights: 1 } })).toEqual(done)
    const refused = { status: 422, body: { error: 'invalid_state' } }
    await database.query(
      `update submissions set state = 'correcting', correct_until = now() + interval '1 day'`,
    )
    expect(await amend(number, { answers: { nights: 3 } })).toEqual(refused)
    await database.query(`update submissions set state = 'withdrawn', correct_until = null`)
    expect(await amend(number, { answers: { nights: 3 } })).toEqual(refused)
  })

  test('does not write over what has changed meanwhile', async () => {
    const { number } = await send()
    await amend(number, { answers: { nights: 1 } })
    const late = await ask(`${manage}/${number}/answers`, {
      account: ines,
      method: 'PUT',
      payload: { answers: { ...usual, nights: 3 }, reason: 'Eran tres.' },
    })
    expect(late).toEqual({ status: 409, body: { error: 'changed' } })
    // Nor decides it without having seen it.
    const decided = await ask(`${manage}/${number}/state`, {
      account: ines,
      method: 'PUT',
      payload: { state: 'accepted', from: 'received' },
    })
    expect(decided.status).toBe(409)
  })

  test('leaves what was attached as it was', async () => {
    const uploaded = await app.inject({
      method: 'POST',
      url: '/api/forms/aid/files?question=invoice&version=1&name=factura.pdf',
      headers: { 'content-type': 'application/octet-stream' },
      payload: Buffer.from('%PDF-1.4 factura'),
    })
    const { id } = uploaded.json() as ArrivedFile
    const { number } = await send({ invoice: [{ id }] })
    const before = (await read(number)).answers['invoice']
    expect(before).toMatchObject([{ id, name: 'factura.pdf' }])
    expect(await amend(number, { answers: { nights: 1, invoice: [] } })).toEqual(done)
    expect((await read(number)).answers['invoice']).toEqual(before)
    expect((await ask(`${manage}/${number}/files/${id}`, { account: ines })).status).toBe(200)
  })

  test('sees again what the unit calculates with it', async () => {
    const { number } = await send()
    await ask(`${manage}/${number}/team`, {
      account: ines,
      method: 'PUT',
      payload: { answers: { 'file-number': '2027/4' }, revision: 0 },
    })
    expect((await read(number)).team!.answers).toEqual({ half: 50, 'file-number': '2027/4' })
    await amend(number, { answers: { nights: 1 } })
    expect((await read(number)).team!.answers).toEqual({ half: 25, 'file-number': '2027/4' })
  })

  test('takes it with all the others, without who did it', async () => {
    const { number } = await send()
    await amend(number, { answers: { nights: 1 } })
    const { body } = await ask(`${manage}.json`, { account: ines })
    const { submissions } = body as { submissions: object[] }
    expect(submissions).toMatchObject([
      {
        amendments: [{ reason: 'La factura dice una noche.', changed: { nights: { before: 2, after: 1 } } }],
      },
    ])
    expect(JSON.stringify(submissions)).not.toContain(ines.name)
  })

  test('is only who sees it, and only if the form is a request', async () => {
    const { number } = await send()
    expect((await amend(number, { answers: { nights: 1 } }, marcos)).status).toBe(403)
    await database.query(`update form_versions set definition = definition - 'request'`)
    expect(await amend(number, { answers: { nights: 1 } })).toEqual({
      status: 422,
      body: { error: 'invalid_state' },
    })
  })

  test('can no longer see it, if only some are for them', async () => {
    const { number } = await send()
    await database.query(
      `insert into form_members (form_id, user_id, role, part) select forms.id, $1, 'partial', $2 from forms`,
      [await keepPerson(database, marcos), JSON.stringify({ question: 'campus', options: ['north'] })],
    )
    expect(await amend(number, { answers: { nights: 1 } }, marcos)).toEqual(done)
    expect(await amend(number, { answers: { campus: { option: 'south' } } }, marcos)).toEqual({
      status: 200,
      body: { isSeen: false },
    })
    expect((await ask(`${manage}/${number}`, { account: marcos })).status).toBe(404)
  })
})

describe('who has sent it', () => {
  test('reads what there was, what there is and why, and not who did it', async () => {
    await needAccount()
    const { number } = await send({}, marcos, 'en')
    await amend(number, { answers: { nights: 1, campus: undefined } })
    const { body } = await ask(`/api/submissions/${number}`, { account: marcos })
    const { answers, amendments } = body as AnsweredForm
    expect(answers).toEqual({ why: 'Un congreso', nights: 1, total: 50 })
    expect(amendments).toEqual([
      {
        at: expect.any(String),
        reason: 'La factura dice una noche.',
        changed: [
          { label: 'Nights', before: ['2'], after: ['1'] },
          { label: 'Campus', before: ['Norte'] },
          { label: 'Total', before: ['100'], after: ['50'] },
        ],
      },
    ])
    expect(JSON.stringify(body)).not.toContain(ines.name)
  })

  test('can no longer change it by itself, but it can be asked to', async () => {
    await needAccount()
    const { number } = await send({}, marcos)
    const change = { version: 1, answers: { ...usual, nights: 5 } }
    const again = () => ask(`/api/submissions/${number}`, { account: marcos, method: 'PUT', payload: change })
    expect((await again()).status).toBe(200)
    await amend(number, { answers: { nights: 1 } })
    expect((await again()).status).toBe(410)
    expect((await read(number)).answers['nights']).toBe(1)
  })

  test('is told that there is something new, in the address that has just been corrected', async () => {
    const sent: Message[] = []
    const { number } = await send({ email: 'eva@exampel.org' })
    await amend(number, { answers: { email: 'eva@example.org' }, isEmailed: true })
    await sendReplies({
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
    expect(sent).toMatchObject([{ to: 'eva@example.org' }])
    expect(sent[0]!.text).not.toContain('La factura')
    const [, code] = /\/reply\/([^\s/]+)/.exec(sent[0]!.text)!
    const { amendments } = (await ask(`/api/replies/${code}`)).body as Reply
    expect(amendments).toMatchObject([{ changed: [{ label: 'Tu correo', after: ['eva@example.org'] }] }])
    expect((await read(number)).request!.amendments).toMatchObject([{ isEmailed: true }])
  })
})
