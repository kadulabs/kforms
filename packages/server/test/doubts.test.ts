import type { DoubtList, FormSettings } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { sendDoubtReplies } from '../src/doubt-emails.ts'
import type { Email, Message } from '../src/email.ts'
import type { Account } from '../src/identity.ts'
import { createLimit } from '../src/limits.ts'
import { keepPerson } from '../src/people.ts'
import { changeSettings, publishDraft, publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, publicUrl, startApp } from './start-app.ts'

const form = {
  ...newForm('Ayudas de viaje'),
  responsible: 'Secretaría de Viajes',
  contact: 'viajes@example.org',
  translations: {
    en: {
      offered: true,
      texts: {
        title: { text: 'Travel grants' },
        'trip.title': { text: 'Trip' },
        'amount.label': { text: 'Amount' },
      },
    },
  },
  pages: [
    {
      id: 'person',
      title: 'Quién eres',
      blocks: [{ id: 'who', questions: [{ id: 'phone', type: 'phone', label: 'Teléfono' }] }],
    },
    {
      id: 'trip',
      title: 'El viaje',
      blocks: [
        {
          id: 'costs',
          title: 'Gastos',
          description: 'Sólo los del viaje',
          questions: [
            {
              id: 'amount',
              type: 'number',
              label: 'Importe',
              unit: '€',
              decimals: 2,
              help: 'Con IVA',
              moreHelp: 'Lo que pone en la factura.',
              format: { moreHelp: [{ from: 0, to: 2, bold: true }] },
            },
            { id: 'days', type: 'number', label: 'Días', max: 10 },
            { id: 'bill', type: 'file', label: 'Factura' },
          ],
        },
      ],
    },
  ],
} as Form

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let sent: Message[] = []
/** What happens with some addresses. */
let failures: Record<string, object> = {}
const email: Email = {
  send: async (message) => {
    const failure = failures[message.to]
    if (failure) throw Object.assign(new Error('No'), failure)
    sent.push(message)
  },
}
const send = () =>
  sendDoubtReplies({
    database,
    email,
    institution: 'Universidad de Ejemplo',
    publicUrl,
    timeZone: 'Europe/Madrid',
  })

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { email, limits: { doubts: createLimit(1000, 60) } })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  sent = []
  failures = {}
  await publishForm(database, 'viajes', form, await keepPerson(database, ines))
  await set({ takesDoubts: true })
})

const formId = async () => {
  const { rows } = await database.query<{ id: string }>(`select id from forms where slug = 'viajes'`)
  return rows[0]!.id
}
const set = async (settings: FormSettings) => changeSettings(database, await formId(), settings)

interface Asking {
  account?: Account | undefined
  server?: typeof app
  [name: string]: unknown
}
const ask = async ({ account, server = app, ...more }: Asking = {}) => {
  const response = await server.inject({
    method: 'POST',
    url: '/api/forms/viajes/doubts',
    headers: account ? await headersOf(database, account) : {},
    payload: { key: randomUUID(), version: 1, part: 'amount', text: '¿Con IVA?', ...more },
  })
  return response.statusCode
}
const get = async (url: string, account?: Account, server = app) => {
  const headers = account ? await headersOf(database, account) : {}
  const response = await server.inject({ url, headers })
  return { status: response.statusCode, body: response.json() }
}
const read = async (): Promise<DoubtList> => (await get('/api/manage/forms/viajes/doubts', ines)).body
const reply = async (payload: object, account = ines) => {
  const headers = await headersOf(database, account)
  const url = '/api/manage/forms/viajes/doubts/replies'
  const response = await app.inject({ method: 'POST', url, headers, payload })
  return { status: response.statusCode, body: response.json() }
}
const idsOf = async () => (await read()).parts.flatMap(({ doubts }) => doubts.map(({ id }) => id))
const lucia = 'lucia@example.org'

