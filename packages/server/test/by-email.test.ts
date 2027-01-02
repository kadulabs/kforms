import type {
  ByEmailIfAny,
  DiscardedEmails,
  ManagedSubmission,
  OwnSubmission,
  SubmissionTable,
} from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { createServer as createHttpServer } from 'node:http'
import { type AddressInfo, createServer } from 'node:net'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { connectAntivirus } from '../src/antivirus.ts'
import { forgetDiscarded, receiveEmail } from '../src/by-email.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { removeUnsent } from '../src/files.ts'
import { folders, mailboxProblem, openMailbox, watchMailbox } from '../src/mailbox.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { sendReplies } from '../src/reply-emails.ts'
import { createDatabase } from './database.ts'
import { emailWith, emailWithFiles } from './emails.ts'
import { imap } from './mailbox.ts'
import { startAntivirus } from './pretend-antivirus.ts'
import { headersOf, ines, marcos, publicUrl, startApp } from './start-app.ts'

// The requests that somebody sends by email. Inés has the form, and Marcos reviews what arrives.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Ayudas de matrícula',
  request: true,
  contact: 'ayudas@example.org',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'name', type: 'text', label: 'Tu nombre', required: true },
            { id: 'email', type: 'email', label: 'Tu correo', required: true },
            { id: 'about', type: 'text', label: 'Asunto' },
            { id: 'what', type: 'text', label: 'Qué necesitas', multiline: true, required: true },
            {
              id: 'centre',
              type: 'choice',
              label: 'Centro',
              required: true,
              options: [{ id: 'sciences', label: 'Ciencias' }],
            },
            { id: 'papers', type: 'file', label: 'Documentos', kinds: ['pdf'], maxFiles: 2 },
          ],
        },
      ],
    },
  ],
}
const address = 'solicitudes@example.org'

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
  await database.query(`insert into form_members select id, $1, 'viewer' from forms where slug = 'ayudas'`, [
    await keepPerson(database, marcos),
  ])
  await database.query('update forms set takes_email = true')
})

type Method = 'GET' | 'PUT' | 'POST' | 'DELETE'
const ask = async <Body>(path: string, account = ines, method: Method = 'GET', payload?: object) => {
  const headers = await headersOf(database, account)
  const url = `/api/manage/forms/ayudas${path}`
  const response = await app.inject({ url, method, headers, ...(payload && { payload }) })
  const isJson = `${response.headers['content-type']}`.includes('json')
  return { status: response.statusCode, body: (isJson ? response.json() : response.body) as Body }
}
const receive = (raw: Uint8Array) =>
  receiveEmail({ database, address, attachments, timeZone: 'Europe/Madrid' }, raw)
const tableOf = async (query = '') => (await ask<SubmissionTable>(`/submissions${query}`)).body
const onlyOne = async () => {
  const { submissions } = await tableOf()
  expect(submissions).toHaveLength(1)
  return (await ask<ManagedSubmission>(`/submissions/${submissions[0]!.number}`)).body
}
const discarded = async () => (await ask<DiscardedEmails>('/discarded-emails')).body
/** What is waiting to be sent, and it is sent. */
const sendAll = async () => {
  const sent: Message[] = []
  const send = async (message: Message) => void sent.push(message)
  await sendReplies({
    database,
    email: { send },
    institution: 'Universidad de Ejemplo',
    publicUrl,
    timeZone: 'Europe/Madrid',
    color: undefined,
    administrators: [],
    contact: undefined,
  })
  return sent
}

/** Whether the form takes them from now on, or only how it is. */
const takeEmail = async (to?: object) =>
  (await ask<ByEmailIfAny>('/by-email', ines, to ? 'PUT' : 'GET', to)).body.byEmail

/** A mailbox that says what it can do, and keeps what it is asked. */
const pretendServer = async (greeting: string) => {
  const heard: string[] = []
  const pretended = createServer((socket) => {
    socket.on('error', () => undefined)
    socket.write(`* OK [CAPABILITY IMAP4rev1 ${greeting}] Ready\r\n`)
    socket.on('data', (data) => {
      heard.push(data.toString())
      socket.write(`${data.toString().split(' ')[0]} NO\r\n`)
    })
  })
  await new Promise<void>((resolve) => pretended.listen(0, '127.0.0.1', resolve))
  return {
    heard,
    server: `127.0.0.1:${(pretended.address() as AddressInfo).port}`,
    close: () => pretended.close(),
  }
}

