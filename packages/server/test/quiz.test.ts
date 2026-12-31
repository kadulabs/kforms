import type { FormSettings } from '@kaduforms/api'
import type { AnsweredForm, CheckedAnswer, Receipt, SentAttempt } from '@kaduforms/api'
import { type Form, questionsOf, type Told } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, pretendEmail, startApp } from './start-app.ts'

// A questionnaire has its right answers in it. Who can still answer never receives them, wherever they look. Who has answered
// knows of them only what its owner says.

const file = new URL('../../../examples/seguridad-laboratorio.json', import.meta.url)
const example = JSON.parse(readFileSync(file, 'utf8')) as Form
/** Without the one that asks for a file. */
const quiz: Form = {
  ...example,
  pages: example.pages.map((page) => ({
    ...page,
    blocks: page.blocks.map((block) => ({
      ...block,
      questions: block.questions.filter(({ type }) => type !== 'file'),
    })),
  })),
}
const answers = {
  labs: { option: 'a' },
  spill: { option: 'water' },
  wear: [{ option: 'coat' }],
  drink: true,
  sheet: 'La etiqueta',
  acid: 5,
  bins: { glass: 'dirty', gloves: 'dirty', solvent: 'liquid' },
  alarm: ['meet', 'stop', 'gas', 'leave'],
  burn: 'Llamar',
}

const textsIn = (value: unknown): string[] => {
  if (typeof value === 'string') return [value]
  return value && typeof value === 'object' ? Object.values(value).flatMap(textsIn) : []
}
/** What is only in the right answers, and long enough not to be in another place by chance. */
const secrets = questionsOf(quiz.pages)
  .flatMap((question) => textsIn('answerKey' in question && question.answerKey))
  .filter((text) => text.length > 7)

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let log = ''

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, {
    administrators: ['lorena@example.org'],
    contact: 'ayuda@example.org',
    email: pretendEmail,
    log: { write: (line) => void (log += line) },
  })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'lab', quiz, await keepPerson(database, ines))
  log = ''
})

type Account = typeof marcos
const ask = async (url: string, account?: Account, method = 'GET', payload?: object) => {
  const response = await app.inject({
    url,
    method: method as 'GET',
    ...(account && { headers: await headersOf(database, account) }),
    ...(payload && { payload }),
  })
  expect(response.statusCode, `${method} ${url}: ${response.body.slice(0, 200)}`).toBeLessThan(300)
  return response
}
const set = (payload: FormSettings) => ask('/api/manage/forms/lab', ines, 'PATCH', payload)
/** They are asked for one by one: if one of them had them, its address would be in what fails. */
const expectNothing = async (url: string, account?: Account, method = 'GET', payload?: object) => {
  const { body } = await ask(url, account, method, payload)
  expect(body).not.toContain('answerKey')
  expect(secrets.filter((secret) => body.includes(secret))).toEqual([])
  return body
}

test('there is something to keep', async () => {
  expect(secrets.length).toBeGreaterThan(10)
  const { body } = await ask('/api/manage/forms/lab/draft', ines)
  expect(secrets.filter((secret) => !body.includes(secret))).toEqual([])
})

test('to answer it, only its points', async () => {
  const body = await expectNothing('/api/forms/lab')
  const [, spill] = questionsOf((JSON.parse(body) as { form: Form }).form.pages)
  expect(spill).toMatchObject({ id: 'spill', points: 1 })
  await expectNothing('/api/forms')
  await set({ isListed: true })
  await expectNothing('/api/forms')
})

test('neither with a time, nor when it is changed, nor when it is already sent', async () => {
  await set({ timeLimit: 10 })
  const { id } = JSON.parse(await expectNothing('/api/forms/lab/attempts', undefined, 'POST', {})) as {
    id: string
  }
  await expectNothing(`/api/attempts/${id}`)
  await set({ timeLimit: null, needsAccount: true, allowsChanges: true, told: 'nothing' })
  const payload = { version: 1, key: randomUUID(), answers, isAnonymous: false }
  const sent = await expectNothing('/api/forms/lab/submissions', marcos, 'POST', payload)
  const { number } = JSON.parse(sent) as { number: string }
  await expectNothing('/api/submissions', marcos)
  await expectNothing(`/api/submissions/${number}`, marcos)
  await expectNothing(`/api/submissions/${number}/change`, marcos)
})

test('neither in the results that anybody can read, nor for who runs the installation', async () => {
  for (let count = 0; count < 5; count += 1)
    // oxlint-disable-next-line no-await-in-loop -- One after the other.
    await ask('/api/forms/lab/submissions', undefined, 'POST', {
      version: 1,
      key: randomUUID(),
      answers,
      isAnonymous: false,
    })
  const questions = ['spill', 'wear', 'drink', 'bins', 'alarm']
  await ask('/api/manage/forms/lab/public-results', ines, 'PUT', { questions })
  await expectNothing('/api/forms/lab/results')
  await ask('/api/forms/lab/reports', undefined, 'POST', { key: randomUUID(), reasons: ['passwords'] })
  await expectNothing('/api/reports/lab', lorena)
})

