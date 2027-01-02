import type { DeliveredSheet, ManagedSubmission, Reply, SubmissionTable } from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { leftToday } from '../src/asked-emails.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { sendReplies } from '../src/reply-emails.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, pretendEmail, publicUrl, startApp } from './start-app.ts'

// Who writes something for each person can have them told by email, with a link to read it. Marcos has an account, and Ana has
// never signed in.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Curso de verano',
  pages: [
    {
      id: 'course',
      title: '',
      blocks: [{ id: 'what', questions: [{ id: 'hours', type: 'number', label: 'Horas' }] }],
    },
  ],
}
const mostEmails = 3

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let sent: Message[] = []
let failures: Record<string, object> = {}

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { email: pretendEmail, invitationsPerDay: mostEmails })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'course', form, await keepPerson(database, ines))
  await database.query('update forms set is_delivered = true')
  await keepPerson(database, marcos)
  sent = []
  failures = {}
})

const sendAll = () =>
  sendReplies({
    database,
    email: {
      send: async (message: Message) => {
        const failure = failures[String(message.to)]
        if (failure) throw Object.assign(new Error('No'), failure)
        sent.push(message)
      },
    },
    institution: 'Universidad de Ejemplo',
    publicUrl,
    timeZone: 'Europe/Madrid',
  })

const see = async (people: string[], more: object = {}, from = app) => {
  const response = await from.inject({
    method: 'PUT',
    url: '/api/manage/forms/course/deliveries',
    headers: await headersOf(database, ines),
    payload: {
      columns: ['hours'],
      rows: people.map((email, place) => ({ email, cells: [20 + place] })),
      ...more,
    },
  })
  expect(response.statusCode).toBe(200)
  return response.json<DeliveredSheet>()
}
const give = async (people: string[], isTold = true) =>
  see(people, { isTold, seen: (await see(people)).seen })
const manage = async <Read>(path = '') =>
  (
    await app.inject({
      url: `/api/manage/forms/course/submissions${path}`,
      headers: await headersOf(database, ines),
    })
  ).json<Read>()
const noticesOf = async () => {
  const { submissions } = await manage<SubmissionTable>()
  const all = await Promise.all(submissions.map(({ number }) => manage<ManagedSubmission>(`/${number}`)))
  return Object.fromEntries(all.map(({ deliveredTo, notice }) => [deliveredTo, notice]))
}
const open = async (code: string | undefined) => {
  const response = await app.inject({ url: `/api/replies/${code}` })
  return { status: response.statusCode, body: response.json<Reply>() }
}
const codeIn = (message: Message | undefined) => /\/reply\/([\w-]+)/.exec(message?.text ?? '')?.[1]
const ana = 'ana@example.org'

test('each person receives its link, and the email does not say what there is', async () => {
  expect(await give([marcos.email, ana])).toMatchObject({ isSaved: true, added: 2, left: mostEmails })
  expect(await noticesOf()).toEqual({ [marcos.email]: { state: 'waiting' }, [ana]: { state: 'waiting' } })
  await sendAll()
  expect(sent.map(({ to }) => to).toSorted()).toEqual([ana, marcos.email])
  const [hers, his] = sent.toSorted((one, other) => (String(one.to) < String(other.to) ? -1 : 1))
  const { submissions } = await manage<SubmissionTable>()
  const numberOf = (email: string) => submissions.find(({ deliveredTo }) => deliveredTo === email)!.number
  expect(hers).toMatchObject({
    subject: 'Hay algo para ti: Curso de verano',
    replyTo: { name: ines.name, address: ines.email },
  })
  expect(hers!.text).toContain(`con el número ${numberOf(ana)}`)
  expect(hers!.text).toContain('Este enlace es sólo tuyo')
  // With an account, it is among what is its own.
  expect(his!.text).toContain(`Leerlo:\n${publicUrl}/sent/${numberOf(marcos.email)}`)
  for (const { text, html } of sent) expect(`${text} ${html}`).not.toMatch(/Horas|\b2[01]\b(?! de)/)
  expect(await noticesOf()).toEqual({
    [marcos.email]: { state: 'sent', sentAt: expect.any(String) },
    [ana]: { state: 'sent', sentAt: expect.any(String) },
  })

  const code = codeIn(hers)
  const { status, body } = await open(code)
  expect(status).toBe(200)
  expect(body).toMatchObject({ number: numberOf(ana), isReceived: true, answers: { hours: 21 } })
  // The link that it already has is still good when it signs in.
  await keepPerson(database, { ...marcos, subject: 'ana', email: ana, name: 'Ana' })
  expect((await open(code)).status).toBe(200)
  // It is sent once.
  await sendAll()
  expect(sent).toHaveLength(2)
})

