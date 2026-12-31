import type { PublicResults, PublicResultsState, ResultsToPublish } from '@kforms/api'
import { type Form, newForm, type Question } from '@kforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { removeSubmission } from '../src/removals.ts'
import { share } from '../src/sharing.ts'
import { submit } from '../src/submissions.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const options = [
  { id: 'daily', label: 'Todos los días' },
  { id: 'never', label: 'Nunca' },
  { id: 'other', label: 'Otra', asksWhich: true },
]
const often: Question = { id: 'often', type: 'choice', label: '¿Cuánto vienes?', options, required: true }
const more: Question = { id: 'more', type: 'yes-no', label: '¿Más fruta?' }
const why: Question = { id: 'why', type: 'text', label: '¿Quién cocina mal?' }
const formWith = (...questions: Question[]): Form => {
  const form = newForm('El comedor')
  form.contact = 'comedor@example.org'
  form.pages[0]!.blocks[0]!.questions = questions
  return form
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let owner: string
let formId: string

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
  await database.query('truncate users, forms, form_versions, submissions cascade')
  owner = await keepPerson(database, ines)
  await publishForm(database, 'canteen', formWith(often, more, why), owner)
  const { rows } = await database.query<{ id: string }>('select id from forms')
  formId = rows[0]!.id
})

/** It returns the number of the last one. */
async function answer(option: string, times = 1, version = 1): Promise<string> {
  let number = ''
  for (let time = 0; time < times; time++) {
    const answers = {
      often: { option, ...(option === 'other' && { text: 'Los lunes' }) },
      ...(version === 1 && { more: true, why: 'La jefa' }),
    }
    const result = await submit(database, 'canteen', { version, key: randomUUID(), answers })
    if ('refused' in result) throw new Error(result.refused)
    ;({ number } = result.receipt)
  }
  return number
}

const ask = async (
  method: 'GET' | 'PUT' | 'PATCH',
  { path = '', body, account = ines }: { path?: string; body?: object; account?: typeof ines } = {},
) => {
  const response = await app.inject({
    method,
    url: `/api/manage/forms/canteen/public-results${path}`,
    headers: await headersOf(database, account),
    ...(body && { payload: body }),
  })
  return { status: response.statusCode, body: response.json() }
}
const toChoose = async (): Promise<ResultsToPublish> => (await ask('GET', { path: '/new' })).body
const publish = (questions = ['often'], message?: string) =>
  ask('PUT', { body: { questions, ...(message !== undefined && { message }) } })
const state = async (): Promise<PublicResultsState> => (await ask('GET')).body.state
/** As anybody sees them. */
const read = async (slug = 'canteen') => {
  const response = await app.inject(`/api/forms/${slug}/results`)
  return { status: response.statusCode, body: response.json(), text: response.body }
}

describe('to publish the results', () => {
  test('there have to be five submissions', async () => {
    await answer('daily', 4)
    expect(await ask('GET', { path: '/new' })).toEqual({ status: 409, body: { error: 'few_submissions' } })
    expect(await publish()).toEqual({ status: 409, body: { error: 'few_submissions' } })
    expect((await read()).status).toBe(404)
    await answer('daily')
    expect((await publish()).status).toBe(200)
  })

  test('there is to choose from what can be told of each question', async () => {
    await answer('daily', 4)
    await answer('never', 3)
    await answer('other')
    const { form, questions, chosen, isPublished, total } = await toChoose()
    // Its owner has to see also the ones that cannot be published.
    expect(form.pages[0]!.blocks[0]!.questions).toHaveLength(3)
    expect(questions).toEqual([
      {
        id: 'often',
        answered: 8,
        summary: {
          kind: 'options',
          isSeveral: false,
          options: [
            { id: 'daily', label: 'Todos los días', count: 4 },
            { id: 'never', label: 'Nunca', count: 'kept' },
            { id: 'other', label: 'Otra', count: 'few' },
          ],
        },
      },
      expect.objectContaining({ id: 'more' }),
    ])
    expect({ chosen, isPublished, total }).toEqual({ isPublished: false, total: 8 })
  })

  test('anybody can read the ones that are chosen, and nothing of the others', async () => {
    await answer('daily', 5)
    await answer('never', 3)
    await answer('other', 4)
    const { status, body } = await publish(['often', 'why', 'invented'], '  Gracias a todos.\n')
    expect(status).toBe(200)
    expect(body.state).toEqual({
      isRetired: false,
      takenAt: expect.any(String),
      total: 12,
      arrived: 0,
      canUpdate: false,
      questions: ['often'],
      message: 'Gracias a todos.',
    })
    const { body: seen, text } = await read()
    const { form, questions, ...rest } = seen as PublicResults
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
    expect(rest).toEqual({
      slug: 'canteen',
      total: 12,
      firstDay: today,
      lastDay: today,
      takenAt: body.state.takenAt,
      message: 'Gracias a todos.',
    })
    expect(form.pages[0]!.blocks[0]!.questions.map(({ id }) => id)).toEqual(['often'])
    expect(questions.map(({ id }) => id)).toEqual(['often'])
    for (const secret of ['fruta', 'cocina', 'La jefa', 'Los lunes']) expect(text).not.toContain(secret)
  })

  test('at least one of the chosen ones has to be able to be told', async () => {
    await answer('daily', 6)
    expect(await publish(['why'])).toEqual({ status: 422, body: { error: 'nothing_to_tell' } })
    expect((await publish([])).status).toBe(400)
    expect((await read()).status).toBe(404)
  })

  test('only who can change it does it, and who can see the submissions knows it', async () => {
    await answer('daily', 6)
    await keepPerson(database, marcos)
    const asMarcos = { account: marcos }
    expect((await ask('GET', asMarcos)).status).toBe(403)
    await share(database, formId, marcos.email, { role: 'viewer', by: owner, isTold: false })
    expect(await ask('GET', asMarcos)).toEqual({ status: 200, body: {} })
    await publish()
    expect((await ask('GET', asMarcos)).body.state).toMatchObject({ total: 6 })
    expect((await ask('GET', { path: '/new', ...asMarcos })).status).toBe(403)
    expect((await ask('PUT', { body: { questions: ['more'] }, ...asMarcos })).status).toBe(403)
    expect((await ask('PATCH', { body: { isRetired: true }, ...asMarcos })).status).toBe(403)
  })
})