describe('to ask something while a form is being answered', () => {
  test('a form does not take doubts until somebody says so', async () => {
    await set({ takesDoubts: false })
    expect((await get('/api/forms/viajes')).body).not.toHaveProperty('doubts')
    expect(await ask({ email: lucia })).toBe(409)
    expect((await get('/api/manage/forms/viajes', ines)).body).not.toHaveProperty('doubts')
    await set({ takesDoubts: true })
    expect((await get('/api/forms/viajes')).body.doubts).toEqual({ isKnown: false, own: [] })
    expect((await get('/api/manage/forms/viajes', ines)).body).toMatchObject({ takesDoubts: true, doubts: 0 })
  })

  test('without an account, somebody says where the answer has to arrive', async () => {
    expect(await ask()).toBe(401)
    expect(await ask({ email: 'lucia' })).toBe(400)
    expect(await ask({ email: ` ${lucia} ` })).toBe(204)
    const { parts } = await read()
    expect(parts[0]!.doubts).toEqual([
      { id: expect.any(String), text: '¿Con IVA?', askedAt: expect.any(String), email: lucia },
    ])
  })

  test('without a server of email, only who signs in can ask', async () => {
    const quiet = startApp(database)
    expect((await get('/api/forms/viajes', undefined, quiet)).body).not.toHaveProperty('doubts')
    expect(await ask({ email: lucia, server: quiet })).toBe(409)
    await set({ needsAccount: true })
    expect((await get('/api/forms/viajes', marcos, quiet)).body.doubts).toEqual({ isKnown: true, own: [] })
    expect(await ask({ account: marcos, server: quiet })).toBe(204)
    await quiet.close()
  })

  test('with its account, it is known who asks, and it sees what it has asked', async () => {
    await set({ needsAccount: true })
    expect(await ask({ email: lucia })).toBe(401)
    expect(await ask({ account: marcos })).toBe(204)
    expect((await read()).parts[0]!.doubts[0]).toMatchObject({
      person: 'Marcos Vidal',
      email: 'marcos@example.org',
    })
    const { doubts } = (await get('/api/forms/viajes', marcos)).body
    expect(doubts).toEqual({
      isKnown: true,
      to: 'marcos@example.org',
      own: [{ id: expect.any(String), part: 'amount', text: '¿Con IVA?', askedAt: expect.any(String) }],
    })
    expect((await get('/api/forms/viajes', lorena)).body.doubts.own).toEqual([])
  })

  test('who cannot answer it cannot ask either', async () => {
    await set({ needsAccount: true, isLimited: true })
    expect(await ask({ account: marcos })).toBe(403)
    await database.query('update forms set stopped_at = now()')
    expect(await ask({ account: marcos })).toBe(410)
  })

  test('it is about something of the form that is open', async () => {
    expect(await ask({ email: lucia, part: 'nothing' })).toBe(400)
    expect(await ask({ email: lucia, text: '  \n ' })).toBe(400)
    expect(await ask({ email: lucia, version: 2 })).toBe(404)
    expect(await ask({ email: lucia, part: 'costs' })).toBe(204)
    expect(await ask({ email: lucia, part: 'person' })).toBe(204)
  })

  test('the same one that arrives twice is only one', async () => {
    const key = randomUUID()
    expect(await ask({ email: lucia, key })).toBe(204)
    expect(await ask({ email: lucia, key })).toBe(204)
    expect(await read()).toMatchObject({ open: 1, closed: 0 })
  })

  test('from the same network, only some of them', async () => {
    const strict = startApp(database, { email, limits: { doubts: createLimit(1, 60) } })
    expect(await ask({ email: lucia, server: strict })).toBe(204)
    expect(await ask({ email: lucia, server: strict })).toBe(429)
    await strict.close()
  })
})

describe('what had been written in the page', () => {
  const answers = { amount: 1500.5, days: 12, phone: '+34600111222', bill: [{ id: randomUUID() }], other: 1 }

  test('it arrives only if who asks sends it, also what is not right, and nothing of another page', async () => {
    await ask({ email: lucia, answers })
    await ask({ email: lucia, text: 'Otra' })
    const [first, second] = (await read()).parts[0]!.doubts
    expect(first!.answered).toEqual([
      { label: 'Importe', lines: ['1500,50\u00a0€'] },
      { label: 'Días', lines: ['12'] },
    ])
    expect(second).not.toHaveProperty('answered')
  })

  test('in an anonymous form it does not arrive: it would say who answers that', async () => {
    await set({ needsAccount: true, isAnonymous: true })
    expect(await ask({ account: marcos, answers })).toBe(204)
    expect((await read()).parts[0]!.doubts[0]).not.toHaveProperty('answered')
    const { rows } = await database.query('select answers from doubts')
    expect(rows).toEqual([{ answers: null }])
  })
})