describe('an email to the address of a form', () => {
  test('is a submission, with what it says in its questions, and the rest is still to be asked', async () => {
    await database.query('update forms set email_answers = $1', [
      { text: 'what', subject: 'about', name: 'name', address: 'email', files: 'papers' },
    ])
    const text = 'Necesito una ayuda.\r\n\r\n-- \r\nVega Ruiz\r\nTel. 600 000 000'
    const files = [
      { name: 'matrícula.pdf', content: 'un pdf' },
      { name: 'foto.jpg', content: 'una foto' },
    ]
    expect(await receive(emailWithFiles({}, text, files))).toBe(1)
    const submission = await onlyOne()
    expect(submission.answers).toEqual({
      name: 'Vega Ruiz',
      email: 'vega@example.org',
      about: 'Una ayuda',
      what: 'Necesito una ayuda.',
      papers: [{ id: expect.any(String), name: 'matrícula.pdf', size: 6 }],
    })
    expect(submission.sender).toEqual({ name: 'Vega Ruiz', email: 'vega@example.org' })
    expect(submission.email).toMatchObject({
      from: { name: 'Vega Ruiz', address: 'vega@example.org' },
      subject: 'Una ayuda',
      text: 'Necesito una ayuda.\n\n--\nVega Ruiz\nTel. 600 000 000',
      // Also what the question does not take.
      files: [{ name: 'foto.jpg' }, { name: 'matrícula.pdf' }],
      lost: [],
    })
    expect(submission.request).toMatchObject({ state: { kind: 'received' }, reader: 'link' })
  })

  test('has what it came with, and the email itself as it was', async () => {
    const raw = emailWithFiles({}, 'Hola.', [{ name: 'foto.jpg', content: 'una foto' }])
    await receive(raw)
    const { number, email } = await onlyOne()
    const fileAt = (id = '') => ask<string>(`/submissions/${number}/files/${id}`, marcos)
    expect((await fileAt(email!.files[0]!.id)).body).toBe('una foto')
    expect((await fileAt(email!.original)).body).toBe(raw.toString())
  })

  test('goes to the usual questions while nobody has chosen others', async () => {
    await receive(emailWith())
    expect((await onlyOne()).answers).toEqual({ what: 'Hola.', email: 'vega@example.org' })
  })

  test('is found by who has sent it, in the table, in the sheet and in what somebody has to review', async () => {
    await receive(emailWith())
    await receive(emailWith({ from: 'otra@example.org', 'message-id': '<2@example.org>' }))
    const table = await tableOf('?search=vega&sort=personName')
    expect(table).toMatchObject({
      found: 1,
      total: 2,
      hasPeople: true,
      hasEmails: true,
      submissions: [{ sender: { name: 'Vega Ruiz', email: 'vega@example.org' } }],
    })
    const sheet = (await ask<string>('/submissions.csv')).body
    expect(sheet).toContain('Correo')
    expect(sheet).not.toContain('Correo de la cuenta')
    expect(sheet).toMatch(/Vega Ruiz.*vega@example\.org/)
    const headers = await headersOf(database, marcos)
    const { requests } = (await app.inject({ url: '/api/manage/requests', headers })).json()
    expect(requests).toMatchObject([{ person: 'Vega Ruiz' }, { person: 'otra@example.org' }])
  })

  test('is answered with another one, with the number and the link to know how it is going', async () => {
    await receive(emailWith())
    const { number } = await onlyOne()
    const [told, ...others] = await sendAll()
    expect(others).toEqual([])
    expect(told).toMatchObject({
      to: 'vega@example.org',
      subject: 'Ha llegado tu solicitud: Ayudas de matrícula',
      replyTo: { address: 'ayudas@example.org' },
    })
    expect(told!.text).toContain(number)
    const code = /\/reply\/(\S+)/.exec(told!.text)![1]
    const reply = await app.inject({ url: `/api/replies/${code}` })
    expect(reply.json() as OwnSubmission).toMatchObject({ number, answers: { what: 'Hola.' } })
  })

  test('is told again when something changes, whatever address is written in its answers', async () => {
    await receive(emailWith())
    await sendAll()
    const { number } = await onlyOne()
    const move = { state: 'accepted', from: 'received', isEmailed: true }
    expect((await ask(`/submissions/${number}/state`, marcos, 'PUT', move)).status).toBe(200)
    expect(await sendAll()).toMatchObject([{ to: 'vega@example.org' }])
  })

  test('is only kept once, although it arrives twice', async () => {
    expect(await receive(emailWith())).toBe(1)
    expect(await receive(emailWith({ received: 'again' }))).toBe(1)
    expect(await tableOf()).toMatchObject({ total: 1 })
  })

  test('arrives with any of the addresses that the form has had', async () => {
    await database.query(
      `with added as (insert into form_addresses (slug, form_id) select 'antigua', id from forms returning *)
      select from added`,
    )
    expect(await receive(emailWith({ to: 'Solicitudes+Antigua@Example.org' }))).toBe(1)
    expect(await tableOf()).toMatchObject({ total: 1 })
  })

  test('is not kept if it is not known of which form it is, or if that one does not take it', async () => {
    expect(await receive(emailWith({ to: address }))).toBe(0)
    expect(await receive(emailWith({ to: 'solicitudes+otra@example.org' }))).toBe(0)
    expect(await receive(emailWith({ to: 'solicitudes+ayudas@example.com' }))).toBe(0)
    await database.query('update forms set takes_email = false')
    expect(await receive(emailWith())).toBe(0)
    await database.query('update forms set takes_email = true, is_delivered = true')
    expect(await receive(emailWith())).toBe(0)
    expect((await database.query('select from emails')).rowCount).toBe(0)
  })

  test('arrives also when the form is closed: the mailbox never is', async () => {
    await database.query('update forms set closed_at = now(), needs_account = true')
    expect(await receive(emailWith())).toBe(1)
    expect(await tableOf()).toMatchObject({ total: 1 })
  })
})

