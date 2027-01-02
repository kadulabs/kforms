import type { ManagedForm, ManagedFormList, MemberList, NewMember, Receipt, Results } from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { sendNotices } from '../src/notices.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, pretendEmail, publicUrl, startApp } from './start-app.ts'

// Who sees only what all the submissions of a form say together. It is of Inés, and Marcos sees its summary.

const options = [
  { id: 'law', label: 'Derecho' },
  { id: 'arts', label: 'Bellas Artes' },
  { id: 'other', label: 'Otra', asksWhich: true },
]
const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Cambio de grupo',
  request: true,
  pages: [
    {
      id: 'change',
      title: '',
      blocks: [
        {
          id: 'what',
          questions: [
            { id: 'faculty', type: 'choice', label: 'Facultad', options },
            { id: 'urgent', type: 'yes-no', label: '¿Corre prisa?' },
            { id: 'why', type: 'text', label: 'Por qué' },
            { id: 'proof', type: 'file', label: 'Justificante' },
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
  app = startApp(database, { email: pretendEmail })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'change', form, await keepPerson(database, ines))
  await keepPerson(database, marcos)
})

type Method = 'GET' | 'PUT' | 'POST' | 'PATCH' | 'DELETE'
const ask = async (url: string, account = marcos, method: Method = 'GET', payload?: object) => {
  const headers = await headersOf(database, account)
  const response = await app.inject({ url, method, headers, ...(payload && { payload }) })
  const isJson = `${response.headers['content-type']}`.includes('json')
  return { status: response.statusCode, body: (isJson ? response.json() : response.body) as unknown }
}
const manage = '/api/manage/forms/change'
const add = (member: NewMember) => ask(`${manage}/members`, ines, 'POST', member)
const addMarcos = async () => {
  const { status, body } = await add({ email: marcos.email, role: 'summary' })
  expect(status).toBe(200)
  return (body as MemberList).members.find(({ name }) => name === marcos.name)!
}
const send = async (answers: object) => {
  const payload = { version: 1, key: randomUUID(), answers, isAnonymous: false }
  const response = await app.inject({ url: '/api/forms/change/submissions', method: 'POST', payload })
  expect(response.statusCode).toBe(201)
  return response.json<Receipt>().number
}
const law = { faculty: { option: 'law' }, why: 'Trabajo por la mañana' }
const arts = { faculty: { option: 'arts' }, why: 'Estudio otra cosa' }
/** One after another, and it returns the number of the last one. */
async function sendAll(...all: object[]): Promise<string> {
  let last = ''
  // oxlint-disable-next-line no-await-in-loop -- So that they arrive in order.
  for (const each of all) last = await send(each)
  return last
}
const resultsOf = async (query = '', account = marcos) => {
  const { status, body } = await ask(`${manage}/results${query}`, account)
  expect(status).toBe(200)
  return body as Results
}
const questionIn = ({ questions }: Results, id: string) => questions.find((each) => each.id === id)!

describe('who sees only the summary', () => {
  test('has the form among its own, with how many there are and nothing to review', async () => {
    await sendAll(law, arts, law)
    expect(await addMarcos()).toMatchObject({ role: 'summary' })
    const own = (await ask(manage)).body as ManagedForm
    expect(own).toMatchObject({ role: 'summary', submissions: 3 })
    for (const hidden of ['sees', 'toReview', 'doubts', 'notified']) expect(own).not.toHaveProperty(hidden)
    const { forms } = (await ask('/api/manage/forms')).body as ManagedFormList
    expect(forms).toMatchObject([{ slug: 'change', role: 'summary', submissions: 3 }])
    expect((await ask('/api/manage/requests')).body).toMatchObject({ forms: [], requests: [] })
  })

  test('reads what they say together, without what anybody has written', async () => {
    await sendAll(law, law, { ...arts, faculty: { option: 'other', text: 'Enfermería' } }, arts)
    await addMarcos()
    const results = await resultsOf()
    expect(results.total).toBe(4)
    expect(questionIn(results, 'faculty')).toMatchObject({
      answered: 4,
      summary: { options: [{ count: 2 }, { count: 1 }, { count: 1 }] },
    })
    expect(questionIn(results, 'why')).toEqual({
      id: 'why',
      label: 'Por qué',
      answered: 4,
      summary: { kind: 'texts' },
    })
    expect(JSON.stringify(results)).not.toMatch(/Enfermería|Trabajo por|Estudio otra/)
    expect(JSON.stringify(await resultsOf('', ines))).toMatch(/Enfermería/)
  })

  test('does not read what one or two people have answered', async () => {
    await addMarcos()
    await sendAll(law, law)
    const few = await resultsOf()
    expect(few).toMatchObject({ total: 2, isTooFew: true, questions: [] })
    expect(few).not.toHaveProperty('progress')
    await sendAll(arts, arts, { ...law, urgent: true })
    const all = await resultsOf()
    expect(all).not.toHaveProperty('isTooFew')
    expect(all.progress?.requests?.toReview).toBe(5)
    // Only one person has said whether it is urgent.
    expect(questionIn(all, 'urgent')).toEqual({ id: 'urgent', label: '¿Corre prisa?', answered: 1 })
    const ofArts = await resultsOf('?only=faculty.arts')
    expect(ofArts).toMatchObject({ total: 2, all: 5, isTooFew: true, questions: [] })
    expect((await resultsOf('?only=faculty.law')).total).toBe(3)
    expect(await resultsOf('?only=faculty.arts', ines)).not.toHaveProperty('isTooFew')
  })

  test('compares only the groups with three people or more', async () => {
    await addMarcos()
    await sendAll(
      ...[true, true, false].map((urgent) => ({ ...law, urgent })),
      ...[true, false].map((urgent) => ({ ...arts, urgent })),
    )
    const { compared } = questionIn(await resultsOf('?by=faculty'), 'urgent')
    expect(compared).toMatchObject({ few: 1, groups: [{ id: 'law', count: 3, counts: [2, 1] }] })
    expect((await resultsOf('?by=faculty')).progress?.requests?.compared).toMatchObject({
      few: 1,
      groups: [{ id: 'law' }],
    })
    const whole = questionIn(await resultsOf('?by=faculty', ines), 'urgent').compared
    expect(whole?.groups).toHaveLength(2)
    expect(whole).not.toHaveProperty('few')
  })

  test('cannot open, download nor change anything', async () => {
    const number = await sendAll(law, arts, law)
    const { id } = await addMarcos()
    const one = `${manage}/submissions/${number}`
    const answers = { why: 'Hola' }
    const asked: [string, Method?, object?][] = [
      [`${manage}/submissions`],
      [`${manage}/submissions.csv?timeZone=UTC`],
      [`${manage}/submissions.xlsx?timeZone=UTC`],
      [`${manage}/submissions.json?timeZone=UTC`],
      [`${manage}/submissions.zip?timeZone=UTC&question=proof`],
      [`${manage}/results/why`],
      [`${manage}/doubts`],
      [`${manage}/expected`],
      [`${manage}/corrections`],
      [`${manage}/team`],
      [`${manage}/draft`],
      [`${manage}/public-results/new`],
      [one],
      [`${one}/files/${randomUUID()}`],
      [one, 'PATCH', { comment: 'Hola' }],
      [`${one}/notes`, 'POST', { text: 'Le llamo' }],
      [`${one}/messages`, 'POST', { text: 'Hola' }],
      [`${one}/messages/read`, 'PUT', {}],
      [`${one}/joined`, 'POST', { into: number }],
      [`${manage}/texts`],
      [`${manage}/texts`, 'PUT', { name: 'Hola', text: 'Hola' }],
      [`${manage}/texts/${randomUUID()}`, 'DELETE'],
      [`${one}/state`, 'PUT', { from: 'received', state: 'accepted' }],
      [`${one}/answers`, 'PUT', { answers, reason: 'Una errata' }],
      [one, 'DELETE'],
      [`${manage}/members`, 'POST', { email: marcos.email, role: 'editor' }],
      [`${manage}/members/${id}`, 'PATCH', { role: 'viewer' }],
    ]
    const results = await Promise.all(
      asked.map(async ([url, method, payload]) => ({
        url,
        method,
        ...(await ask(url, marcos, method, payload)),
      })),
    )
    expect(results.filter(({ status }) => status !== 403)).toEqual([])
    expect((await ask(one, ines)).status).toBe(200)
  })

  test('can only use these routes', async () => {
    const routes: string[] = []
    const other = startApp(database)
    other.addHook('onRoute', ({ method, url, config }) => {
      if (config?.access === 'summary' && method !== 'HEAD') routes.push(`${String(method)} ${url}`)
    })
    await other.ready()
    await other.close()
    expect(routes.toSorted()).toEqual([
      'DELETE /api/manage/forms/:slug/members/me',
      'GET /api/manage/forms/:slug',
      'GET /api/manage/forms/:slug/members',
      'GET /api/manage/forms/:slug/public-results',
      'GET /api/manage/forms/:slug/results',
    ])
  })

  test('receives no email with each submission', async () => {
    const { id } = await addMarcos()
    const member = `${manage}/members/${id}`
    expect((await ask(member, ines, 'PATCH', { isNotified: true })).body).not.toHaveProperty(
      'members.1.isNotified',
    )
    await send(law)
    // It received them before, when it saw all of them.
    await ask(member, ines, 'PATCH', { role: 'viewer' })
    await ask(member, ines, 'PATCH', { isNotified: true })
    await ask(member, ines, 'PATCH', { role: 'summary' })
    await send(arts)
    const sent: Message[] = []
    const sender = {
      database,
      email: { send: async (message: Message) => void sent.push(message) },
      institution: 'Universidad de Ejemplo',
      publicUrl,
    }
    await sendNotices(sender as unknown as Parameters<typeof sendNotices>[0])
    expect(sent).toEqual([])
  })

  test('sees more if it can also enter in another way', async () => {
    await sendAll(law, arts, law)
    await addMarcos()
    const grouped = { ...marcos, groups: ['derecho'] }
    await add({ group: 'derecho', role: 'partial', part: { question: 'faculty', options: ['law'] } })
    expect((await ask(manage, grouped)).body).toMatchObject({
      role: 'partial',
      submissions: 2,
      sees: [{ question: 'Facultad', options: ['Derecho'] }],
    })
    expect((await ask(`${manage}/submissions`, grouped)).body).toMatchObject({ total: 2 })
    await ask(`${manage}/everyone`, ines, 'PUT', { role: 'viewer' })
    expect((await ask(`${manage}/submissions`)).body).toMatchObject({ total: 3 })
  })

  test('can leave the form, and its owner can give it more', async () => {
    await sendAll(law, arts, law)
    const { id } = await addMarcos()
    await ask(`${manage}/members/${id}`, ines, 'PATCH', { role: 'viewer' })
    expect((await ask(`${manage}/submissions`)).body).toMatchObject({ total: 3 })
    await ask(`${manage}/members/${id}`, ines, 'PATCH', { role: 'summary' })
    expect((await ask(`${manage}/submissions`)).status).toBe(403)
    expect((await ask(`${manage}/members/me`, marcos, 'DELETE')).status).toBe(200)
    expect((await ask(`${manage}/results`)).status).toBe(403)
  })
})