describe('who manages the form', () => {
  test('sees them next to the help that each part has, first the ones with more doubts waiting', async () => {
    await ask({ email: lucia, part: 'person', text: 'Una' })
    await ask({ email: lucia, text: 'Dos' })
    await ask({ email: 'pau@example.org', text: 'Tres' })
    const { parts, ...rest } = await read()
    expect(rest).toMatchObject({ open: 3, closed: 0, sendsEmail: true })
    expect(parts).toMatchObject([
      {
        part: 'amount',
        kind: 'question',
        name: 'Importe',
        page: { number: 2, title: 'El viaje' },
        help: 'Con IVA',
        moreHelp: 'Lo que pone en la factura.',
        format: { moreHelp: [{ from: 0, to: 2, bold: true }] },
        doubts: [{ text: 'Dos' }, { text: 'Tres' }],
      },
      { part: 'person', kind: 'page', name: 'Quién eres', doubts: [{ text: 'Una' }] },
    ])
  })

  test('sees apart the ones of something that is no longer in the form', async () => {
    await ask({ email: lucia })
    const without = structuredClone(form)
    without.pages.pop()
    delete without.translations
    await database.query('update forms set draft = $1, draft_revision = 2', [JSON.stringify(without)])
    expect(await publishDraft(database, await formId(), 2)).toMatchObject({ version: 2 })
    const { parts } = await read()
    expect(parts).toMatchObject([{ name: 'Importe', isGone: true, page: { number: 2 } }])
    expect(parts[0]).not.toHaveProperty('moreHelp')
  })

  test('answers several with the same text, and one that is already answered stays as it is', async () => {
    await ask({ email: lucia })
    await ask({ email: 'pau@example.org' })
    const [first, second] = await idsOf()
    expect((await reply({ doubts: [first], answer: ' Sí, con IVA.\n' })).body).toEqual({ done: [first] })
    expect((await reply({ doubts: [first, second], answer: 'No' })).body).toEqual({ done: [second] })
    const { open, closed, parts } = await read()
    expect({ open, closed }).toEqual({ open: 0, closed: 2 })
    expect(parts[0]!.doubts.map((doubt) => [doubt.email, doubt.closed])).toEqual([
      ['pau@example.org', expect.objectContaining({ answer: 'No', by: 'Inés Robledo', email: 'waiting' })],
      [lucia, expect.objectContaining({ answer: 'Sí, con IVA.' })],
    ])
    expect((await get('/api/manage/forms/viajes', ines)).body.doubts).toBe(0)
  })

  test('closes one that needs no answer, and can still answer it later', async () => {
    await ask({ email: lucia })
    const [id] = await idsOf()
    expect((await reply({ doubts: [id] })).body).toEqual({ done: [id] })
    expect((await reply({ doubts: [id] })).body).toEqual({ done: [] })
    expect((await read()).parts[0]!.doubts[0]!.closed).toEqual({ at: expect.any(String), by: 'Inés Robledo' })
    await send()
    expect(sent).toEqual([])
    expect((await reply({ doubts: [id], answer: 'Al final, sí' })).body).toEqual({ done: [id] })
    expect((await reply({ doubts: [id], answer: ' ' })).status).toBe(400)
  })

  test('still sees them when the form no longer takes any', async () => {
    await ask({ email: lucia })
    await set({ takesDoubts: false })
    expect((await get('/api/manage/forms/viajes', ines)).body).toMatchObject({
      takesDoubts: false,
      doubts: 1,
    })
    expect((await read()).open).toBe(1)
  })

  test('only if it sees all that the form receives', async () => {
    const url = '/api/manage/forms/viajes/doubts'
    expect((await get(url, marcos)).status).toBe(403)
    await keepPerson(database, marcos)
    await database.query(
      `insert into form_members (form_id, user_id, role) select $1, id, 'viewer' from users where email = 'marcos@example.org'`,
      [await formId()],
    )
    expect((await get(url, marcos)).status).toBe(200)
    await ask({ email: lucia })
    await database.query('update forms set stopped_at = now(), hides_submissions = true')
    expect((await get(url, ines)).status).toBe(403)
    expect((await get('/api/manage/forms/viajes', ines)).body).not.toHaveProperty('doubts')
  })
})

