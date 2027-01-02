import type {
  AnsweredForm,
  ManagedSubmission,
  NextFormChoice,
  NextFormDraft,
  NextFormList,
  Receipt,
  SubmissionTable,
} from '@kaduforms/api'
import type { Form, Question } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

// Marcos asks for the aid of a trip and, when it is accepted, it says what it has spent. Inés manages both forms.

const formWith = (title: string, questions: Question[], more: Partial<Form> = {}): Form => ({
  schemaVersion: 1,
  language: 'es',
  title,
  pages: [{ id: 'page', title: '', blocks: [{ id: 'block', questions }] }],
  ...more,
})
const option = (id: string, label: string) => ({ id, label })
const aid = formWith(
  'Ayuda de viaje',
  [
    { id: 'name', type: 'text', label: 'Nombre' },
    {
      id: 'faculty',
      type: 'choice',
      label: 'Facultad',
      options: [option('law', 'Derecho'), option('arts', 'Bellas Artes')],
    },
  ],
  {
    request: true,
    team: {
      id: 'team',
      title: '',
      blocks: [
        {
          id: 'decision',
          questions: [
            { id: 'granted', type: 'number', label: 'Importe concedido', unit: '€', told: true },
            { id: 'points', type: 'number', label: 'Puntos' },
          ],
        },
      ],
    },
  },
)
const spent = formWith('Justificación', [
  { id: 'who', type: 'text', label: 'Nombre' },
  {
    id: 'centre',
    type: 'choice',
    label: 'Facultad',
    options: [option('a', 'Bellas Artes'), option('b', 'Música')],
  },
  { id: 'amount', type: 'number', label: 'Importe concedido', unit: '€' },
  { id: 'aid', type: 'text', label: 'Número de la ayuda' },
  { id: 'secret', type: 'number', label: 'Puntos' },
])
const brought = {
  who: 'name',
  centre: 'faculty',
  amount: 'granted',
  aid: 'submissionNumber',
  secret: 'points',
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database)
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  const owner = await keepPerson(database, ines)
  await publishForm(database, 'aid', aid, owner)
  await publishForm(database, 'spent', spent, owner)
  await database.query('update forms set needs_account = true')
})

type Method = 'GET' | 'PUT' | 'POST' | 'PATCH' | 'DELETE'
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
  return { status: response.statusCode, body: response.json() as unknown }
}
const choose = (
  choice: NextFormChoice = { states: ['accepted'], brought },
  [form, next] = ['aid', 'spent'],
) => ask(`/api/manage/forms/${form}/next/${next}`, { account: ines, method: 'PUT', payload: choice })
const trySending = (
  slug: string,
  answers: object,
  { account = marcos, after }: { account?: typeof marcos | undefined; after?: string } = {},
) =>
  ask(`/api/forms/${slug}/submissions`, {
    ...(account && { account }),
    method: 'POST',
    payload: { version: 1, key: randomUUID(), answers, isAnonymous: false, ...(after && { after }) },
  })
const send = async (...as: Parameters<typeof trySending>) => {
  const { status, body } = await trySending(...as)
  expect(status).toBe(201)
  return body as Receipt
}
const sendAid = () => send('aid', { name: 'Marcos Vidal', faculty: { option: 'arts' } })
const read = async (number: string) =>
  (await ask(`/api/submissions/${number}`, { account: marcos })).body as AnsweredForm
const manage = async (slug: string, number: string, account = ines) =>
  (await ask(`/api/manage/forms/${slug}/submissions/${number}`, { account })).body as ManagedSubmission
const accept = async (number: string) => {
  await database.query(
    `update submissions set team_answers = '{"granted": 300, "points": 7}' where number = $1`,
    [number],
  )
  const { status } = await ask(`/api/manage/forms/aid/submissions/${number}/state`, {
    account: ines,
    method: 'PUT',
    payload: { from: 'received', state: 'accepted' },
  })
  expect(status).toBe(200)
}

const set = (values: string, slug = 'spent') =>
  database.query(`update forms set ${values} where slug = $1`, [slug])
const readDraft = async () =>
  (await ask('/api/manage/forms/aid/next/spent', { account: ines })).body as NextFormDraft
/** What Marcos sends to both, one after the other. */
const sendBoth = async () => {
  await choose({ brought: {} })
  const first = await sendAid()
  const second = await send('spent', { who: 'Marcos' }, { after: first.next![0]!.after! })
  return [first.number, second.number] as const
}

