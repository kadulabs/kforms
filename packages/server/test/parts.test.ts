import type {
  Corrections,
  Inbox,
  ManagedForm,
  ManagedFormList,
  ManagedSubmission,
  MemberList,
  NewMember,
  Receipt,
  Results,
  Session,
  SubmissionTable,
  WrittenAnswers,
} from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { sendNotices } from '../src/notices.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, pretendEmail, publicUrl, startApp } from './start-app.ts'

// Who sees only some of the submissions of a form. It is of Inés, and Marcos only sees the ones of Law.

const options = [
  { id: 'law', label: 'Derecho' },
  { id: 'arts', label: 'Bellas Artes' },
  { id: 'both', label: 'Las dos' },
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
            { id: 'days', type: 'choices', label: 'Qué días', options },
            { id: 'why', type: 'text', label: 'Por qué' },
          ],
        },
      ],
    },
  ],
}
const law = { question: 'faculty', options: ['law'] }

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
const addMarcos = async (part = law) => {
  const { status, body } = await add({ email: marcos.email, role: 'partial', part })
  expect(status).toBe(200)
  return (body as MemberList).members.find(({ name }) => name === marcos.name)!
}
const send = async (answers: object) => {
  const payload = { version: 1, key: randomUUID(), answers, isAnonymous: false }
  const response = await app.inject({ url: '/api/forms/change/submissions', method: 'POST', payload })
  expect(response.statusCode).toBe(201)
  return response.json<Receipt>().number
}
const sendOfEach = async () => ({
  law: await send({ faculty: { option: 'law' }, why: 'Trabajo por la mañana' }),
  arts: await send({ faculty: { option: 'arts' }, why: 'Estudio otra cosa' }),
  none: await send({ why: 'No lo sé' }),
})
const table = async (account = marcos) =>
  (await ask(`${manage}/submissions`, account)).body as SubmissionTable
const numbersFor = async (account = marcos) => (await table(account)).submissions.map(({ number }) => number)

