import type {
  AnsweredForm,
  DiscardedEmails,
  Inbox,
  ManagedFormList,
  ManagedSubmission,
  Receipt,
  Reply,
  SubmissionTable,
} from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { connectAntivirus } from '../src/antivirus.ts'
import { receiveEmail } from '../src/by-email.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { sendMessages } from '../src/message-emails.ts'
import { sendNotices } from '../src/notices.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { sendReplies } from '../src/reply-emails.ts'
import { createDatabase } from './database.ts'
import { emailWith, emailWithFiles } from './emails.ts'
import { startAntivirus } from './pretend-antivirus.ts'
import { headersOf, ines, lorena, marcos, publicUrl, startApp } from './start-app.ts'

// Who reviews a request and who has sent it write to each other. Marcos sends them, or Vega by email, and Inés reviews them.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Ayudas de matrícula',
  request: true,
  responsible: 'Servicio de Ayudas',
  contact: 'ayudas@example.org',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        { id: 'block', questions: [{ id: 'what', type: 'text', label: 'Qué necesitas', multiline: true }] },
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
  await database.query('update forms set takes_email = true')
})

type Method = 'GET' | 'PUT' | 'POST' | 'PATCH' | 'DELETE'
const ask = async <Body>(
  url: string,
  {
    account,
    method = 'GET',
    payload,
    from = app,
  }: { account?: typeof ines; method?: Method; payload?: object; from?: typeof app } = {},
) => {
  const headers = account && (await headersOf(database, account))
  const response = await from.inject({
    url,
    method,
    ...(headers && { headers }),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, headers: response.headers, body: response.json() as Body }
}
const manage = '/api/manage/forms/ayudas'
const send = async (account?: typeof marcos) => {
  const payload = {
    version: 1,
    key: randomUUID(),
    answers: { what: 'Una ayuda' },
    ...(account && { isAnonymous: false }),
  }
  const { status, body } = await ask<Receipt>('/api/forms/ayudas/submissions', {
    ...(account && { account }),
    method: 'POST',
    payload,
  })
  expect(status).toBe(201)
  return body.number
}
const withAccount = async () => {
  await database.query('update forms set needs_account = true')
  return send(marcos)
}
const read = async (number: string) =>
  (await ask<ManagedSubmission>(`${manage}/submissions/${number}`, { account: ines })).body
const messagesIn = async (number: string) => (await read(number)).request!.messages
const lastIn = async (number: string) => (await messagesIn(number)).at(-1)?.id
const write = async (number: string, text: string, after?: string, account = ines) =>
  (
    await ask(`${manage}/submissions/${number}/messages`, {
      account,
      method: 'POST',
      payload: { text, after },
    })
  ).status
const own = async (number: string) =>
  (await ask<AnsweredForm>(`/api/submissions/${number}`, { account: marcos })).body
const answer = async (number: string, text: string, after?: string, account = marcos) =>
  (
    await ask(`/api/submissions/${number}/messages`, {
      account,
      method: 'POST',
      payload: { text, after },
    })
  ).status
const settle = async (number: string, after?: string) =>
  (
    await ask(`${manage}/submissions/${number}/messages/read`, {
      account: ines,
      method: 'PUT',
      payload: { after },
    })
  ).status
const inbox = async () => (await ask<Inbox>('/api/manage/requests', { account: ines })).body
const table = async () => (await ask<SubmissionTable>(`${manage}/submissions`, { account: ines })).body
const decide = (number: string) =>
  ask(`${manage}/submissions/${number}/state`, {
    account: ines,
    method: 'PUT',
    payload: { from: 'received', state: 'accepted' },
  })
const receive = (raw: Uint8Array) =>
  receiveEmail({ database, address, attachments, timeZone: 'Europe/Madrid' }, raw)
const discarded = async () =>
  (await ask<DiscardedEmails>(`${manage}/discarded-emails`, { account: ines })).body.emails

/** What is waiting to be sent, and it is sent. */
const sendAll = async (
  send_: (message: Message) => Promise<void> = async () => undefined,
  mailbox: string | undefined = address,
) => {
  const sent: Message[] = []
  const sender = {
    database,
    email: {
      send: async (message: Message) => {
        await send_(message)
        sent.push(message)
      },
    },
    institution: 'Universidad de Ejemplo',
    publicUrl,
    timeZone: 'Europe/Madrid',
    inbox: mailbox,
  }
  await sendMessages(sender)
  await sendReplies(sender)
  return sent
}
/** The one that began with an email. */
const byEmail = async () => {
  await receive(emailWith())
  const { submissions } = await table()
  return submissions[0]!.number
}
const answerAddress = async () => (await sendAll()).at(-1)!.replyTo!.address

const isDown = async () => {
  throw Object.assign(new Error('It does not answer'), { code: 'ECONNREFUSED' })
}

describe('what who reviews a request writes', () => {
  test('is read in its page by who has sent it, and arrives by email with all that it says', async () => {
    const number = await withAccount()
    expect(await own(number)).not.toHaveProperty('canWrite')
    expect(await write(number, ' Nos falta el justificante.\n¿Lo tienes? <b> ')).toBe(201)
    expect((await read(number)).request).toMatchObject({
      state: { id: 'received' },
      takesEmail: true,
      messages: [
        {
          isOfUnit: true,
          by: { name: 'Inés Robledo', isYou: true },
          text: 'Nos falta el justificante.\n¿Lo tienes? <b>',
          sending: 'waiting',
        },
      ],
    })
    const sent = await sendAll()
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatchObject({
      to: 'marcos@example.org',
      subject: 'Te han escrito sobre tu solicitud: Ayudas de matrícula',
      replyTo: { name: 'Servicio de Ayudas' },
    })
    expect(sent[0]!.replyTo!.address).toMatch(/^solicitudes\+re\.[0-9a-z-]{14}@example\.org$/)
    expect(sent[0]!.text).toContain('Nos falta el justificante.\n¿Lo tienes? <b>')
    expect(sent[0]!.text).toContain(`${publicUrl}/sent/${number}`)
    expect(sent[0]!.text).toContain('También puedes contestar a este correo.')
    expect(sent[0]!.html).toContain('Nos falta el justificante.<br>¿Lo tienes? &lt;b&gt;')
    // Who has written it is not said.
    expect(`${sent[0]!.text}${sent[0]!.html}`).not.toContain('Inés')
    expect((await messagesIn(number))[0]).toMatchObject({ sending: 'sent' })
    const found = await own(number)
    expect(found).toMatchObject({
      canWrite: true,
      messages: [{ text: 'Nos falta el justificante.\n¿Lo tienes? <b>' }],
    })
    expect(Object.keys(found.messages![0]!).toSorted()).toEqual(['at', 'id', 'text'])
    expect(await sendAll()).toEqual([])
  })

  test('is only read in its page if nobody knows its address, and cannot be written if it has none', async () => {
    const number = await send()
    await database.query('update submissions set reply_code = null')
    expect(await write(number, 'Hola.')).toBe(422)
    await database.query(`update submissions set reply_code = 'AAAA-BBBB-CCCC'`)
    expect(await write(number, 'Hola.')).toBe(201)
    expect(await sendAll()).toEqual([])
    const { body } = await ask<Reply>('/api/replies/AAAA-BBBB-CCCC')
    expect(body).toMatchObject({ messages: [{ text: 'Hola.' }], canWrite: true })
    const written = { method: 'POST', payload: { text: 'Gracias.', after: body.messages![0]!.id } } as const
    expect((await ask('/api/replies/AAAA-BBBB-CCCC/messages', written)).status).toBe(201)
    expect(await messagesIn(number)).toMatchObject([{ isOfUnit: true }, { text: 'Gracias.' }])
  })

  test('does not say that it can be answered by email without a mailbox, and then who answers asks the unit', async () => {
    const number = await withAccount()
    await write(number, 'Hola.')
    const [sent] = await sendAll(undefined, '')
    expect(sent!.replyTo).toEqual({ name: 'Servicio de Ayudas', address: 'ayudas@example.org' })
    expect(sent!.text).not.toContain('contestar a este correo')
    const other = startApp(database, { email: { send: async () => undefined } })
    const { body } = await ask<ManagedSubmission>(`${manage}/submissions/${number}`, {
      account: ines,
      from: other,
    })
    expect(body.request).not.toHaveProperty('takesEmail')
    await other.close()
  })

  test('says if it could not be sent, and waits if it is the server of email', async () => {
    const number = await withAccount()
    await write(number, 'Hola.')
    await expect(sendAll(isDown)).rejects.toThrow('It does not answer')
    expect((await messagesIn(number))[0]).toMatchObject({ sending: 'waiting' })
    expect(await sendAll()).toEqual([])
    await database.query('update submission_messages set send_at = now()')
    await sendAll(async () => {
      throw Object.assign(new Error('Nobody'), { responseCode: 550, command: 'RCPT TO' })
    })
    expect((await messagesIn(number))[0]).toMatchObject({ sending: 'failed', failure: 'refused' })
  })

  test('is not written over something that has not been read', async () => {
    const number = await withAccount()
    expect(await write(number, 'Hola.')).toBe(201)
    // The same one, sent twice.
    expect(await write(number, 'Hola.')).toBe(409)
    expect(await answer(number, 'Espera.', await lastIn(number))).toBe(201)
    const [first] = await messagesIn(number)
    expect(await write(number, 'Ya no hace falta.', first!.id)).toBe(409)
    expect(await settle(number, first!.id)).toBe(409)
    expect(await write(number, 'Ya no hace falta.', await lastIn(number))).toBe(201)
    expect(await write('00000', 'Hola.')).toBe(404)
    expect(await write(number, '  ')).toBe(400)
    expect(await write(number, 'Hola.', undefined, marcos)).toBe(403)
  })
})

describe('what who has sent a request writes', () => {
  test('waits for somebody to answer it, also if the request is already decided', async () => {
    const number = await withAccount()
    await decide(number)
    await write(number, 'Aquí tienes.')
    expect(await inbox()).toMatchObject({ forms: [{ toReview: 0 }], requests: [] })
    expect(await answer(number, 'Gracias, pero falta algo.', await lastIn(number))).toBe(201)
    expect((await own(number)).messages).toMatchObject([{}, { isYours: true }])
    expect(await inbox()).toMatchObject({
      forms: [{ toReview: 1 }],
      requests: [{ number, hasWritten: true, state: { id: 'accepted' } }],
    })
    const { forms } = (await ask<ManagedFormList>('/api/manage/forms', { account: ines })).body
    expect(forms).toMatchObject([{ toReview: 1 }])
    expect((await table()).submissions).toMatchObject([{ isUnanswered: true }])
    const { request } = await read(number)
    expect(request).toMatchObject({ isUnanswered: true, state: { id: 'accepted' } })
    expect(await write(number, 'Ya está.', await lastIn(number))).toBe(201)
    expect((await inbox()).requests).toEqual([])
    expect((await read(number)).request).not.toHaveProperty('isUnanswered')
    expect((await table()).submissions[0]).not.toHaveProperty('isUnanswered')
  })

  test('can be left without an answer', async () => {
    const number = await withAccount()
    await decide(number)
    await write(number, 'Aquí tienes.')
    await answer(number, 'Gracias.', await lastIn(number))
    expect(await settle(number, await lastIn(number))).toBe(200)
    expect((await inbox()).requests).toEqual([])
    expect(await messagesIn(number)).toHaveLength(2)
  })

  test('needs that who reviews it has written first, and is only of who has sent it', async () => {
    const number = await withAccount()
    expect(await answer(number, 'Hola.')).toBe(410)
    await write(number, 'Dinos.')
    const last = await lastIn(number)
    expect(await answer(number, 'Hola.', last, ines)).toBe(404)
    expect(await answer(number, ' ', last)).toBe(400)
    expect(await answer(number, 'Hola.')).toBe(409)
    await database.query('update forms set stopped_at = now()')
    expect(await answer(number, 'Hola.', last)).toBe(410)
    await database.query('update forms set stopped_at = null')
    for (let each = 0; each < 20; each++)
      // oxlint-disable-next-line no-await-in-loop -- One after another.
      expect(await answer(number, `Hola ${each}.`, await lastIn(number))).toBe(201)
    expect(await answer(number, 'Otra vez.', await lastIn(number))).toBe(429)
  })

  test('is told to who wants to know what arrives, with the rest', async () => {
    const number = await withAccount()
    await ask(`${manage}/members/${(await ids()).ines}`, {
      account: ines,
      method: 'PATCH',
      payload: { isNotified: true },
    })
    await write(number, 'Dinos.')
    await answer(number, 'Un secreto.', await lastIn(number))
    const sent: Message[] = []
    const email = { send: async (message: Message) => void sent.push(message) }
    const sender = { database, email, institution: 'Universidad', publicUrl, timeZone: 'Europe/Madrid' }
    await sendNotices(sender)
    expect(sent).toMatchObject([
      { to: 'ines@example.org', subject: 'Mensaje nuevo en «Ayudas de matrícula»' },
    ])
    expect(sent[0]!.text).toContain(`${publicUrl}/to-review?form=ayudas`)
    expect(sent[0]!.text).not.toContain('secreto')
    await answer(number, 'Dos.', await lastIn(number))
    await answer(number, 'Tres.', await lastIn(number))
    await database.query('update notices set send_at = now()')
    await sendNotices(sender)
    expect(sent[1]!.subject).toBe('2 mensajes nuevos en «Ayudas de matrícula»')
    await answer(number, 'Cuatro.', await lastIn(number))
    await ask(`${manage}/submissions/${number}`, { account: ines, method: 'DELETE' })
    await database.query('update notices set send_at = now()')
    await sendNotices(sender)
    expect(sent).toHaveLength(2)
  })

  test('is in what each one downloads', async () => {
    const number = await withAccount()
    await write(number, 'Dinos.')
    await answer(number, 'Hola.', await lastIn(number))
    const { body } = await ask<object>(`${manage}/submissions.json`, { account: ines })
    expect(body).toMatchObject({
      submissions: [
        {
          messages: [
            { isOfUnit: true, text: 'Dinos.' },
            { isOfUnit: false, text: 'Hola.' },
          ],
        },
      ],
    })
    expect(JSON.stringify(body)).not.toContain('Robledo')
    expect((await ask('/api/submissions.json', { account: marcos })).body).toMatchObject({
      submissions: [{ messages: [{ text: 'Dinos.' }, { text: 'Hola.', isYours: true }] }],
    })
  })
})

const ids = async () => {
  const { rows } = await database.query<{ id: string }>(`select id from users where subject = 'ines'`)
  return { ines: rows[0]!.id }
}

describe('what is answered by email', () => {
  test('goes back to its request, with what comes with it, and it is not another one', async () => {
    const number = await byEmail()
    const to = await answerAddress()
    await decide(number)
    const text = 'Aquí está.\r\n\r\nEl 2 de enero de 2027, Universidad <u@example.org> escribió:\r\n> Hola.'
    const papers = [{ name: 'papel.pdf', content: 'un pdf' }]
    expect(await receive(emailWithFiles({ to, 'message-id': '<2@example.org>' }, text, papers))).toBe(1)
    // The same one again.
    await receive(emailWithFiles({ to, 'message-id': '<2@example.org>' }, text, papers))
    const found = await table()
    expect(found).toMatchObject({ total: 1, submissions: [{ isUnanswered: true }] })
    const { email, request, answers } = await read(number)
    expect(email).toMatchObject({ text: 'Hola.', files: [] })
    expect(answers).toEqual({ what: 'Hola.' })
    expect(request!.state.id).toBe('accepted')
    expect(request!.messages).toMatchObject([
      { text: 'Aquí está.', email: { files: [{ name: 'papel.pdf' }], lost: [] } },
    ])
    expect(request!.messages[0]!.email).not.toHaveProperty('from')
    const { files, original } = request!.messages[0]!.email!
    const headers = await headersOf(database, ines)
    const download = (id: string) =>
      app.inject({ url: `${manage}/submissions/${number}/files/${id}`, headers })
    expect((await download(files[0]!.id)).body).toBe('un pdf')
    expect((await download(original!)).body).toContain('escribió:')
    const code = (await database.query('select reply_code from submissions')).rows[0].reply_code
    expect((await ask<Reply>(`/api/replies/${code}`)).body.messages).toMatchObject([
      { text: 'Aquí está.', isYours: true, files: ['papel.pdf'] },
    ])
  })

  test('says from where it comes if it is not from the address that is known', async () => {
    const number = await byEmail()
    const to = await answerAddress()
    const from = 'Vega <otra@example.org>'
    await receive(emailWith({ to, from, 'message-id': '<2@example.org>' }, 'Soy yo.'))
    expect(await messagesIn(number)).toMatchObject([{ text: 'Soy yo.', email: { from: 'otra@example.org' } }])
  })

  test('also arrives if it answers to what it had sent, and only if it is the same person', async () => {
    const number = await byEmail()
    const again = { 'in-reply-to': '<1@example.org>', references: '<0@example.org> <1@example.org>' }
    await receive(emailWith({ ...again, 'message-id': '<2@example.org>' }, 'Se me olvidaba.'))
    expect(await messagesIn(number)).toMatchObject([{ text: 'Se me olvidaba.' }])
    const other = { ...again, from: 'otra@example.org', 'message-id': '<3@example.org>' }
    await receive(emailWith(other, 'Yo también.'))
    expect(await table()).toMatchObject({ total: 2 })
    expect(await messagesIn(number)).toHaveLength(1)
  })

  test('goes back also if its person has an account, and if the form does not take requests by email', async () => {
    await database.query('update forms set takes_email = false')
    const number = await withAccount()
    await write(number, 'Dinos.')
    const to = await answerAddress()
    await receive(emailWith({ to, from: 'Marcos@example.org' }, 'Hola.'))
    expect(await messagesIn(number)).toMatchObject([{ isOfUnit: true }, { text: 'Hola.' }])
    expect((await messagesIn(number))[1]!.email).not.toHaveProperty('from')
  })

  test('is for nobody if the code is not known, or if the request has been removed', async () => {
    const number = await byEmail()
    const to = await answerAddress()
    const other = 'solicitudes+re.aaaa-bbbb-cccc@example.org'
    expect(await receive(emailWith({ to: other, 'message-id': '<2@example.org>' }))).toBe(0)
    await ask(`${manage}/submissions/${number}`, { account: ines, method: 'DELETE' })
    expect(await receive(emailWith({ to, 'message-id': '<2@example.org>' }))).toBe(0)
  })

  test('is apart if a program has written it, and somebody can add it to its request', async () => {
    const number = await byEmail()
    const to = await answerAddress()
    const headers = { to, 'auto-submitted': 'auto-replied', 'message-id': '<2@example.org>' }
    await receive(emailWithFiles(headers, 'Vuelvo el lunes.', [{ name: 'papel.pdf', content: 'un pdf' }]))
    expect(await messagesIn(number)).toEqual([])
    const [email] = await discarded()
    expect(email).toMatchObject({ why: 'automatic', answersTo: number })
    const url = `${manage}/discarded-emails/${email!.id}/submission`
    expect(await ask(url, { account: ines, method: 'POST' })).toMatchObject({ status: 201, body: { number } })
    expect(await messagesIn(number)).toMatchObject([
      { text: 'Vuelvo el lunes.', email: { files: [{ name: 'papel.pdf' }] } },
    ])
    expect(await table()).toMatchObject({ total: 1 })
    expect(await discarded()).toEqual([])
  })

  test('goes away with the request, also if it was apart', async () => {
    const number = await byEmail()
    const to = await answerAddress()
    await receive(emailWith({ to, 'message-id': '<2@example.org>' }, 'Uno.'))
    await receive(emailWith({ to, 'message-id': '<3@example.org>', precedence: 'auto_reply' }, 'Dos.'))
    expect((await database.query('select from emails')).rowCount).toBe(3)
    await ask(`${manage}/submissions/${number}`, { account: ines, method: 'DELETE' })
    for (const what of ['emails', 'submission_messages', 'files'])
      // oxlint-disable-next-line no-await-in-loop -- There are only three.
      expect((await database.query(`select from ${what}`)).rowCount).toBe(0)
  })

  test('is offered in what is told of its state, once its person is in contact with who reviews it', async () => {
    const number = await byEmail()
    await sendAll()
    const payload = { from: 'received', state: 'accepted', isEmailed: true }
    await ask(`${manage}/submissions/${number}/state`, { account: ines, method: 'PUT', payload })
    const [told] = await sendAll()
    expect(told!.replyTo!.address).toMatch(/^solicitudes\+re\./)
    expect(told!.text).toContain('le llegará a Servicio de Ayudas')
    await database.query('update submissions set email_code = null')
    await ask(`${manage}/submissions/${number}/state`, {
      account: ines,
      method: 'PUT',
      payload: { from: 'accepted', state: 'reviewing', isEmailed: true },
    })
    expect((await sendAll())[0]!.replyTo!.address).toBe('ayudas@example.org')
  })
})

test('nobody else can write, nor say that it is read', async () => {
  const number = await withAccount()
  await write(number, 'Dinos.')
  const payload = { text: 'Hola.' }
  for (const account of [marcos, lorena]) {
    // oxlint-disable-next-line no-await-in-loop -- One after another.
    const { status } = await ask(`${manage}/submissions/${number}/messages/read`, {
      account,
      method: 'PUT',
      payload,
    })
    expect(status).toBe(403)
  }
  expect((await ask(`/api/submissions/${number}/messages`, { method: 'POST', payload })).status).toBe(401)
  expect((await ask('/api/replies/NADA/messages', { method: 'POST', payload })).status).toBe(404)
})