const say = async ({ account, server = app, ...more }: Asking = {}) => {
  const response = await server.inject({
    method: 'POST',
    url: '/api/forms/viajes/help',
    headers: account ? await headersOf(database, account) : {},
    payload: { version: 1, part: 'amount', isSolved: true, ...more },
  })
  return response.statusCode
}
/** Publish it again, with something else in that question. */
const publishWith = async (version: number, more: object) => {
  const next = structuredClone(form)
  Object.assign(next.pages[1]!.blocks[0]!.questions[0]!, more)
  await database.query('update forms set draft = $1, draft_revision = $2', [JSON.stringify(next), version])
  expect(await publishDraft(database, await formId(), version)).toMatchObject({ version })
}

describe('whether the help was enough', () => {
  test('who manages the form sees how many times it was and how many it was not, and not who said it', async () => {
    expect((await read()).parts).toMatchObject([{ part: 'amount', doubts: [] }])
    expect((await read()).parts[0]).not.toHaveProperty('opinions')
    expect(await say()).toBe(204)
    expect(await say({ isSolved: false })).toBe(204)
    expect(await say({ account: marcos })).toBe(204)
    expect((await read()).parts).toMatchObject([{ part: 'amount', opinions: { solved: 2, unsolved: 1 } }])
    const { rows } = await database.query('select * from help_opinions')
    expect(rows).toEqual([{ form_id: await formId(), version: 1, part: 'amount', solved: 2, unsolved: 1 }])
  })

  test('only what is said of the help that there is now', async () => {
    await say()
    await publishWith(2, { label: 'Importe total' })
    await say({ version: 2, isSolved: false })
    expect((await read()).parts[0]!.opinions).toEqual({ solved: 1, unsolved: 1 })
    await publishWith(3, { moreHelp: 'El total de la factura.' })
    expect((await read()).parts[0]).not.toHaveProperty('opinions')
    // Somebody had the other one open.
    await say({ version: 2 })
    await say({ version: 3 })
    expect((await read()).parts[0]!.opinions).toEqual({ solved: 1, unsolved: 0 })
  })

  test('only of a help that there is, in a form that takes doubts, and if it can be answered', async () => {
    expect(await say({ part: 'days' })).toBe(400)
    expect(await say({ part: 'nothing' })).toBe(400)
    expect(await say({ version: 2 })).toBe(404)
    await set({ needsAccount: true })
    expect(await say()).toBe(401)
    expect(await say({ account: marcos })).toBe(204)
    await set({ isLimited: true })
    expect(await say({ account: marcos })).toBe(403)
    await set({ needsAccount: false, takesDoubts: false })
    expect(await say()).toBe(409)
    await database.query('update forms set stopped_at = now()')
    expect(await say()).toBe(410)
  })

  test('from the same network, only some of them', async () => {
    const strict = startApp(database, { email, limits: { opinions: createLimit(1, 60) } })
    expect(await say({ server: strict })).toBe(204)
    expect(await say({ server: strict })).toBe(429)
    await strict.close()
  })
})