describe('what comes with an email', () => {
  test('is not kept if it can do harm or is too large, and it is said', async () => {
    await receive(
      emailWithFiles({}, 'Hola.', [
        { name: 'virus.pdf', content: 'a virus' },
        { name: 'programa.exe', content: 'un programa' },
        { name: 'grande.pdf', content: Buffer.alloc(1_000_001) },
        { name: 'bien.pdf', content: 'un pdf' },
      ]),
    )
    const { email, answers } = await onlyOne()
    expect(email).toMatchObject({
      files: [{ name: 'bien.pdf' }],
      lost: [
        { name: 'virus.pdf', why: 'virus' },
        { name: 'programa.exe', why: 'program' },
        { name: 'grande.pdf', why: 'too-heavy' },
      ],
    })
    expect(answers.papers).toMatchObject([{ name: 'bien.pdf' }])
  })

  test('is not lost if the antivirus does not answer: all of it is tried again', async () => {
    const raw = emailWithFiles({}, 'Hola.', [{ name: 'papel.pdf', content: 'it fails' }])
    await expect(receive(raw)).rejects.toThrow()
    expect((await database.query('select from emails')).rowCount).toBe(0)
    expect((await database.query('select from files')).rowCount).toBe(0)
  })

  test('is said to be lost if nothing can be attached here', async () => {
    const raw = emailWithFiles({}, 'Hola.', [{ name: 'papel.pdf', content: 'un pdf' }])
    await receiveEmail({ database, address, attachments: undefined, timeZone: 'Europe/Madrid' }, raw)
    const { email } = await onlyOne()
    expect(email).toMatchObject({ files: [], lost: [{ name: 'papel.pdf', why: 'no-files' }] })
    expect(email!.original).toBeUndefined()
  })

  test('stays although its person corrects what is attached, and goes with the submission', async () => {
    await receive(emailWithFiles({}, 'Hola.', [{ name: 'foto.jpg', content: 'una foto' }]))
    const { number } = await onlyOne()
    await database.query('update forms set allows_changes = true')
    const [told] = await sendAll()
    const code = /\/reply\/(\S+)/.exec(told!.text)![1]
    const until = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10)
    const move = { state: 'correcting', from: 'received', message: 'Falta el centro.', until }
    expect((await ask(`/submissions/${number}/state`, marcos, 'PUT', move)).status).toBe(200)
    const corrected = await app.inject({
      url: `/api/replies/${code}`,
      method: 'PUT',
      headers: { origin: publicUrl },
      payload: {
        version: 1,
        answers: { name: 'Vega', email: 'vega@example.org', what: 'Hola.', centre: { option: 'sciences' } },
      },
    })
    expect(corrected.statusCode).toBe(200)
    expect((await onlyOne()).email!.files).toMatchObject([{ name: 'foto.jpg' }])
    expect((await ask(`/submissions/${number}`, ines, 'DELETE')).status).toBe(200)
    expect((await database.query('select from files')).rowCount).toBe(0)
    expect((await database.query('select from emails')).rowCount).toBe(0)
  })
})

