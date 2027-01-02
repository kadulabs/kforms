import type { Submission } from '@kaduforms/api'
import { asOffered, offeredScore, type Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { readForms } from '../src/form-files.ts'
import { publishForm } from '../src/publishing.ts'
import type { AppOptions } from '../src/http/app.ts'
import { createLimit } from '../src/limits.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const examples = readForms(fileURLToPath(new URL('../../../examples', import.meta.url)))
const { form: survey } = examples.get('encuesta-comedor')!
const answers = { 'how-often': { option: 'never' }, idea: 'Más  fruta \r\n' }

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let log = ''
let app: ReturnType<typeof startApp>

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = start()
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate forms, form_versions cascade')
  log = ''
})

const start = (options: Partial<AppOptions> = {}) =>
  startApp(database, { log: { write: (line) => void (log += line) }, ...options })
const send = (change: Partial<Submission> = {}, { slug = 'survey', from = '192.0.2.7', to = app } = {}) =>
  to.inject({
    method: 'POST',
    url: `/api/forms/${slug}/submissions`,
    headers: { 'x-forwarded-for': from },
    payload: { version: 1, key: randomUUID(), answers, ...change },
  })
const kept = async () =>
  (await database.query('select number, version, answers from submissions order by submitted_at')).rows

describe('the forms', () => {
  test('the list has what is needed to choose one, in the order of the alphabet', async () => {
    for (const [slug, { form }] of examples) await publishForm(database, slug, form)
    const { forms } = (await app.inject('/api/forms')).json()
    expect(forms.map(({ title }: { title: string }) => title)).toEqual([
      'Aula para un curso',
      'Ayudas para una estancia en otra universidad',
      'Encuesta sobre el comedor',
      'Encuesta sobre el edificio nuevo',
      'Encuesta sobre las prácticas de laboratorio',
      'Inscripción en la carrera popular',
      'Jornadas de ciencia en la calle',
      'Préstamo de material audiovisual',
      'Prueba de nivel de Matemáticas',
      'Seguridad en el laboratorio',
      'Visita al observatorio',
    ])
    expect(Object.keys(forms[0])).toEqual(['slug', 'language', 'title', 'summary'])
  })

  test.each([...examples])('%s arrives as it is written, with nothing lost', async (slug, { form }) => {
    await publishForm(database, slug, form)
    const response = await app.inject(`/api/forms/${slug}`)
    expect(response.statusCode).toBe(200)
    // Except what is only for who translates.
    expect(response.json()).toEqual({
      slug,
      version: 1,
      form: asOffered(form),
      score: offeredScore(form, 'marks'),
    })
  })

  test('without forms the list is empty, and one that does not exist is a 404', async () => {
    expect((await app.inject('/api/forms')).json()).toEqual({ forms: [], sections: [] })
    const response = await app.inject('/api/forms/survey')
    expect([response.statusCode, response.json()]).toEqual([404, { error: 'not_found' }])
  })

  test('to publish the same one changes nothing, and another one is the next version', async () => {
    expect(await publishForm(database, 'survey', survey)).toBe(1)
    expect(await publishForm(database, 'survey', structuredClone(survey))).toBe(1)
    expect(await publishForm(database, 'survey', { ...survey, title: 'Otro título' })).toBe(2)
    expect((await app.inject('/api/forms')).json().forms).toMatchObject([
      { slug: 'survey', title: 'Otro título' },
    ])
  })
})