describe('which form goes next', () => {
  const question: Question[] = [{ id: 'question', type: 'text', label: '¿Algo más?' }]

  test('it is chosen by who changes the form, with what each question begins with', async () => {
    const { body } = await ask('/api/manage/forms/aid/next/spent', { account: ines })
    const draft = body as NextFormDraft
    expect(draft.next.title).toBe('Justificación')
    expect(draft.states.map(({ id }) => id)).toContain('accepted')
    expect(draft).not.toHaveProperty('choice')

    expect((await choose()).body).toEqual({
      next: [
        {
          slug: 'spent',
          title: 'Justificación',
          state: 'open',
          states: [expect.objectContaining({ id: 'accepted' })],
          // What only the unit reads does not go anywhere.
          brought: 4,
        },
      ],
    })
    const { choice } = (await ask('/api/manage/forms/aid/next/spent', { account: ines }))
      .body as NextFormDraft
    expect(choice).toEqual({
      states: ['accepted'],
      brought: { who: 'name', centre: 'faculty', amount: 'granted', aid: 'submissionNumber' },
    })
    const removed = await ask('/api/manage/forms/aid/next/spent', { account: ines, method: 'DELETE' })
    expect(removed.body).toEqual({ next: [] })
  })

  test('it says whether both can be linked, and how the next one is', async () => {
    expect(await readDraft()).toMatchObject({ state: 'open' })
    expect(await readDraft()).not.toHaveProperty('unlinked')
    await set('time_limit = 20, closed_at = now()')
    expect(await readDraft()).toMatchObject({ state: 'closed', unlinked: 'time-limit' })
    await set('needs_account = false')
    expect((await readDraft()).unlinked).toBe('account')
    await set('needs_account = true, is_anonymous = true')
    expect((await readDraft()).unlinked).toBe('anonymous')
    await set('needs_account = false, time_limit = null')
    await set('needs_account = false', 'aid')
    expect(await readDraft()).not.toHaveProperty('unlinked')
  })

  test('not itself, nor one that who chooses cannot see, nor more than five', async () => {
    expect((await choose({ brought: {} }, ['aid', 'aid'])).status).toBe(404)
    expect((await choose({ brought: {} }, ['aid', 'nothing'])).status).toBe(404)
    await publishForm(
      database,
      'hers',
      formWith('De otra persona', question),
      await keepPerson(database, marcos),
    )
    expect((await choose({ brought: {} }, ['aid', 'hers'])).status).toBe(404)
    const owner = await keepPerson(database, ines)
    for (const index of [1, 2, 3, 4, 5]) {
      // oxlint-disable-next-line no-await-in-loop -- one after another, as somebody would do it
      await publishForm(database, `more-${index}`, formWith(`Otro ${index}`, question), owner)
      // oxlint-disable-next-line no-await-in-loop
      expect((await choose({ brought: {} }, ['aid', `more-${index}`])).status).toBe(200)
    }
    expect(await choose()).toEqual({ status: 409, body: { error: 'too_many' } })
    // The ones that are already there can still be changed.
    expect((await choose({ states: ['accepted'], brought: {} }, ['aid', 'more-1'])).status).toBe(200)
  })

  test('only who can change the form', async () => {
    const asMarcos = { account: marcos }
    expect((await ask('/api/manage/forms/aid/next', asMarcos)).status).toBe(403)
    await ask('/api/manage/forms/aid/members', {
      account: ines,
      method: 'POST',
      payload: { email: marcos.email, role: 'viewer' },
    })
    expect((await ask('/api/manage/forms/aid/next', asMarcos)).status).toBe(403)
    const { status } = await ask('/api/manage/forms/aid/next/spent', {
      ...asMarcos,
      method: 'PUT',
      payload: { brought },
    })
    expect(status).toBe(403)
  })

  test('who cannot see the one that goes after reads of it the same as who answers it', async () => {
    const quiz = formWith(
      'Examen',
      [{ id: 'sky', type: 'yes-no', label: '¿Es azul?', points: 1, answerKey: { right: ['yes'] } }],
      { quiz: true, description: 'Son diez minutos.' },
    )
    await publishForm(database, 'quiz', quiz, await keepPerson(database, ines))
    await choose({ brought: {} }, ['aid', 'quiz'])
    await keepPerson(database, marcos)
    await ask('/api/manage/forms/aid/members', {
      account: ines,
      method: 'POST',
      payload: { email: marcos.email, role: 'editor' },
    })
    const readAs = async (account: typeof marcos) =>
      (await ask('/api/manage/forms/aid/next/quiz', { account })).body as NextFormDraft
    const [asked] = (await readAs(marcos)).next.pages[0]!.blocks[0]!.questions
    expect(asked).toEqual({ id: 'sky', type: 'yes-no', label: '¿Es azul?', points: 1 })
    expect((await readAs(ines)).next).toEqual(quiz)
    // Nobody has read it yet.
    await set('published_version = null', 'quiz')
    const hidden = await readAs(marcos)
    expect(hidden).toMatchObject({ isHidden: true, state: 'draft', next: { title: 'Examen' } })
    expect(JSON.stringify(hidden.next)).not.toMatch(/azul|diez/)
    expect(await readAs(ines)).not.toHaveProperty('isHidden')
  })

  test('it goes away with either of the two forms', async () => {
    await choose()
    const { id } = (await ask('/api/manage/forms/spent', { account: ines, method: 'DELETE' })).body as {
      id: string
    }
    expect((await ask('/api/manage/forms/aid/next', { account: ines })).body).toEqual({ next: [] })
    expect((await ask('/api/manage/forms/aid/next/spent', { account: ines })).status).toBe(404)
    const { status } = await ask(`/api/manage/trash/${id}`, { account: ines, method: 'DELETE' })
    expect(status).toBe(200)
    expect((await database.query('select from next_forms')).rowCount).toBe(0)
  })
})