describe('what does not look like a request', () => {
  const automatic = emailWith({ 'auto-submitted': 'auto-replied' }, 'Estoy de vacaciones.')

  test('is apart, and nobody is answered', async () => {
    expect(await receive(automatic)).toBe(1)
    expect(await tableOf()).toMatchObject({ total: 0, discarded: 1 })
    expect(await discarded()).toMatchObject({
      total: 1,
      days: 30,
      emails: [{ why: 'automatic', text: 'Estoy de vacaciones.', from: { address: 'vega@example.org' } }],
    })
    expect(await sendAll()).toEqual([])
  })

  test('can be a request: then it is one since it arrived', async () => {
    await receive(emailWithFiles({ precedence: 'bulk' }, 'Hola.', [{ name: 'papel.pdf', content: 'un pdf' }]))
    await database.query(`update emails set arrived_at = now() - interval '2 days'`)
    const [email] = (await discarded()).emails
    expect(email).toMatchObject({ why: 'list', files: ['papel.pdf'] })
    const submit = () => ask<{ number: string }>(`/discarded-emails/${email!.id}/submission`, marcos, 'POST')
    const { status, body } = await submit()
    expect(status).toBe(201)
    const submission = await onlyOne()
    expect(submission).toMatchObject({
      number: body.number,
      answers: { what: 'Hola.', papers: [{ name: 'papel.pdf' }] },
      email: { files: [{ name: 'papel.pdf' }] },
    })
    expect(Date.parse(submission.submittedAt)).toBeLessThan(Date.now() - 86_400_000)
    // Nobody reads what is answered to a list, or to a program.
    expect(await sendAll()).toEqual([])
    expect((await submit()).status).toBe(404)
    expect(await discarded()).toMatchObject({ total: 0 })
  })

  test('is also what arrives to a form that is suspended, and its person is told when it is a request', async () => {
    await database.query('update forms set stopped_at = now()')
    await receive(emailWith())
    await database.query('update forms set stopped_at = null')
    const [email] = (await discarded()).emails
    expect(email!.why).toBe('suspended')
    await ask(`/discarded-emails/${email!.id}/submission`, ines, 'POST')
    expect(await sendAll()).toMatchObject([{ to: 'vega@example.org' }])
  })

  test('is what the mailbox sends to itself, and too many of the same person', async () => {
    await receive(emailWith({ from: 'solicitudes+ayudas@example.org', 'message-id': '<own@example.org>' }))
    for (let each = 0; each < 21; each++)
      // oxlint-disable-next-line no-await-in-loop -- They arrive one after another.
      await receive(emailWith({ 'message-id': `<${each}@example.org>` }))
    expect(await tableOf()).toMatchObject({ total: 20 })
    expect((await discarded()).emails.map(({ why }) => why)).toEqual(['too-many', 'automatic'])
  })

  test('goes after some days, with what came with it, and the rest stays', async () => {
    const files = [{ name: 'papel.pdf', content: 'un pdf' }]
    await receive(emailWithFiles({ 'auto-submitted': 'auto-replied' }, 'Hola.', files))
    await receive(emailWithFiles({ 'message-id': '<2@example.org>' }, 'Hola.', files))
    await database.query(`update files set arrived_at = now() - interval '29 days'`)
    await database.query(`update emails set arrived_at = now() - interval '29 days'`)
    await forgetDiscarded(database)
    // They are not waiting for anybody to send them.
    await removeUnsent(database)
    expect((await database.query('select from files')).rowCount).toBe(4)
    await database.query(`update emails set arrived_at = now() - interval '31 days'`)
    await forgetDiscarded(database)
    expect(await discarded()).toMatchObject({ total: 0 })
    expect((await database.query('select from files')).rowCount).toBe(2)
    expect((await onlyOne()).email!.files).toHaveLength(1)
  })

  test('also goes when all that the form has received is removed', async () => {
    await receive(automatic)
    await receive(emailWith({ 'message-id': '<2@example.org>' }))
    expect((await ask('/submissions?total=1', ines, 'DELETE')).status).toBe(200)
    expect((await database.query('select from emails')).rowCount).toBe(0)
  })
})

