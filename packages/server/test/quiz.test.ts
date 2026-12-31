import type { FormSettings } from '@kforms/api'
import { type Form, questionsOf } from '@kforms/core'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, pretendEmail, startApp } from './start-app.ts'

// A questionnaire has its right answers in it. Who can still answer never receives them, wherever they look.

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
  await set({ timeLimit: null, needsAccount: true, allowsChanges: true })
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