test('what is written in the log says nothing of them', async () => {
  await ask('/api/manage/forms/lab/draft', ines)
  expect(secrets.filter((secret) => log.includes(secret))).toEqual([])
})

test('who receives its template has them', async () => {
  const { code } = (await ask('/api/manage/forms/lab/template', ines, 'PUT')).json() as {
    code: string
  }
  const { body } = await ask(`/api/templates/${code}`, marcos)
  expect(secrets.filter((secret) => !body.includes(secret))).toEqual([])
})

const send = async (account: Account, sent: object = answers) => {
  const payload = { version: 1, key: randomUUID(), answers: sent, isAnonymous: false }
  return (await ask('/api/forms/lab/submissions', account, 'POST', payload)).json() as Receipt
}
const read = async (number: string) =>
  (await ask(`/api/submissions/${number}`, marcos)).json() as AnsweredForm
const keysOf = (form: Form | undefined) =>
  Object.fromEntries(
    questionsOf(form?.pages ?? []).flatMap((question) =>
      'answerKey' in question && question.answerKey ? [[question.id, question.answerKey]] : [],
    ),
  )

test('before answering, how many points there are and what is going to be told', async () => {
  const scoreOf = async (told: Told) => {
    await set({ told })
    return ((await ask('/api/forms/lab')).json() as { score: object }).score
  }
  expect(await scoreOf('nothing')).toEqual({ total: 9, told: 'nothing' })
  expect(await scoreOf('everything')).toEqual({ total: 9, told: 'everything' })
  await set({ timeLimit: 10 })
  expect(await scoreOf('score')).toEqual({ total: 9, told: 'score' })
  const running = await ask('/api/forms/lab/attempts', undefined, 'POST', {})
  expect(running.json()).toMatchObject({ score: { total: 9, told: 'score' } })
})

test('nothing of it, or only the points', async () => {
  await set({ needsAccount: true, told: 'nothing' })
  const { number, result } = await send(marcos)
  expect(result).toBeUndefined()
  expect(await read(number)).not.toHaveProperty('score')
  // It is not kept anywhere: what is decided later is also for what was sent before.
  await set({ told: 'score' })
  // «wear», one of the two; «alarm», none in its place; «bins», two of the three. «burn» has to be read.
  const score = { points: 2, of: 8, pending: { questions: 1, points: 1 } }
  expect((await read(number)).score).toEqual(score)
  const other = await send(marcos)
  expect(other.result).toEqual({ score })
  expect(keysOf((await read(other.number)).form)).toEqual({})
})

test('which ones are right, and what is said to who has chosen them', async () => {
  await set({ needsAccount: true })
  const { number, result } = await send(marcos)
  const { form, score } = await read(number)
  expect(result?.score).toEqual(score)
  expect(score?.questions?.map(({ id, verdict, points }) => [id, verdict, points])).toEqual([
    ['spill', 'wrong', 0],
    ['wear', 'partly', 1],
    ['drink', 'wrong', 0],
    ['sheet', 'wrong', 0],
    ['acid', 'wrong', 0],
    ['bins', 'partly', 1],
    ['alarm', 'wrong', 0],
    ['burn', 'pending', undefined],
  ])
  for (const told of [form, result?.form]) {
    expect(keysOf(told)).toEqual({ spill: { messages: { water: expect.any(String) } } })
  }
})

test('or everything, but not what is for who corrects', async () => {
  await set({ needsAccount: true, told: 'everything' })
  const { number } = await send(marcos)
  const { form } = await read(number)
  expect(keysOf(form)).toMatchObject({ spill: { right: ['tell'] }, acid: { right: 4.2 } })
  expect(Object.keys(keysOf(form))).not.toContain('burn')
  const guides = questionsOf(quiz.pages).flatMap((question) =>
    'answerKey' in question && question.answerKey && 'guide' in question.answerKey
      ? [question.answerKey.guide!]
      : [],
  )
  expect(guides).not.toEqual([])
  expect(guides.filter((guide) => JSON.stringify(form).includes(guide))).toEqual([])
  // Who has not answered still knows nothing.
  await expectNothing('/api/forms/lab', marcos)
})

