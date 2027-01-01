import type {
  AnsweredForm,
  ManagedSubmission,
  PublishedVersion,
  Receipt,
  ReleasedScores,
  SubmissionTable,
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
import { answers, quiz } from './lab.ts'
import { headersOf, ines, marcos, pretendEmail, publicUrl, startApp } from './start-app.ts'

// To tell who has answered a questionnaire that its score is published, and to read it with the link that arrives.

const [page, ...others] = quiz.pages
/** It also asks for two emails: the first one is the one of who answers. */
const withEmail: Form = {
  ...quiz,
  pages: [
    {
      ...page!,
      blocks: [
        ...page!.blocks,
        {
          id: 'who',
          questions: [
            { id: 'email', type: 'email', label: 'Tu correo' },
            { id: 'tutor', type: 'email', label: 'El de tu tutora' },
          ],
        },
      ],
    },
    ...others,
  ],
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let sent: Message[] = []
let failure: object | undefined
const sender = () => ({
  database,
  email: {
    send: async (message: Message) => {
      if (failure) throw Object.assign(new Error('It fails'), failure)
      sent.push(message)
    },
  },
  institution: 'Universidad de Ejemplo',
  publicUrl,
  timeZone: 'Europe/Madrid',
})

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
  await publishForm(database, 'lab', withEmail, await keepPerson(database, ines))
  await database.query('update forms set is_told_later = true')
  sent = []
  failure = undefined
})

const manage = '/api/manage/forms/lab'
const ask = async (
  url: string,
  { from = app, ...options }: { from?: typeof app; method?: 'PUT' | 'PATCH'; payload?: object } = {},
) => (await from.inject({ url, headers: await headersOf(database, ines), ...options })).json() as unknown

/** Somebody answers, without its account if it is not said, and it is corrected. */
async function receive(
  changes: Record<string, unknown> = {},
  { account, language, from = app }: Answering = {},
) {
  const response = await from.inject({
    method: 'POST',
    url: '/api/forms/lab/submissions',
    payload: {
      version: 1,
      key: randomUUID(),
      answers: { ...answers, ...changes },
      language,
      isAnonymous: false,
    },
    ...(account && { headers: await headersOf(database, account) }),
  })
  expect(response.statusCode).toBe(201)
  const receipt = response.json() as Receipt
  const { number } = receipt
  await ask(`${manage}/submissions/${number}/marks/burn`, { method: 'PATCH', payload: { points: 1 } })
  return receipt
}
interface Answering {
  account?: typeof marcos
  language?: string
  from?: typeof app
}
const release = (receipts: Receipt[], { isTold = true, isReleased = true, from = app } = {}) =>
  ask(`${manage}/scores`, {
    from,
    method: 'PUT',
    payload: { isReleased, isTold, numbers: receipts.map(({ number }) => number) },
  }) as Promise<ReleasedScores>
const codeIn = (message: Message | undefined) => /\/reply\/([\w-]+)/.exec(message?.text ?? '')?.[1]
const open = async (code: string | undefined) => {
  const response = await app.inject({ url: `/api/replies/${code}` })
  return { status: response.statusCode, body: response.json() as AnsweredForm }
}
const waiting = async () => (await database.query('select from reply_emails')).rowCount