describe('to send a form', () => {
  beforeEach(async () => {
    await publishForm(database, 'survey', survey)
  })

  test('it gives a number, and keeps the answers as they are checked', async () => {
    const response = await send()
    expect(response.statusCode).toBe(201)
    const { number, submittedAt } = response.json()
    expect(number).toMatch(/^[2-9B-DF-HJ-NP-TV-Z]{4}-[2-9B-DF-HJ-NP-TV-Z]{4}$/)
    expect(Math.abs(Date.now() - Date.parse(submittedAt))).toBeLessThan(5000)
    expect(await kept()).toEqual([
      { number, version: 1, answers: { 'how-often': { option: 'never' }, idea: 'Más  fruta' } },
    ])
  })

  test('the same one twice, also at the same time, is only one', async () => {
    const key = randomUUID()
    const responses = await Promise.all([send({ key }), send({ key }), send({ key })])
    expect(responses.map(({ statusCode }) => statusCode).toSorted()).toEqual([200, 200, 201])
    expect(new Set(responses.map(({ body }) => body)).size).toBe(1)
    expect(await kept()).toHaveLength(1)
  })

  test('the same key with something else is refused, and the first one stays', async () => {
    const key = randomUUID()
    await send({ key })
    const response = await send({ key, answers: { 'how-often': { option: 'one-two' } } })
    expect([response.statusCode, response.json()]).toEqual([409, { error: 'key_already_used' }])
    expect(await kept()).toMatchObject([{ answers: { 'how-often': { option: 'never' } } }])
  })

  test('two people that answer the same are two', async () => {
    const numbers = [(await send()).json().number, (await send()).json().number]
    expect(new Set(numbers).size).toBe(2)
    expect(await kept()).toHaveLength(2)
  })

  test.each([
    ['something needed is missing', {}],
    ['an answer is not of the question', { 'how-often': 'never' }],
    ['a question does not exist', { ...answers, other: 'x' }],
  ])('if %s, nothing is kept', async (_, wrong) => {
    const response = await send({ answers: wrong })
    expect([response.statusCode, response.json()]).toEqual([422, { error: 'invalid_answers' }])
    expect(await kept()).toEqual([])
  })

  test.each([
    ['without a key', { key: undefined }],
    ['with a key that is not one', { key: '1' }],
    ['without answers', { answers: undefined }],
    ['with an impossible version', { version: 1e10 }],
  ])('a request %s is not understood', async (_, wrong) => {
    expect((await send(wrong as Partial<Submission>)).statusCode).toBe(400)
  })

  test('it is kept with the version that was open', async () => {
    const [page] = survey.pages
    const next: Form = {
      ...survey,
      pages: [
        { ...page!, blocks: [{ id: 'new', questions: [{ id: 'name', type: 'text', label: 'Nombre' }] }] },
      ],
    }
    await publishForm(database, 'survey', next)
    expect((await send()).statusCode).toBe(201)
    expect((await send({ version: 2 })).statusCode).toBe(422)
    expect((await send({ version: 2, answers: { name: 'Inés' } })).statusCode).toBe(201)
    expect((await send({ version: 3 })).statusCode).toBe(404)
    expect((await kept()).map(({ version }) => version)).toEqual([1, 2])
  })

  test('to a form that does not exist, it is a 404', async () => {
    expect((await send({}, { slug: 'other' })).statusCode).toBe(404)
  })
})

describe('against abuses', () => {
  let limited: typeof app
  beforeEach(async () => {
    await publishForm(database, 'survey', survey)
    limited = start({ limits: { network: createLimit(2, 60), form: createLimit(3, 60) } })
    return () => limited.close()
  })
  const statusFrom = async (from: string) => (await send({}, { from, to: limited })).statusCode

  test('each network has a limit, and it says how long to wait', async () => {
    expect([await statusFrom('192.0.2.7'), await statusFrom('192.0.2.7')]).toEqual([201, 201])
    const refused = await send({}, { from: '192.0.2.7', to: limited })
    expect([refused.statusCode, refused.json()]).toEqual([429, { error: 'too_many_requests' }])
    expect(Number(refused.headers['retry-after'])).toBeGreaterThan(0)
    expect(await statusFrom('192.0.2.8')).toBe(201)
  })

  test('each form has another one, wherever it comes from', async () => {
    const statuses = []
    for (const last of [1, 2, 3, 4]) statuses.push(await statusFrom(`192.0.2.${last}`))
    expect(statuses).toEqual([201, 201, 201, 429])
  })

  test('what is refused does not leave the others without being able to send', async () => {
    for (const last of [1, 2, 3, 4]) {
      const refused = await send({ answers: {} }, { from: `192.0.2.${last}`, to: limited })
      expect(refused.statusCode).toBe(422)
    }
    const key = randomUUID()
    const again = async () => (await send({ key }, { from: '192.0.2.5', to: limited })).statusCode
    expect([await again(), await again()]).toEqual([201, 200])
    expect([await statusFrom('192.0.2.6'), await statusFrom('192.0.2.7')]).toEqual([201, 201])
  })

  test('who has signed in is counted alone, and not with the rest of its network', async () => {
    const statuses = []
    for (const account of [undefined, undefined, undefined, ines, marcos]) {
      const response = await limited.inject({
        method: 'POST',
        url: '/api/forms/survey/submissions',
        headers: { ...(account && (await headersOf(database, account))), 'x-forwarded-for': '192.0.2.7' },
        payload: { version: 1, key: randomUUID(), answers: account ? {} : answers },
      })
      statuses.push(response.statusCode)
    }
    expect(statuses).toEqual([201, 201, 429, 422, 422])
  })

  test('nobody chooses the address that is counted, with a header of their own', async () => {
    const statuses = []
    for (const invented of [1, 2, 3]) statuses.push(await statusFrom(`198.51.100.${invented}, 192.0.2.7`))
    expect(statuses).toEqual([201, 201, 429])
  })
})

test('what somebody has answered is not in the log, not even if it could not be kept', async () => {
  await publishForm(database, 'survey', survey)
  await send({ answers: { ...answers, idea: 'mi idea' } })
  await send({ answers: { ...answers, idea: 3, 'mi idea': 'mi idea' } })
  await database.query(
    "alter table submissions add constraint broken check (answers ->> 'idea' <> 'mi idea') not valid",
  )
  const response = await send({ answers: { ...answers, idea: 'mi idea' } })
  await database.query('alter table submissions drop constraint broken')
  expect([response.statusCode, response.json()]).toEqual([500, { error: 'internal' }])
  expect(log).toContain('broken')
  expect(log).not.toContain('mi idea')
  expect(log).not.toContain('192.0.2.7')
})