test('doubts go to the contact of the form, if it says one', async () => {
  await database.query(
    `update form_versions set definition = definition || '{"contact":"cursos@example.org","responsible":"Cursos"}'`,
  )
  await give([ana])
  await sendAll()
  expect(sent[0]!.replyTo).toEqual({ name: 'Cursos', address: 'cursos@example.org' })
  expect(sent[0]!.text).not.toContain('Inés')
})

test('nobody is told if it has not been asked, nor when something is changed', async () => {
  await give([ana], false)
  const { submissions } = await manage<SubmissionTable>()
  const change = { rows: [{ email: ana, number: submissions[0]!.number, cells: [30] }] }
  const { seen } = await see([], change)
  expect(await see([], { ...change, seen, isTold: true })).toMatchObject({ isSaved: true, changed: 1 })
  await sendAll()
  expect(sent).toEqual([])
  expect(await noticesOf()).toEqual({ [ana]: undefined })
})

test('who could not be told is said, and why', async () => {
  failures = { [ana]: { command: 'RCPT TO', responseCode: 550, response: '550 5.1.1 User unknown' } }
  await give([ana, marcos.email])
  expect((await manage<SubmissionTable>()).unreached).toBeUndefined()
  await sendAll()
  expect(sent).toHaveLength(1)
  const { unreached, submissions } = await manage<SubmissionTable>()
  const { number } = submissions.find(({ deliveredTo }) => deliveredTo === ana)!
  expect(unreached).toEqual({ total: 1, first: [{ number, email: ana, failure: 'unknown' }] })
  expect((await noticesOf())[ana]).toEqual({ state: 'failed', failure: 'unknown' })
})

const write = async (given: object, number?: string) => {
  const response = await app.inject({
    method: number ? 'PUT' : 'POST',
    url: `/api/manage/forms/course/deliveries${number ? `/${number}` : ''}`,
    headers: await headersOf(database, ines),
    payload: { email: ana, answers: { hours: 20 }, isTold: true, ...given },
  })
  return { status: response.statusCode, ...response.json<{ number: string; error?: string }>() }
}

describe('by hand', () => {
  test('with another address, the link of the first one is no longer good', async () => {
    const { number } = await write({ email: 'aan@example.org' })
    await sendAll()
    const first = codeIn(sent[0])
    expect((await open(first)).status).toBe(200)
    failures = { 'aan@example.org': { command: 'RCPT TO', responseCode: 550 } }
    expect(await write({}, number)).toMatchObject({ status: 200 })
    expect(await noticesOf()).toEqual({ [ana]: { state: 'waiting' } })
    expect((await open(first)).status).toBe(404)
    await sendAll()
    expect(sent.map(({ to }) => to)).toEqual(['aan@example.org', ana])
    expect((await open(codeIn(sent[1]))).body).toMatchObject({ number, answers: { hours: 20 } })
  })

  test('one that has not been sent yet does not arrive at the first address', async () => {
    const { number } = await write({ email: 'aan@example.org' })
    await write({ isTold: false }, number)
    await sendAll()
    expect(sent).toEqual([])
    expect(await noticesOf()).toEqual({ [ana]: undefined })
  })

  test('when only what it says is changed, nobody is told again', async () => {
    const { number } = await write({})
    await sendAll()
    expect(await write({ answers: { hours: 30 } }, number)).toMatchObject({ status: 200 })
    await sendAll()
    expect(sent).toHaveLength(1)
    expect((await noticesOf())[ana]).toMatchObject({ state: 'sent' })
  })

  test('not if nobody else can be told today', async () => {
    await give(['a@example.org', 'b@example.org', 'c@example.org'])
    expect(await write({})).toMatchObject({ status: 422, error: 'too_many' })
    expect(await write({ isTold: false })).toMatchObject({ status: 201 })
  })
})