describe('without an account', () => {
  test('a link arrives where it was written, and who has it reads the score', async () => {
    const receipt = await receive({ email: 'lucia@example.org', tutor: 'tutora@example.org' })
    expect(receipt).toMatchObject({ isNamed: false, isScoreLater: true, scoreTo: 'lucia@example.org' })
    expect(await release([receipt])).toEqual({ changed: 1, told: 1 })
    await sendReplies(sender())
    expect(sent).toHaveLength(1)
    const [message] = sent as [Message]
    expect(message).toMatchObject({
      to: 'lucia@example.org',
      subject: 'Ya está tu nota: Seguridad en el laboratorio',
      replyTo: { name: 'Inés Robledo', address: 'ines@example.org' },
    })
    expect(message.text).toContain(`con el número ${receipt.number}.`)
    expect(message.text).toContain('Este enlace es sólo tuyo')
    expect(message.text).not.toContain('comentarios')
    // Neither the score nor what was answered.
    expect(message.text + message.html).not.toMatch(/de 9|La etiqueta|Llamar/)
    expect(message.html).toContain(`href="${publicUrl}/reply/${codeIn(message)}"`)

    const { status, body } = await open(codeIn(message))
    expect(status).toBe(200)
    expect(body).toMatchObject({
      number: receipt.number,
      score: { points: 3, of: 9 },
      answers: { drink: true },
    })
    expect(body).not.toHaveProperty('scoreState')
    expect(await waiting()).toBe(0)
  })

  test('the link does not open anything if the score is hidden, or if nobody can open the form', async () => {
    const receipt = await receive({ email: 'lucia@example.org' })
    await release([receipt])
    await sendReplies(sender())
    const code = codeIn(sent[0])
    await release([receipt], { isReleased: false })
    expect((await open(code)).status).toBe(404)
    // It is the same one if it is published again.
    await release([receipt])
    await sendReplies(sender())
    expect(codeIn(sent[1])).toBe(code)
    expect((await open(code)).status).toBe(200)
    for (const change of [
      `told = 'nothing'`,
      'trashed_at = now()',
      `stopped_at = now(), told = 'marks', trashed_at = null`,
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- One after another.
      await database.query(`update forms set ${change}`)
      // oxlint-disable-next-line no-await-in-loop -- The same.
      expect((await open(code)).status).toBe(404)
    }
    expect((await open('8KQ4-TM2P-XW3D')).status).toBe(404)
  })

  test('who has not written its email cannot be told, and that is known before', async () => {
    const [byLink, nobody] = [
      await receive({ email: 'lucia@example.org' }),
      await receive({ tutor: 'tutora@example.org' }),
    ]
    expect(nobody).not.toHaveProperty('scoreTo')
    const table = (await ask(`${manage}/submissions`)) as SubmissionTable
    expect(table).toMatchObject({
      toRelease: [nobody.number, byLink.number],
      readByLink: [byLink.number],
      notRead: [nobody.number],
    })
    const one = (await ask(`${manage}/submissions/${byLink.number}`)) as ManagedSubmission
    expect(one.reader).toBe('link')
    expect(await release([byLink, nobody])).toEqual({ changed: 2, told: 1 })
  })

  test('if no email is sent, nobody without an account can read it', async () => {
    const silent = startApp(database)
    const receipt = await receive({ email: 'lucia@example.org' }, { from: silent })
    expect(receipt).not.toHaveProperty('scoreTo')
    const table = (await ask(`${manage}/submissions`, { from: silent })) as SubmissionTable
    expect(table).toMatchObject({ readByLink: [], notRead: [receipt.number] })
    expect(await release([receipt], { from: silent })).toEqual({ changed: 1, told: 0 })
    await silent.close()
  })
})

describe('with an account', () => {
  beforeEach(() => database.query('update forms set needs_account = true'))

  test('it arrives at the one of the account, and it is read there', async () => {
    const receipt = await receive({ email: 'other@example.org' }, { account: marcos })
    expect(receipt).not.toHaveProperty('scoreTo')
    await ask(`${manage}/submissions/${receipt.number}/marks/spill`, {
      method: 'PATCH',
      payload: { comment: 'Casi.' },
    })
    await release([receipt])
    await sendReplies(sender())
    const [message] = sent as [Message]
    expect(message.to).toBe('marcos@example.org')
    expect(message.text).toContain(`${publicUrl}/sent/${receipt.number}`)
    expect(message.text).toContain('También te han escrito comentarios.')
    expect(message.text).toContain('Te pedirá que entres con tu cuenta.')
    expect(codeIn(message)).toBeUndefined()
  })

  test('not if nobody has checked its email', async () => {
    const receipt = await receive({}, { account: marcos })
    await database.query(`update users set is_email_verified = false where name = 'Marcos Vidal'`)
    expect(await release([receipt])).toEqual({ changed: 1, told: 0 })
  })

  test('in the language in which it was answered', async () => {
    const definition = JSON.stringify({
      ...withEmail,
      translations: {
        en: { offered: true, texts: { title: { text: 'Safety in the lab', source: quiz.title } } },
      },
    })
    await database.query('update form_versions set definition = $1', [definition])
    const receipt = await receive({}, { account: marcos, language: 'en' })
    await release([receipt])
    await sendReplies(sender())
    expect(sent[0]!.subject).toMatch(/^Your score is ready: /)
    expect(sent[0]!.html).toContain('<html lang="en">')
  })
})

/** Water goes first, that was wrong, and what had been answered is corrected again. */
const publishWater = async (isTold = true) => {
  const headers = await headersOf(database, ines)
  const { form, revision } = (await ask(`${manage}/draft`)) as { form: Form; revision: number }
  const text = JSON.stringify(form).replace('"right":["tell"]', '"right":["water"]')
  const saved = await app.inject({
    method: 'PUT',
    url: `${manage}/draft`,
    headers,
    payload: { form: JSON.parse(text) as Form, revision },
  })
  const response = await app.inject({
    method: 'POST',
    url: `${manage}/versions`,
    headers,
    payload: { ...saved.json<object>(), regrades: { isTold } },
  })
  return response.json<PublishedVersion>().regraded!.told
}

describe('when something else is right', () => {
  test('who could already read its score and has another one is told, and nobody else', async () => {
    const [up, same, unpublished] = [
      await receive({ email: 'up@example.org' }),
      await receive({ email: 'same@example.org', spill: { option: 'paper' } }),
      await receive({ email: 'unpublished@example.org' }),
    ]
    await release([up, same])
    await sendReplies(sender())
    const code = codeIn(sent.find(({ to }) => to === 'up@example.org'))
    sent = []
    expect(await publishWater()).toBe(1)
    await sendReplies(sender())
    expect(sent).toHaveLength(1)
    const [message] = sent as [Message]
    expect(message).toMatchObject({
      to: 'up@example.org',
      subject: 'Ha cambiado tu nota: Seguridad en el laboratorio',
    })
    expect(message.text).toContain('Se ha cambiado una respuesta correcta y tu nota es otra.')
    expect(codeIn(message)).toBe(code)
    expect((await open(code)).body.score).toMatchObject({ points: 4, of: 9 })
    expect((await ask(`${manage}/submissions`)) as SubmissionTable).toMatchObject({
      toRelease: [unpublished.number],
    })
  })

  test('nobody is told if it is not asked', async () => {
    await release([await receive({ email: 'up@example.org' })])
    await sendReplies(sender())
    sent = []
    expect(await publishWater(false)).toBe(0)
    await sendReplies(sender())
    expect(sent).toEqual([])
  })

  test('who has not been told yet that there is a score is told that, and not that it is another one', async () => {
    await release([await receive({ email: 'up@example.org' })])
    expect(await publishWater()).toBe(0)
    await sendReplies(sender())
    expect(sent.map(({ subject }) => subject)).toEqual(['Ya está tu nota: Seguridad en el laboratorio'])
  })
})

describe('when it is sent', () => {
  test('only if it is asked, and not if it is hidden before', async () => {
    const [one, two] = [
      await receive({ email: 'one@example.org' }),
      await receive({ email: 'two@example.org' }),
    ]
    expect(await release([one], { isTold: false })).toEqual({ changed: 1, told: 0 })
    await release([two])
    await release([two], { isReleased: false })
    await sendReplies(sender())
    expect(sent).toEqual([])
  })

  test('it waits while the form is suspended, or if the score is no longer told', async () => {
    await release([await receive({ email: 'one@example.org' })])
    await database.query('update forms set stopped_at = now()')
    await sendReplies(sender())
    await database.query(`update forms set stopped_at = null, told = 'nothing'`)
    await sendReplies(sender())
    expect(sent).toEqual([])
    await database.query(`update forms set told = 'score'`)
    await sendReplies(sender())
    expect(sent).toHaveLength(1)
  })

  test('one that is refused does not stop the others, and if the server does not answer it is tried later', async () => {
    await release([await receive({ email: 'one@example.org' })])
    failure = {}
    await expect(sendReplies(sender())).rejects.toThrow('It fails')
    expect(await waiting()).toBe(1)
    await sendReplies(sender())
    failure = { command: 'RCPT TO', responseCode: 550, response: '550 5.1.1 User unknown' }
    await database.query('update reply_emails set send_at = now()')
    await sendReplies(sender())
    expect(await waiting()).toBe(0)
  })
})