describe('the answer', () => {
  test('arrives by email, with what was asked, in the language in which the form was read', async () => {
    await ask({ email: lucia, text: '¿Con IVA?\n¿O sin él?', language: 'en' })
    await reply({ doubts: await idsOf(), answer: 'Con IVA.\n<Siempre>' })
    await send()
    await send()
    expect(sent).toHaveLength(1)
    const { to, subject, text, html, replyTo } = sent[0]!
    expect({ to, subject, replyTo }).toEqual({
      to: lucia,
      subject: 'Answer to your question: Travel grants',
      replyTo: { name: 'Secretaría de Viajes', address: 'viajes@example.org' },
    })
    expect(text).toBe(`Universidad de Ejemplo
Travel grants

Your question has been answered.

You asked about “Amount”:
¿Con IVA?
¿O sin él?

Answer:
Con IVA.
<Siempre>

Open the form:
${publicUrl}/viajes

--
Any questions? Reply to this email and Secretaría de Viajes will receive it.`)
    expect(html).toContain('Con IVA.<br>&lt;Siempre&gt;')
    expect((await read()).parts[0]!.doubts[0]!.closed).toMatchObject({ email: 'sent' })
  })

  test('with a closed form, it does not say to open it', async () => {
    await ask({ email: lucia })
    await set({ state: 'closed' })
    await reply({ doubts: await idsOf(), answer: 'Sí' })
    await send()
    expect(sent[0]!.text).not.toContain('Abrir el formulario')
    expect(sent[0]!.html).not.toContain('href')
  })

  test('with its account, it is also in the form and with what it has sent', async () => {
    await set({ needsAccount: true })
    await ask({ account: marcos, language: 'en' })
    await ask({ account: marcos, part: 'who', text: 'Otra' })
    // In the order of the form.
    const [other, amount] = await idsOf()
    await reply({ doubts: [amount], answer: 'Sí, con IVA' })
    await reply({ doubts: [other] })
    await send()
    expect(sent.map(({ to }) => to)).toEqual(['marcos@example.org'])
    const own = (await get('/api/forms/viajes', marcos)).body.doubts.own
    expect(own).toMatchObject([
      { part: 'amount', answer: 'Sí, con IVA', closedAt: expect.any(String) },
      { part: 'who', closedAt: expect.any(String) },
    ])
    expect((await get('/api/submissions', marcos)).body.doubts).toEqual([
      {
        id: other,
        part: 'who',
        text: 'Otra',
        askedAt: expect.any(String),
        closedAt: expect.any(String),
        title: 'Ayudas de viaje',
        language: 'es',
        slug: 'viajes',
      },
      {
        id: amount,
        part: 'amount',
        text: '¿Con IVA?',
        answer: 'Sí, con IVA',
        askedAt: expect.any(String),
        closedAt: expect.any(String),
        title: 'Travel grants',
        language: 'en',
        about: 'Amount',
        slug: 'viajes',
      },
    ])
    expect((await get('/api/submissions', ines)).body).not.toHaveProperty('doubts')
  })

  test('is not sent to an address of an account that nobody has checked, and it is still read here', async () => {
    await set({ needsAccount: true })
    const unchecked = { ...marcos, isEmailVerified: false }
    await ask({ account: unchecked })
    expect((await get('/api/forms/viajes', unchecked)).body.doubts).not.toHaveProperty('to')
    await reply({ doubts: await idsOf(), answer: 'Sí' })
    await send()
    expect(sent).toEqual([])
    expect((await read()).parts[0]!.doubts[0]!.closed).not.toHaveProperty('email')
  })

  test('says when an address does not exist, and waits if the server does not work', async () => {
    await ask({ email: lucia })
    await ask({ email: 'pau@example.org' })
    await reply({ doubts: await idsOf(), answer: 'Sí' })
    failures = { [lucia]: { command: 'RCPT TO', responseCode: 550, response: '550 5.1.1 User unknown' } }
    await send()
    expect(sent.map(({ to }) => to)).toEqual(['pau@example.org'])
    const states = (await read()).parts[0]!.doubts.map((doubt) => [doubt.email, doubt.closed!.email])
    expect(Object.fromEntries(states)).toEqual({ [lucia]: 'failed', 'pau@example.org': 'sent' })
    await ask({ email: 'ana@example.org' })
    await reply({ doubts: (await idsOf()).slice(0, 1), answer: 'Sí' })
    failures = { 'ana@example.org': { code: 'ECONNREFUSED' } }
    await expect(send()).rejects.toThrow('No')
    expect((await read()).parts[0]!.doubts[0]!.closed).toMatchObject({ email: 'waiting' })
  })
})