describe('whether a form takes them', () => {
  test('is decided by who can change it, with the question to which each part goes', async () => {
    await database.query('update forms set takes_email = false')
    expect(await takeEmail()).toMatchObject({
      isOn: false,
      address: 'solicitudes+ayudas@example.org',
      answers: { text: 'what', address: 'email', files: 'papers' },
      questions: { files: [{ id: 'papers', label: 'Documentos' }], text: [{ id: 'what' }] },
    })
    const chosen = { isOn: true, answers: { text: 'what', subject: 'about' } }
    expect(await takeEmail(chosen)).toMatchObject(chosen)
    await receive(emailWith())
    expect((await onlyOne()).answers).toEqual({ what: 'Hola.', about: 'Una ayuda' })
    // What is chosen is there when it takes them again.
    await takeEmail({ isOn: false })
    expect(await takeEmail({ isOn: true })).toMatchObject(chosen)
    expect((await ask('/by-email', marcos)).status).toBe(403)
  })

  test('needs an address that fits in an email', async () => {
    const long = 'a'.repeat(60)
    await database.query(
      `with added as (insert into form_addresses (slug, form_id) select unnest(array[$1, 'corta']), id from forms)
      select from forms`,
      [long],
    )
    await database.query('update forms set slug = $1', [long])
    const read = async () => {
      const headers = await headersOf(database, ines)
      const { byEmail } = (
        await app.inject({ url: `/api/manage/forms/${long}/by-email`, headers })
      ).json() as ByEmailIfAny
      return byEmail
    }
    expect(await read()).toMatchObject({ isOn: true })
    expect(await read()).not.toHaveProperty('address')
    await database.query(`update forms set short = 'corta'`)
    expect(await read()).toMatchObject({ address: 'solicitudes+corta@example.org' })
  })

  test('is not asked if there is no mailbox, or if it is not a request', async () => {
    const without = startApp(database)
    const headers = await headersOf(database, ines)
    const url = '/api/manage/forms/ayudas/by-email'
    expect((await without.inject({ url, headers })).json()).toEqual({})
    expect((await without.inject({ url: '/api/installation' })).json()).toMatchObject({ takesEmail: false })
    await without.close()
    expect((await app.inject({ url: '/api/installation' })).json()).toMatchObject({ takesEmail: true })
    await database.query(`update form_versions set definition = definition - 'request'`)
    expect(await takeEmail()).toBeUndefined()
  })
})

/** One that nobody has used. */
const newMailbox = () => ({
  server: imap,
  address,
  user: `test-${crypto.randomUUID()}@example.org`,
  password: 'inbox',
  canBeOpen: true,
})

const countIn = async (options: ReturnType<typeof newMailbox>, folder: string) => {
  const client = await openMailbox(options)
  const status = await client.status(folder, { messages: true })
  await client.logout()
  return status && status.messages
}