describe('what is offered', () => {
  test('when the request is accepted, with what it said and what it was given', async () => {
    await choose()
    const receipt = await sendAid()
    expect(receipt).not.toHaveProperty('next')
    expect(await read(receipt.number)).not.toHaveProperty('next')
    await accept(receipt.number)
    const { next } = await read(receipt.number)
    expect(next).toEqual([
      {
        slug: 'spent',
        language: 'es',
        title: 'Justificación',
        personId: expect.any(String),
        answers: { who: 'Marcos Vidal', centre: { option: 'a' }, amount: 300, aid: receipt.number },
        after: expect.any(String),
      },
    ])
  })

  test('as soon as it is sent, if nothing else is said', async () => {
    await choose({ brought: { who: 'name' } })
    const { next } = await sendAid()
    expect(next).toMatchObject([{ slug: 'spent', answers: { who: 'Marcos Vidal' } }])
  })

  test('not if it cannot be answered', async () => {
    await choose({ brought: {} })
    const { number } = await sendAid()
    const offered = async () => (await read(number)).next?.length ?? 0
    expect(await offered()).toBe(1)
    await database.query(`update forms set closed_at = now() where slug = 'spent'`)
    expect(await offered()).toBe(0)
    await database.query(`update forms set closed_at = null, is_limited = true where slug = 'spent'`)
    expect(await offered()).toBe(0)
    await database.query(`update forms set is_limited = false, is_once = true where slug = 'spent'`)
    expect(await offered()).toBe(1)
    await send('spent', {})
    expect(await offered()).toBe(0)
  })

  test('with a time limit it only takes the answers', async () => {
    await choose({ brought: { who: 'name' } })
    await database.query(`update forms set time_limit = 20 where slug = 'spent'`)
    const { next } = await sendAid()
    expect(next).toMatchObject([{ answers: { who: 'Marcos Vidal' } }])
    expect(next![0]).not.toHaveProperty('after')
  })

  test('not one that nobody answers', async () => {
    await choose({ brought: {} })
    await database.query(`update forms set is_delivered = true where slug = 'spent'`)
    expect(await sendAid()).not.toHaveProperty('next')
  })

  test('not after withdrawing it', async () => {
    await choose({ brought: {} })
    const { number } = await sendAid()
    await ask(`/api/submissions/${number}/withdrawal`, { account: marcos, method: 'PUT', payload: {} })
    expect(await read(number)).not.toHaveProperty('next')
  })
})

describe('what is sent after it', () => {
  test('each one says which the other is, to who sent them and to who manages them', async () => {
    const [first, second] = await sendBoth()
    expect((await read(second)).follows).toEqual({ number: first, title: 'Ayuda de viaje', language: 'es' })
    expect((await read(first)).followedBy).toEqual([
      { number: second, title: 'Justificación', language: 'es' },
    ])
    expect((await manage('spent', second)).follows).toEqual({
      number: first,
      title: 'Ayuda de viaje',
      language: 'es',
      slug: 'aid',
    })
    expect((await manage('aid', first)).followedBy).toMatchObject([{ number: second, slug: 'spent' }])
    // It is found with the number of the other one.
    const { body } = await ask(`/api/manage/forms/spent/submissions?search=${first}`, { account: ines })
    expect((body as SubmissionTable).submissions.map(({ number }) => number)).toEqual([second])
  })

  test('the sheet and the file with everything say after which one it goes', async () => {
    const [first, second] = await sendBoth()
    const headers = await headersOf(database, ines)
    const download = async (slug: string, type: string) =>
      (await app.inject({ url: `/api/manage/forms/${slug}/submissions.${type}`, headers })).body
    const [headings, row] = (await download('spent', 'csv')).split('\r\n')
    expect(row!.split(',')[headings!.split(',').indexOf('Viene de')]).toBe(first)
    expect(await download('aid', 'csv')).not.toContain('Viene de')
    const { submissions } = JSON.parse(await download('spent', 'json')) as { submissions: unknown[] }
    expect(submissions).toMatchObject([{ number: second, follows: first }])
  })

  test('who cannot see the other form only reads which one it was', async () => {
    const [first, second] = await sendBoth()
    await ask('/api/manage/forms/spent/members', {
      account: ines,
      method: 'POST',
      payload: { email: marcos.email, role: 'viewer' },
    })
    expect((await manage('spent', second, marcos)).follows).toEqual({
      number: first,
      title: 'Ayuda de viaje',
      language: 'es',
    })
  })

  test('it stays when the first one is removed', async () => {
    const [first, second] = await sendBoth()
    await database.query('delete from submissions where number = $1', [first])
    expect(await read(second)).not.toHaveProperty('follows')
  })

  test('nobody can say that it goes after what another person sent, nor after any other form', async () => {
    await choose({ brought: {} })
    const first = await sendAid()
    const { after } = first.next![0]!
    const hers = await send('spent', {}, { account: ines, after: after! })
    const another = await send('aid', { name: 'Marcos' }, { after: after! })
    const { rows } = await database.query('select number from submissions where after_id is not null')
    expect(rows).toEqual([])
    expect([hers.number, another.number]).not.toContain(first.number)
  })
})