test('who has seen which ones are right cannot change what it has sent', async () => {
  await set({ needsAccount: true, allowsChanges: true })
  const { number, canChange } = await send(marcos)
  expect(canChange).toBe(false)
  expect(await read(number)).toMatchObject({ changes: 'never' })
  const headers = await headersOf(database, marcos)
  const payload = { version: 1, answers }
  const url = `/api/submissions/${number}`
  expect((await app.inject({ url: `${url}/change`, headers })).statusCode).toBe(409)
  expect((await app.inject({ url, method: 'PUT', headers, payload })).statusCode).toBe(409)
  await set({ told: 'nothing' })
  expect(await read(number)).toMatchObject({ changes: 'open' })
  expect((await send(marcos)).canChange).toBe(true)
  await ask(url, marcos, 'PUT', payload)
})

const check = (sent: object) => {
  const payload = { version: 1, ...sent }
  return app.inject({ url: '/api/forms/lab/checks', method: 'POST', payload })
}
describe('to practise', () => {
  const spill = { question: 'spill', answer: { option: 'water' } }

  test('each answer can be checked, and nothing is kept', async () => {
    await set({ told: 'everything', isPractice: true })
    expect((await ask('/api/forms/lab')).json()).toMatchObject({
      score: { practice: { byPerson: ['burn'] } },
    })
    const { mark, form } = (await check(spill)).json() as CheckedAnswer
    expect(mark).toEqual({ id: 'spill', verdict: 'wrong', points: 0, of: 1 })
    expect(keysOf(form)).toMatchObject({
      spill: { right: ['tell'], messages: { water: expect.any(String) } },
    })
    expect(questionsOf(form.pages)).toHaveLength(1)
    expect((await check({ question: 'spill', answer: { option: 'tell' } })).json()).toMatchObject({
      mark: { verdict: 'right', points: 1 },
    })
    // Until it is checked, the browser still knows nothing.
    await expectNothing('/api/forms/lab')
    const { rowCount } = await database.query('select from submissions')
    expect(rowCount).toBe(0)
  })

  test.each([
    ['a blank one', { question: 'spill', answer: null }],
    ['one that a person corrects', { question: 'burn', answer: 'Llamar' }],
    ['one of another form', { question: 'fire', answer: true }],
  ])('%s cannot', async (_name, sent) => {
    await set({ told: 'everything', isPractice: true })
    const response = await check(sent)
    expect([response.statusCode, response.json()]).toEqual([422, { error: 'invalid_answers' }])
  })

  test.each([
    ['it is not to practise', { told: 'everything' }, 409, 'conditions_changed'],
    ['not everything is told', { isPractice: true, told: 'marks' }, 409, 'conditions_changed'],
    ['it has a time', { isPractice: true, told: 'everything', timeLimit: 10 }, 409, 'conditions_changed'],
    ['it is closed', { isPractice: true, told: 'everything', state: 'closed' }, 410, 'closed'],
    ['it asks who it is', { isPractice: true, told: 'everything', needsAccount: true }, 401, 'not_signed_in'],
  ] satisfies [string, FormSettings, number, string][])(
    'not if %s',
    async (_name, settings, status, error) => {
      await set(settings)
      const response = await check(spill)
      expect([response.statusCode, response.json()]).toEqual([status, { error }])
    },
  )
})

test('with a time, what there was when it was over', async () => {
  await set({ timeLimit: 10 })
  const { id } = (await ask('/api/forms/lab/attempts', undefined, 'POST', {})).json() as { id: string }
  await ask(`/api/attempts/${id}`, undefined, 'PUT', { answers: { drink: false, burn: 'Llamar' } })
  await database.query(`update attempts set started_at = now() - interval '1 hour'`)
  const finished = (await ask(`/api/attempts/${id}/finish`, undefined, 'POST', { answers: {} })).json()
  const { receipt } = finished as SentAttempt
  expect(receipt.result?.score).toMatchObject({ points: 0.5, of: 8, pending: { questions: 1 } })
  expect(receipt.result?.score.questions?.[0]).toMatchObject({ id: 'spill', verdict: 'blank', points: 0 })
  expect((await ask(`/api/attempts/${id}`)).json()).toEqual(finished)
})

test('a form that is not a questionnaire has nothing of this', async () => {
  const { quiz: _quiz, ...form } = quiz
  await publishForm(database, 'survey', form, await keepPerson(database, ines))
  expect((await ask('/api/forms/survey')).json()).not.toHaveProperty('score')
  const payload = { version: 1, key: randomUUID(), answers }
  const receipt = (await ask('/api/forms/survey/submissions', undefined, 'POST', payload)).json()
  expect(receipt).not.toHaveProperty('result')
  expect((await ask('/api/manage/forms/survey', ines)).json()).toMatchObject({ isQuiz: false })
  expect((await ask('/api/manage/forms/lab', ines)).json()).toMatchObject({ isQuiz: true, told: 'marks' })
})