describe('how many in a day', () => {
  const people = ['a@example.org', 'b@example.org', 'c@example.org', 'd@example.org']

  test('with more new ones than that nothing is kept, unless nobody is told', async () => {
    expect(await give(people)).toMatchObject({ isSaved: false, left: mostEmails })
    expect(await give(people, false)).toMatchObject({ isSaved: true })
  })

  test('they count with the invitations, whoever changes them later', async () => {
    await give(people.slice(0, 2))
    const personId = await keepPerson(database, ines)
    expect(await leftToday(database, { personId, most: mostEmails })).toBe(1)
    await database.query('update submissions set delivered_by = $1', [await keepPerson(database, marcos)])
    expect(await see([ana])).toMatchObject({ left: 1 })
  })
})

const notices = async (method: 'PUT' | 'DELETE', which?: string) => {
  const response = await app.inject({
    method,
    url: '/api/manage/forms/course/deliveries/notices',
    headers: await headersOf(database, ines),
    ...(which && { payload: { which } }),
  })
  return { status: response.statusCode, ...response.json<{ total?: number; error?: string }>() }
}

const tellOne = async (number: string) => {
  const url = `/api/manage/forms/course/deliveries/${number}/notice`
  const response = await app.inject({ method: 'PUT', url, headers: await headersOf(database, ines) })
  return { status: response.statusCode, ...response.json<{ total?: number }>() }
}

describe('later', () => {
  test('the ones that nobody was told of, and only once', async () => {
    await give([ana, marcos.email], false)
    await give(['eva@example.org'])
    expect(await manage<SubmissionTable>()).toMatchObject({ untold: 2 })
    expect(await notices('PUT', 'untold')).toEqual({ status: 200, total: 2 })
    expect(await notices('PUT', 'untold')).toEqual({ status: 200, total: 0 })
    expect(await manage<SubmissionTable>()).not.toHaveProperty('untold')
    await sendAll()
    expect(sent.map(({ to }) => to).toSorted()).toEqual([ana, 'eva@example.org', marcos.email])
    expect(codeIn(sent.find(({ to }) => to === ana))).toBeDefined()
    expect(codeIn(sent.find(({ to }) => to === marcos.email))).toBeUndefined()
  })

  test('the ones that could not be, or they are left as they are', async () => {
    failures = { [ana]: { command: 'RCPT TO', responseCode: 552 } }
    await give([ana, marcos.email])
    await sendAll()
    expect(await manage<SubmissionTable>()).toMatchObject({ unreached: { total: 1 } })
    expect(await notices('PUT', 'failed')).toEqual({ status: 200, total: 1 })
    expect(await manage<SubmissionTable>()).not.toHaveProperty('unreached')
    await sendAll()
    expect(await notices('DELETE')).toEqual({ status: 200, total: 1 })
    const table = await manage<SubmissionTable>()
    expect(table).not.toHaveProperty('unreached')
    expect(table.untold).toBe(1)
    expect(sent).toHaveLength(1)
  })

  test('one of them once more, with the same link', async () => {
    await give([ana])
    await sendAll()
    const { submissions } = await manage<SubmissionTable>()
    expect(await tellOne(submissions[0]!.number)).toEqual({ status: 200, total: 1 })
    // It is already on its way.
    expect(await tellOne(submissions[0]!.number)).toEqual({ status: 200, total: 0 })
    await sendAll()
    expect(sent).toHaveLength(2)
    expect(codeIn(sent[1])).toBe(codeIn(sent[0]))
  })

  test('not more than what is left for today, nor if the form is answered again', async () => {
    await give(['a@example.org', 'b@example.org', 'c@example.org', 'd@example.org'], false)
    expect(await notices('PUT', 'untold')).toEqual({ status: 422, error: 'too_many' })
    await database.query('update forms set is_delivered = false')
    expect(await notices('PUT', 'untold')).toEqual({ status: 409, error: 'not_delivered' })
  })
})

test('without a server of email it is not offered, and nobody can ask for it', async () => {
  const without = startApp(database)
  const { seen, ...seenFirst } = await see([ana], {}, without)
  expect(seenFirst).not.toHaveProperty('left')
  expect(await see([ana], { seen, isTold: true }, without)).toMatchObject({ isSaved: false })
  await without.close()
})