const totalSeen = async () => (await read()).body.total

describe('when something changes', () => {
  test('they are as they were until they are published again, and not for fewer than three', async () => {
    await answer('daily', 6)
    await publish()
    await answer('never', 2)
    expect(await totalSeen()).toBe(6)
    expect(await state()).toMatchObject({ total: 6, arrived: 2, canUpdate: false })
    // What is seen can be changed, with what there was.
    expect(await toChoose()).toMatchObject({ total: 6, arrived: 2 })
    await publish(['more'])
    expect((await read()).body).toMatchObject({ total: 6, questions: [{ id: 'more' }] })

    await answer('never')
    expect(await state()).toMatchObject({ arrived: 3, canUpdate: true })
    expect(await toChoose()).toMatchObject({ total: 9, arrived: 0, chosen: ['more'], isPublished: true })
    expect(await totalSeen()).toBe(6)
    await publish(['more'])
    expect(await totalSeen()).toBe(9)
    expect(await state()).toMatchObject({ total: 9, arrived: 0, canUpdate: false })
  })

  test('the ones that are removed, and the ones that are changed, also count', async () => {
    const number = await answer('daily', 8)
    await publish()
    await answer('daily')
    await removeSubmission(database, formId, { number, personId: owner })
    expect(await state()).toMatchObject({ arrived: 1, canUpdate: false })
    await database.query(
      `update submissions set changed_at = now() where id = (select id from submissions order by submitted_at limit 1)`,
    )
    expect(await state()).toMatchObject({ arrived: 1, canUpdate: true })
  })

  test('with fewer than five left there is nothing to update', async () => {
    await answer('daily', 7)
    await publish()
    await database.query('delete from submissions where id in (select id from submissions limit 3)')
    expect(await state()).toMatchObject({ total: 7, canUpdate: false })
  })

  test('the questions are the ones that there were, and who to ask is the one that there is now', async () => {
    await answer('daily', 6)
    await publish(['often', 'more'])
    const next = formWith(often)
    next.title = 'El comedor nuevo'
    next.contact = 'otra@example.org'
    await publishForm(database, 'canteen', next, owner)
    expect((await read()).body).toMatchObject({
      form: { title: 'El comedor nuevo', contact: 'otra@example.org' },
      questions: [{ id: 'often' }, { id: 'more' }],
    })
    await answer('never', 3, 2)
    await publish(['often', 'more'])
    expect((await read()).body.questions).toMatchObject([{ id: 'often', answered: 9 }])
    expect(await state()).toMatchObject({ questions: ['often'] })
  })
})

describe('to retire them', () => {
  test('nobody reads them, and they can be published again as they were', async () => {
    expect((await ask('PATCH', { body: { isRetired: true } })).status).toBe(404)
    await answer('daily', 6)
    await publish(['often'], 'Hola')
    expect((await ask('PATCH', { body: { isRetired: true } })).body.state).toMatchObject({ isRetired: true })
    expect((await read()).body).toEqual({
      isRetired: true,
      language: 'es',
      title: 'El comedor',
      contact: 'comedor@example.org',
    })
    // Somebody can have kept them: one more is not enough to see others.
    await answer('never')
    expect(await toChoose()).toMatchObject({
      total: 6,
      chosen: ['often'],
      message: 'Hola',
      isPublished: false,
    })
    expect((await ask('PATCH', { body: { isRetired: false } })).body.state).toMatchObject({
      isRetired: false,
    })
    expect((await read()).body).toMatchObject({ total: 6, message: 'Hola' })
    await ask('PATCH', { body: { isRetired: true } })
    await publish(['more'])
    expect((await read()).body).toMatchObject({ total: 6, questions: [{ id: 'more' }] })
    expect((await read()).body).not.toHaveProperty('message')
  })

  test('a form in the trash has no results, and they come back with it', async () => {
    await answer('daily', 6)
    await publish()
    await database.query('update forms set trashed_at = now()')
    expect((await read()).status).toBe(404)
    await database.query('update forms set trashed_at = null')
    expect((await read()).status).toBe(200)
  })
})

const robots = async (url: string) => (await app.inject(url)).headers['x-robots-tag']
test('no search engine keeps the page of some results', async () => {
  for (const url of ['/canteen/results', '/embed/canteen/results', '/canteen/results?x'])
    expect(await robots(url), url).toBe('noindex')
  for (const url of ['/canteen', '/results', '/']) expect(await robots(url), url).toBeUndefined()
})