describe('without an account', () => {
  test('both are linked if neither of them asks for it', async () => {
    await database.query('update forms set needs_account = false')
    await choose({ brought: {} })
    const first = (await trySending('aid', { name: 'Ana' }, { account: undefined })).body as Receipt
    const { after } = first.next![0]!
    const second = (await trySending('spent', {}, { account: undefined, after: after! })).body as Receipt
    expect((await manage('spent', second.number)).follows?.number).toBe(first.number)
    const { body } = await ask(`/api/replies/${first.code}`)
    expect(body).toMatchObject({ next: [{ slug: 'spent' }], followedBy: [{ number: second.number }] })
  })

  test('one without a name is not linked to one that has it', async () => {
    await set('needs_account = false', 'aid')
    // Neither with the number of the other one.
    await choose({ brought: { who: 'name', aid: 'submissionNumber' } })
    expect((await readDraft()).choice).toEqual({ brought: { who: 'name' } })
    const first = (await trySending('aid', { name: 'Ana' }, { account: undefined })).body as Receipt
    expect(first.next).toEqual([
      { slug: 'spent', language: 'es', title: 'Justificación', answers: { who: 'Ana' } },
    ])
    const key = (await database.query<{ key: string }>('select key from submissions')).rows[0]!.key
    const second = await send('spent', {}, { after: key })
    expect(await read(second.number)).not.toHaveProperty('follows')
  })

  test('what is anonymous is not linked to anything', async () => {
    await set('is_anonymous = true', 'aid')
    await set('needs_account = false', 'spent')
    await choose({ brought: { who: 'name', aid: 'submissionNumber' } })
    expect(await readDraft()).toMatchObject({ unlinked: 'anonymous', choice: { brought: {} } })
    expect((await ask('/api/manage/forms/aid/next', { account: ines })).body).toMatchObject({
      next: [{ brought: 0 }],
    })
    const first = (
      await ask('/api/forms/aid/submissions', {
        account: marcos,
        method: 'POST',
        payload: { version: 1, key: randomUUID(), answers: { name: 'Marcos' }, isAnonymous: true },
      })
    ).body as Receipt
    expect(first.next).toEqual([{ slug: 'spent', language: 'es', title: 'Justificación', answers: {} }])
    const key = (await database.query<{ key: string }>('select key from submissions')).rows[0]!.key
    await trySending('spent', {}, { account: undefined, after: key })
    expect((await database.query('select from submissions where after_id is not null')).rowCount).toBe(0)
  })
})

test('the title is read in the language in which it was answered', async () => {
  const translated: Form = {
    ...aid,
    translations: { en: { offered: true, texts: { title: { text: 'Travel aid', from: 'Ayuda de viaje' } } } },
  }
  await publishForm(database, 'translated', translated, await keepPerson(database, ines))
  await database.query(`update forms set needs_account = true where slug = 'translated'`)
  await choose({ brought: {} }, ['translated', 'spent'])
  const { body } = await ask('/api/forms/translated/submissions', {
    account: marcos,
    method: 'POST',
    payload: { version: 1, key: randomUUID(), answers: {}, isAnonymous: false, language: 'en' },
  })
  const second = await send('spent', {}, { after: (body as Receipt).next![0]!.after! })
  expect((await read(second.number)).follows).toMatchObject({ title: 'Travel aid', language: 'en' })
})

test('the list of a form says how each one is', async () => {
  await choose({ brought: { gone: 'name', who: 'gone', aid: 'submissionNumber' } })
  const { body } = await ask('/api/manage/forms/aid/next', { account: ines })
  expect((body as NextFormList).next).toEqual([
    { slug: 'spent', title: 'Justificación', state: 'open', brought: 1 },
  ])
})