describe('who sees some of the submissions', () => {
  test('finds only those in the table, and sees which ones they are', async () => {
    const numbers = await sendOfEach()
    const added = await addMarcos()
    expect(added).toMatchObject({ role: 'partial', part: law })
    expect(await table()).toMatchObject({ total: 1, found: 1, submissions: [{ number: numbers.law }] })
    expect((await table(ines)).total).toBe(3)
    const own = (await ask(manage)).body as ManagedForm
    expect(own).toMatchObject({
      role: 'partial',
      submissions: 1,
      toReview: 1,
      sees: [{ question: 'Facultad', options: ['Derecho'] }],
    })
    const { forms } = (await ask('/api/manage/forms')).body as ManagedFormList
    expect(forms).toMatchObject([{ slug: 'change', role: 'partial', submissions: 1, toReview: 1 }])
    expect((await ask(manage, ines)).body).not.toHaveProperty('sees')
  })

  test('cannot do anything with the others, as if they did not exist', async () => {
    const numbers = await sendOfEach()
    await addMarcos()
    const mine = `${manage}/submissions/${numbers.law}`
    expect(((await ask(mine)).body as ManagedSubmission).number).toBe(numbers.law)
    expect((await ask(mine)).body).not.toHaveProperty('place.next')
    expect((await ask(`${mine}/notes`, marcos, 'POST', { text: 'Le llamo' })).status).toBe(201)
    expect((await ask(`${mine}/messages/read`, marcos, 'PUT', {})).status).toBe(200)
    const accepted = { from: 'received', state: 'accepted' }
    expect((await ask(`${mine}/state`, marcos, 'PUT', accepted)).status).toBe(200)
    const nothing = { status: 404, body: { error: 'not_found' } }
    for (const number of [numbers.arts, numbers.none]) {
      const other = `${manage}/submissions/${number}`
      const file = `${other}/files/${randomUUID()}`
      const results = [
        ask(other),
        ask(other, marcos, 'PATCH', { comment: 'Hola' }),
        ask(`${other}/notes`, marcos, 'POST', { text: 'Le llamo' }),
        ask(`${other}/messages`, marcos, 'POST', { text: 'Hola' }),
        ask(`${other}/messages/read`, marcos, 'PUT', {}),
        ask(`${other}/joined`, marcos, 'POST', { into: numbers.law }),
        ask(`${other}/notes/${randomUUID()}`, marcos, 'DELETE'),
        ask(`${other}/marks/why`, marcos, 'PATCH', { points: 1 }),
        ask(`${other}/state`, marcos, 'PUT', accepted),
        ask(`${other}/answers`, marcos, 'PUT', { answers: { why: 'Hola' }, reason: 'Una errata' }),
        ask(file),
      ]
      // oxlint-disable-next-line no-await-in-loop -- One after another.
      expect(await Promise.all(results)).toEqual(results.map(() => nothing))
    }
  })

  test('downloads and sums up only those', async () => {
    await sendOfEach()
    await addMarcos()
    const csv = (await ask(`${manage}/submissions.csv`)).body as string
    expect(csv).toContain('Trabajo por la mañana')
    expect(csv).not.toContain('Estudio otra cosa')
    expect(csv).not.toContain('No lo sé')
    expect((await ask(`${manage}/submissions.json`)).body).toMatchObject({ submissions: [{}] })
    expect((await ask(`${manage}/results`)).body as Results).toMatchObject({ total: 1 })
    const { answers } = (await ask(`${manage}/results/why`)).body as WrittenAnswers
    expect(answers.map(({ text }) => text)).toEqual(['Trabajo por la mañana'])
    expect(((await ask(`${manage}/corrections`)).body as Corrections).total).toBe(1)
  })

  test('has only those among the ones that wait', async () => {
    const numbers = await sendOfEach()
    await addMarcos()
    expect((await ask('/api/session')).body as Session).toMatchObject({ requests: 1, managesForms: true })
    const inbox = (await ask('/api/manage/requests')).body as Inbox
    expect(inbox).toMatchObject({ forms: [{ toReview: 1 }], requests: [{ number: numbers.law }] })
    expect(inbox.requests).toHaveLength(1)
  })

  test('cannot do what is for who sees all of them, or changes the form', async () => {
    await addMarcos()
    const refused = [
      ask(`${manage}/draft`),
      ask(`${manage}/allowlist`),
      ask(manage, marcos, 'PATCH', { state: 'closed' }),
      ask(`${manage}/scores`, marcos, 'PUT', { isReleased: true, numbers: [] }),
      add({ email: lorena.email, role: 'viewer' }).then(() =>
        ask(`${manage}/members`, marcos, 'POST', { email: marcos.email, role: 'viewer' }),
      ),
    ]
    expect((await Promise.all(refused)).map(({ status }) => status)).toEqual(refused.map(() => 403))
  })

  test('does not know how many there are in what is published of all of them', async () => {
    await addMarcos()
    await sendOfEach()
    expect((await ask(`${manage}/public-results`)).body).toEqual({})
  })

  test('is only told of those by email', async () => {
    const { id } = await addMarcos()
    expect((await ask(`${manage}/members/${id}`, marcos, 'PATCH', { isNotified: true })).status).toBe(200)
    await sendOfEach()
    const sent: Message[] = []
    const email = { send: async (message: Message) => void sent.push(message) }
    await database.query(`update notices set send_at = now()`)
    const sender = { database, email, institution: 'Universidad', publicUrl, timeZone: 'Europe/Madrid' }
    await sendNotices(sender as unknown as Parameters<typeof sendNotices>[0])
    expect(sent.map(({ subject }) => subject)).toEqual(['Respuesta nueva en «Cambio de grupo»'])
  })
})