describe('the mailbox', () => {
  test('is read while it arrives, and what is read is put away', async () => {
    const options = newMailbox()
    const writer = await openMailbox(options)
    await writer.append('INBOX', emailWith())
    const errors: unknown[] = []
    const stop = watchMailbox(options, receive, (error) => errors.push(error))
    await vi.waitFor(async () => expect(await tableOf()).toMatchObject({ total: 1 }), 10_000)
    await writer.append('INBOX', emailWith({ 'message-id': '<2@example.org>' }))
    await writer.append('INBOX', emailWith({ to: address, 'message-id': '<3@example.org>' }))
    await vi.waitFor(async () => expect(await tableOf()).toMatchObject({ total: 2 }), 10_000)
    await vi.waitFor(async () => expect(await countIn(options, folders.unknown)).toBe(1), 10_000)
    expect(await countIn(options, folders.received)).toBe(2)
    expect(await countIn(options, 'INBOX')).toBe(0)
    await stop()
    await writer.logout()
    expect(errors).toEqual([])
  })

  test('goes on with the others if one fails, and that one is not lost', async () => {
    const options = newMailbox()
    const writer = await openMailbox(options)
    await writer.append('INBOX', emailWith({ subject: 'bad' }))
    await writer.append('INBOX', emailWith())
    const errors: unknown[] = []
    const stop = watchMailbox(
      options,
      async (raw) => {
        if (Buffer.from(raw).includes('subject: bad')) throw new Error('The database is not there.')
        return receive(raw)
      },
      (error) => errors.push(error),
    )
    await vi.waitFor(async () => expect(await countIn(options, folders.received)).toBe(1), 10_000)
    await stop()
    expect(errors).toHaveLength(1)
    expect(await countIn(options, 'INBOX')).toBe(1)
    await writer.logout()
  })

  test('only forgets what is old in its own folders', async () => {
    const options = newMailbox()
    const writer = await openMailbox(options)
    const old = new Date(Date.now() - 40 * 86_400_000)
    await writer.mailboxCreate(folders.received)
    await writer.append(folders.received, emailWith(), [], old)
    await writer.append(folders.received, emailWith())
    await writer.append('Sent', emailWith(), [], old)
    const stop = watchMailbox(options, receive, () => undefined)
    await vi.waitFor(async () => expect(await countIn(options, folders.received)).toBe(1), 10_000)
    await stop()
    expect(await countIn(options, 'Sent')).toBe(1)
    await writer.logout()
  })

  test('says why it cannot be read, and stops at once although it is waiting to try it again', async () => {
    const errors: unknown[] = []
    const stop = watchMailbox({ ...newMailbox(), password: 'another' }, receive, (error) =>
      errors.push(error),
    )
    await vi.waitFor(() => expect(errors).toHaveLength(1), 10_000)
    await stop()
    expect(mailboxProblem(errors[0])).toEqual({ code: 'EAUTH' })
  })

  test('never hears the password without encryption, unless it is a trial', async () => {
    const { heard, server: open, close } = await pretendServer('AUTH=PLAIN SASL-IR')
    const options = { server: open, address, user: address, password: 'it is a secret' }
    await expect(openMailbox(options)).rejects.toMatchObject({ tlsFailed: true })
    expect(heard.join()).not.toMatch(/AUTHENTICATE|LOGIN/)
    await expect(openMailbox({ ...options, canBeOpen: true })).rejects.toThrow()
    expect(heard.join()).toMatch(/AUTHENTICATE|LOGIN/)
    close()
  })

  test('can be opened as what is registered in the service of the university, without a password', async () => {
    const asked: string[] = []
    const service = createHttpServer(async (request, response) => {
      const body = (await request.toArray()).join('')
      asked.push(body)
      const isRight = body.includes('client_secret=5678')
      response
        .writeHead(isRight ? 200 : 401)
        .end(JSON.stringify(isRight ? { access_token: 'the-token' } : { error: 'invalid_client' }))
    })
    await new Promise<void>((resolve) => service.listen(0, '127.0.0.1', resolve))
    const { heard, server, close } = await pretendServer('AUTH=XOAUTH2 SASL-IR')
    const token = {
      url: `http://127.0.0.1:${(service.address() as AddressInfo).port}/token`,
      client: 'kaduforms',
      secret: '5678',
      scope: 'https://mail.example.org/.default',
    }
    const options = { server, address, user: address, canBeOpen: true }
    await expect(openMailbox({ ...options, token })).rejects.toThrow()
    expect(Object.fromEntries(new URLSearchParams(asked[0]))).toEqual({
      grant_type: 'client_credentials',
      client_id: 'kaduforms',
      client_secret: '5678',
      scope: 'https://mail.example.org/.default',
    })
    const [, said = ''] = /AUTHENTICATE XOAUTH2 (\S+)/.exec(heard.join('')) ?? []
    expect(Buffer.from(said, 'base64').toString()).toBe(
      `user=${address}\u0001auth=Bearer the-token\u0001\u0001`,
    )
    const wrong = openMailbox({ ...options, token: { ...token, secret: 'another' } })
    await expect(wrong).rejects.toMatchObject({ code: 'ETOKEN', message: 'invalid_client' })
    close()
    service.close()
  })
})