describe('which ones somebody sees', () => {
  test.each([
    ['one of several answers', { question: 'faculty', options: ['law', 'arts'] }, ['law', 'arts']],
    ['an answer among the ones that were marked', { question: 'days', options: ['arts'] }, ['two']],
  ])('can be the ones with %s', async (_what, part, expected) => {
    const { law: first, arts } = await sendOfEach()
    const days = [{ option: 'law' }, { option: 'arts' }]
    const two = await send({ days })
    await send({ days: [{ option: 'law' }] })
    await addMarcos(part)
    const numbers: Record<string, string> = { law: first, arts, two }
    expect((await numbersFor()).toSorted()).toEqual(expected.map((name) => numbers[name]!).toSorted())
  })

  test('change when who sent it changes its answer', async () => {
    await database.query('update forms set needs_account = true, allows_changes = true')
    const payload = {
      version: 1,
      key: randomUUID(),
      answers: { faculty: { option: 'law' } },
      isAnonymous: false,
    }
    const { body } = await ask('/api/forms/change/submissions', lorena, 'POST', payload)
    const { number } = body as Receipt
    await addMarcos()
    expect(await numbersFor()).toEqual([number])
    const answers = { faculty: { option: 'arts' } }
    const changed = await ask(`/api/submissions/${number}`, lorena, 'PUT', { version: 1, answers })
    expect(changed.status).toBe(200)
    expect(await numbersFor()).toEqual([])
  })

  test('are the ones of all its ways of entering', async () => {
    const numbers = await sendOfEach()
    const grouped = { ...marcos, groups: ['arts-office'] }
    await keepPerson(database, grouped)
    await addMarcos()
    const arts = { question: 'faculty', options: ['arts'] }
    expect((await add({ group: 'arts-office', role: 'partial', part: arts })).status).toBe(200)
    expect(await numbersFor(grouped)).toEqual([numbers.arts, numbers.law])
    // And if it sees all of them in one of them, all of them.
    expect((await add({ group: 'arts-office', role: 'viewer' })).status).toBe(200)
    expect(await numbersFor(grouped)).toHaveLength(3)
  })

  test('are kept for who has not entered yet', async () => {
    const numbers = await sendOfEach()
    await add({ email: lorena.email, role: 'partial', part: law })
    await keepPerson(database, lorena)
    expect(await numbersFor(lorena)).toEqual([numbers.law])
  })

  test('can be changed, until it sees all of them', async () => {
    const numbers = await sendOfEach()
    const { id } = await addMarcos()
    const change = (settings: object) => ask(`${manage}/members/${id}`, ines, 'PATCH', settings)
    await change({ role: 'partial', part: { question: 'faculty', options: ['arts'] } })
    expect(await numbersFor()).toEqual([numbers.arts])
    const { body } = await change({ role: 'viewer' })
    expect((body as MemberList).members.find((member) => member.id === id)).not.toHaveProperty('part')
    expect(await numbersFor()).toHaveLength(3)
  })

  test.each([
    ['without saying which ones', undefined],
    ['of a question that is not of options', { question: 'why', options: ['law'] }],
    ['of an answer that there is not', { question: 'faculty', options: ['law', 'medicine'] }],
  ])('cannot be given %s', async (_what, part) => {
    const refused = { status: 422, body: { error: 'invalid_part' } }
    expect(await add({ email: marcos.email, role: 'partial', ...(part && { part }) })).toEqual(refused)
  })

  test('are not said of who sees all of them', async () => {
    expect((await add({ email: marcos.email, role: 'viewer', part: law })).status).toBe(422)
  })

  test('can also be of an answer that is no longer there', async () => {
    const numbers = await sendOfEach()
    const next = structuredClone(form)
    next.pages[0]!.blocks[0]!.questions[0] = {
      id: 'faculty',
      type: 'choice',
      label: 'Centro',
      options: [{ id: 'law', label: 'Derecho y Empresa' }],
    }
    await database.query(
      `with version as (
        insert into form_versions (form_id, number, definition) select id, 2, $1 from forms returning form_id
      ) update forms set published_version = 2 from version where id = form_id`,
      [JSON.stringify(next)],
    )
    await addMarcos({ question: 'faculty', options: ['arts'] })
    expect(await numbersFor()).toEqual([numbers.arts])
    const { questions } = (await ask(`${manage}/members`, ines)).body as MemberList
    expect(questions[0]).toEqual({
      id: 'faculty',
      label: 'Centro',
      options: [
        { id: 'law', label: 'Derecho y Empresa' },
        { id: 'arts', label: 'Bellas Artes' },
        { id: 'both', label: 'Las dos' },
      ],
    })
  })
})

test('who takes the form sees everything', async () => {
  await sendOfEach()
  await addMarcos()
  expect((await ask(`${manage}/handover`, ines, 'PUT', { email: marcos.email })).status).toBe(200)
  expect((await ask('/api/handovers/change/accept', marcos, 'POST')).status).toBe(200)
  expect(await numbersFor()).toHaveLength(3)
})

test('each route that they can use looks only for those', async () => {
  const routes: string[] = []
  const other = startApp(database)
  other.addHook('onRoute', ({ method, url, config }) => {
    const canUseIt = config?.access === 'summary' || config?.access === 'partial'
    if (canUseIt && method !== 'HEAD') routes.push(`${String(method)} ${url}`)
  })
  await other.ready()
  await other.close()
  // With `:number` it is checked before. One more without it has to be tried here first.
  expect(routes.filter((route) => !route.includes('/:number')).toSorted()).toEqual([
    'DELETE /api/manage/forms/:slug/members/me',
    'DELETE /api/manage/forms/:slug/texts/:id',
    'GET /api/manage/forms/:slug',
    'GET /api/manage/forms/:slug/corrections',
    'GET /api/manage/forms/:slug/members',
    'GET /api/manage/forms/:slug/public-results',
    'GET /api/manage/forms/:slug/results',
    'GET /api/manage/forms/:slug/results/:question',
    'GET /api/manage/forms/:slug/submissions',
    'GET /api/manage/forms/:slug/submissions.csv',
    'GET /api/manage/forms/:slug/submissions.json',
    'GET /api/manage/forms/:slug/submissions.xlsx',
    'GET /api/manage/forms/:slug/submissions.zip',
    'GET /api/manage/forms/:slug/team',
    'GET /api/manage/forms/:slug/texts',
    'PATCH /api/manage/forms/:slug/members/:id',
    'PUT /api/manage/forms/:slug/columns',
    'PUT /api/manage/forms/:slug/team',
    'PUT /api/manage/forms/:slug/texts',
  ])
})
