import type { Results } from '@kaduforms/api'
import { type Form, newForm, type Question } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { submit } from '../src/submissions.ts'
import { createDatabase } from './database.ts'
import { answers as given, quiz } from './lab.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const options = [
  { id: 'daily', label: 'Todos los días' },
  { id: 'never', label: 'Nunca' },
  { id: 'other', label: 'Otra', asksWhich: true },
]
const often: Question = { id: 'often', type: 'choice', label: '¿Cuánto vienes?', options }
const why: Question = { id: 'why', type: 'text', label: '¿Por qué?' }
const people: Question = { id: 'people', type: 'number', label: '¿Cuántos sois?' }
const formWith = (...questions: Question[]): Form => {
  const form = newForm('El comedor')
  form.pages[0]!.blocks[0]!.questions = questions
  return form
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let log = ''

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { log: { write: (line) => void (log += line) } })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions, submissions cascade')
  await publishForm(database, 'canteen', formWith(often, why, people), await keepPerson(database, ines))
  log = ''
})

let minute = 0
/** One after another. It returns its number. */
async function answer(answers: Record<string, unknown>, version = 1): Promise<string> {
  const result = await submit(database, 'canteen', { version, key: randomUUID(), answers })
  if ('refused' in result) throw new Error(result.refused)
  const { number } = result.receipt
  minute += 1
  await database.query(
    `update submissions set submitted_at = '2026-12-31T09:00:00Z'::timestamptz + make_interval(mins => $2)
    where number = $1`,
    [number, minute],
  )
  return number
}
const get = async (path = '', account = ines) =>
  app.inject({
    url: `/api/manage/forms/canteen/results${path}`,
    headers: await headersOf(database, account),
  })
const written = async (path: string) => (await get(path)).json()
const results = async (): Promise<Results> => (await get()).json()

describe('what all the submissions say together', () => {
  test('each question, with how many have answered it and what they say', async () => {
    minute = 0
    const first = await answer({ often: { option: 'daily' }, why: 'Está cerca', people: 2 })
    const last = await answer({ often: { option: 'other', text: 'Los lunes' } })
    const { form, ...rest } = await results()
    expect(form?.title).toBe('El comedor')
    expect(rest).toEqual({
      total: 2,
      progress: {
        arrivals: {
          kind: 'days',
          min: '2026-12-31',
          max: '2026-12-31',
          unit: 'day',
          groups: [{ from: '2026-12-31', to: '2026-12-31', count: 2 }],
        },
      },
      first: '2026-12-31T09:01:00.000Z',
      last: '2026-12-31T09:02:00.000Z',
      questions: [
        {
          id: 'often',
          label: '¿Cuánto vienes?',
          answered: 2,
          summary: {
            kind: 'options',
            isSeveral: false,
            options: [
              { id: 'daily', label: 'Todos los días', count: 1 },
              { id: 'never', label: 'Nunca', count: 0 },
              { id: 'other', label: 'Otra', count: 1 },
            ],
          },
          written: { total: 1, latest: [{ number: last, submittedAt: rest.last, text: 'Los lunes' }] },
        },
        {
          id: 'why',
          label: '¿Por qué?',
          answered: 1,
          summary: { kind: 'texts' },
          written: { total: 1, latest: [{ number: first, submittedAt: rest.first, text: 'Está cerca' }] },
        },
        {
          id: 'people',
          label: '¿Cuántos sois?',
          answered: 1,
          summary: {
            kind: 'numbers',
            average: 2,
            median: 2,
            min: 2,
            max: 2,
            groups: [{ from: 2, to: 2, count: 1 }],
          },
        },
      ],
    })
  })

  test('how long people usually take, if it is known of several', async () => {
    const begun = async (seconds: number) =>
      database.query(
        'update submissions set started_at = submitted_at - make_interval(secs => $2) where number = $1',
        [await answer({ why: 'Sí' }), seconds],
      )
    await answer({ why: 'No se sabe' })
    await begun(300)
    expect((await results()).usualSeconds).toBeUndefined()
    // Somebody has finished it the next day.
    await begun(86_400)
    expect((await results()).usualSeconds).toBe(300)
    await begun(420)
    expect((await results()).usualSeconds).toBe(420)
  })

  test('every kind of question can be sent', async () => {
    const items = options.slice(0, 2)
    const all: Question[] = [
      { id: 'food', type: 'rating', label: 'La comida' },
      { id: 'nps', type: 'nps', label: '¿La recomiendas?' },
      { id: 'order', type: 'ranking', label: 'Ordena', options: items },
      { id: 'scale', type: 'matrix', label: 'Escala', rows: [{ id: 'row', label: 'Fila' }], options: items },
      { id: 'day', type: 'date', label: '¿Desde cuándo?' },
      { id: 'more', type: 'yes-no', label: '¿Volverás?' },
      { id: 'several', type: 'choices', label: '¿Qué días?', options: items },
    ]
    await publishForm(database, 'canteen', formWith(...all))
    const answers = {
      food: 4,
      nps: 9,
      order: ['never', 'daily'],
      scale: { row: 'daily' },
      day: '2026-09-01',
      more: true,
      several: [{ option: 'daily' }],
    }
    await answer(answers, 2)
    const { questions } = await results()
    expect(questions.map(({ summary }) => summary)).toMatchObject([
      { kind: 'levels', average: 4, levels: { length: 5 } },
      { kind: 'recommendation', score: 100, promoters: 1, levels: { length: 11 } },
      { kind: 'order', last: 2, options: [{ id: 'never', average: 1 }, { id: 'daily' }] },
      { kind: 'rows', options: [{ count: 1 }, { count: 0 }], rows: [{ id: 'row', counts: [1, 0] }] },
      { kind: 'days', unit: 'day', groups: [{ from: '2026-09-01', to: '2026-09-01', count: 1 }] },
      { kind: 'options', isSeveral: false },
      { kind: 'options', isSeveral: true },
    ])
  })

  test('also what is no longer in the form', async () => {
    await answer({ why: 'Está cerca', people: 3 })
    await publishForm(
      database,
      'canteen',
      formWith(often, { id: people.id, type: 'text', label: people.label }),
    )
    await answer({ people: 'Pocos' }, 2)
    const { questions } = await results()
    expect(questions.map(({ id, isGone, answered }) => [id, isGone, answered])).toEqual([
      ['often', undefined, 0],
      ['people', undefined, 1],
      ['why', true, 1],
      ['people', true, 1],
    ])
    expect(questions[0]).not.toHaveProperty('summary')
  })

  test('nothing in a form without submissions, or that is a draft', async () => {
    const { questions, ...rest } = await results()
    expect(rest).toEqual({ total: 0, form: expect.any(Object) })
    expect(questions.map(({ answered }) => answered)).toEqual([0, 0, 0])
    await database.query('update forms set published_version = null')
    await database.query('delete from form_versions')
    expect(await results()).toEqual({ total: 0, questions: [] })
  })
})

const correct = async (number: string, points: number) =>
  app.inject({
    method: 'PATCH',
    url: `/api/manage/forms/canteen/submissions/${number}/marks/burn`,
    headers: await headersOf(database, ines),
    payload: { points },
  })

describe('of a questionnaire', () => {
  test('its scores, without the ones that have something to be corrected', async () => {
    await publishForm(database, 'canteen', quiz)
    const numbers = [await answer(given, 2), await answer({ ...given, drink: false }, 2)]
    await answer(given, 2)
    expect((await results()).quiz).toMatchObject({ complete: 0, pending: 3 })
    expect((await results()).quiz).not.toHaveProperty('scores')
    for (const number of numbers) expect((await correct(number, 1)).statusCode).toBe(200)
    const { scores, hits, ...rest } = (await results()).quiz!
    expect(rest).toEqual({ complete: 2, pending: 1 })
    expect(scores).toMatchObject({ most: 9, average: 3.25, median: 3.25, min: 3, max: 3.5 })
    const counts = Object.fromEntries(hits.map(({ id, right, wrong }) => [id, [right, wrong]]))
    expect(counts).toMatchObject({ drink: [1, 2], sheet: [0, 3], burn: [2, 0] })
  })

  test('what people have said, the ones that are right first', async () => {
    await publishForm(database, 'canteen', quiz)
    for (const sheet of ['La etiqueta', 'la etiqueta.', 'FDS']) await answer({ ...given, sheet }, 2)
    const { questions } = await results()
    expect(questions.find(({ id }) => id === 'sheet')!.said).toMatchObject({
      options: [
        { label: 'FDS', count: 1, isRight: true },
        { label: 'La etiqueta', count: 2 },
      ],
      others: 0,
    })
    // A person corrects it, so there is no way to know which ones say the same.
    expect(questions.find(({ id }) => id === 'burn')).not.toHaveProperty('said')
  })

  test('nothing of it in a form that is not one, or that nobody has answered as one', async () => {
    await answer({ why: 'Está cerca' })
    expect(await results()).not.toHaveProperty('quiz')
    await publishForm(database, 'canteen', quiz)
    expect(await results()).not.toHaveProperty('quiz')
  })
})

describe('what people have written', () => {
  test('the last five are beside the rest, and all of them are in pages', async () => {
    for (let count = 1; count <= 51; count += 1) await answer({ why: `${count}` })
    const { questions } = await results()
    expect(questions[1]!.written).toMatchObject({ total: 51, latest: { length: 5, 0: { text: '51' } } })
    const first = await written('/why')
    expect(first).toMatchObject({ label: '¿Por qué?', total: 51, page: 1, pageSize: 50 })
    expect(first.answers).toHaveLength(50)
    expect(first.answers[0]).toEqual({
      number: expect.any(String),
      submittedAt: expect.stringMatching(/^2026-12-31T/),
      text: '51',
    })
    expect(await written('/why?page=9')).toMatchObject({ page: 2, answers: [{ text: '1' }] })
    expect((await get('/why?page=0')).statusCode).toBe(400)
  })

  test('without any, and of a question that does not exist', async () => {
    expect(await written('/people')).toMatchObject({ total: 0, page: 1, answers: [] })
    expect((await get('/nothing')).statusCode).toBe(404)
  })
})

/** How many have answered each question, and what each option or level has. */
const seen = async (query: string) => {
  const { questions, total, all } = (await written(query)) as Results
  const counts = questions.map(({ id, answered, summary }) => {
    const each =
      summary?.kind === 'options' ? summary.options : summary?.kind === 'levels' ? summary.levels : []
    return [id, answered, each.map(({ count }) => count).join(' ')].join(': ').replace(/: $/, '')
  })
  return { total, all, counts }
}
const at = async (number: string, when: string) =>
  database.query('update submissions set submitted_at = $2 where number = $1', [number, when])
const texts = async (query: string) =>
  (await written(query)).answers.map(({ text }: { text: string }) => text)

describe('only some of the submissions', () => {
  const food: Question = { id: 'food', type: 'rating', label: 'La comida' }
  const again: Question = { id: 'again', type: 'yes-no', label: '¿Volverás?' }
  const days: Question = { id: 'days', type: 'choices', label: '¿Qué días?', options }
  beforeEach(async () => {
    await publishForm(database, 'canteen', formWith(often, food, again, days, why))
    const daily = { often: { option: 'daily' } }
    await answer({ ...daily, food: 1, again: false, days: [{ option: 'daily' }], why: 'Está fría' }, 2)
    await answer({ ...daily, food: 2, again: true, days: [{ option: 'never' }, { option: 'daily' }] }, 2)
    await answer({ often: { option: 'never' }, food: 5, again: true, why: 'Está rica' }, 2)
    await answer({ often: { option: 'other', text: 'Los lunes' }, food: 1, why: 'Hay cola' }, 2)
  })

  test('the ones that answer something, and in that question also the rest', async () => {
    expect(await seen('')).toEqual({
      total: 4,
      all: undefined,
      counts: ['often: 4: 2 1 1', 'food: 4: 2 1 0 0 1', 'again: 3: 2 1', 'days: 2: 2 1 0', 'why: 3'],
    })
    expect(await seen('?only=often.daily')).toEqual({
      total: 2,
      all: 4,
      counts: ['often: 4: 2 1 1', 'food: 2: 1 1 0 0 0', 'again: 2: 1 1', 'days: 2: 2 1 0', 'why: 1'],
    })
    // Any of the ones of a question, and something of each question.
    expect(await seen('?only=often.daily.other&only=food.1')).toEqual({
      total: 2,
      all: 4,
      counts: ['often: 2: 1 0 1', 'food: 3: 2 1 0 0 0', 'again: 1: 0 1', 'days: 1: 1 0 0', 'why: 2'],
    })
    expect(await seen('?only=again.yes&only=days.never')).toMatchObject({ total: 1 })
    expect(await seen('?only=often.never&only=again.no')).toMatchObject({
      total: 0,
      counts: ['often: 1: 1 0 0', 'food: 0', 'again: 1: 1 0', 'days: 0', 'why: 0'],
    })
  })

  test('the ones of some days, as they are in the time zone of the installation', async () => {
    // In Madrid it is already the 2nd, and then the 3rd.
    await at(await answer({ food: 3 }, 2), '2027-01-01T23:00:00Z')
    await at(await answer({ food: 4 }, 2), '2027-01-02T23:00:00Z')
    expect(await seen('?from=2027-01-02&to=2027-01-02')).toMatchObject({
      total: 1,
      all: 6,
      counts: { 1: 'food: 1: 0 0 1 0 0' },
    })
    expect(await seen('?from=2027-01-02')).toMatchObject({ total: 2 })
    expect(await seen('?to=2027-01-02&only=food.3.4')).toMatchObject({
      total: 1,
      counts: { 1: 'food: 5: 2 1 1 0 1' },
    })
  })

  test('as the questions are now', async () => {
    const ten = { ...food, levels: 10 } as Question
    await publishForm(
      database,
      'canteen',
      formWith({ ...often, options: options.slice(1) } as Question, ten, why),
    )
    await answer({ often: { option: 'never' }, food: 1 }, 3)
    // A one of ten is not the same as a one of five.
    expect(await seen('?only=food.1')).toMatchObject({ total: 1, all: 5 })
    // An option that is gone is still one that some people chose.
    expect(await seen('?only=often.daily')).toMatchObject({ total: 2 })
    // A question that is gone is not asked for, nor one that has never been.
    expect(await seen('?only=again.yes')).toMatchObject({ total: 0 })
    expect(await seen('?only=nothing.at-all')).toMatchObject({ total: 0, all: 5 })
  })

  test('what they have written too', async () => {
    expect(await texts('/why?only=food.1')).toEqual(['Hay cola', 'Está fría'])
    expect(await texts('/why?only=food.1&only=often.daily&page=3')).toEqual(['Está fría'])
    // What is under a question is not changed by what is asked of that question.
    expect(await texts('/often?only=often.daily')).toEqual(['Los lunes'])
    expect(await texts('/why?to=2026-12-30')).toEqual([])
  })

  test('only with what can be asked for', async () => {
    for (const query of ['?only=often', '?only=often.', '?only=often.Daily', '?from=ayer', '?to=2027-02-30'])
      for (const path of ['', '/why']) expect((await get(path + query)).statusCode).toBe(400)
  })
})

const groupsOf = ({ id, compared: each }: Results['questions'][number]) =>
  each && [id, ...each.groups.map(({ label, count, counts }) => `${label}: ${count}: ${counts.join(' ')}`)]
const compared = async (query: string) => {
  const { by, questions } = (await written(query)) as Results
  return { by, questions: questions.map(groupsOf).filter(Boolean) }
}

describe('what each group says, one beside the other', () => {
  const food: Question = { id: 'food', type: 'rating', label: 'La comida' }
  const again: Question = { id: 'again', type: 'yes-no', label: '¿Volverás?' }
  beforeEach(async () => {
    await publishForm(database, 'canteen', formWith(often, food, again, why))
    await answer({ often: { option: 'daily' }, food: 1, again: false, why: 'Está fría' }, 2)
    await answer({ often: { option: 'daily' }, food: 2, again: true }, 2)
    await answer({ often: { option: 'never' }, food: 5, again: true }, 2)
    await answer({ food: 5 }, 2)
  })

  test('the ones of a question, in all the others that can be compared', async () => {
    expect(await compared('?by=often')).toEqual({
      by: 'often',
      questions: [
        ['food', 'Todos los días: 2: 1 1 0 0 0', 'Nunca: 1: 0 0 0 0 1', ': 1: 0 0 0 0 1'],
        ['again', 'Todos los días: 2: 1 1', 'Nunca: 1: 1 0'],
      ],
    })
  })

  test('only of the submissions that are counted, and in the question of a filter also of the rest', async () => {
    expect(await compared('?by=often&only=food.1')).toMatchObject({
      questions: [
        ['food', 'Todos los días: 2: 1 1 0 0 0', 'Nunca: 1: 0 0 0 0 1', ': 1: 0 0 0 0 1'],
        ['again', 'Todos los días: 1: 0 1'],
      ],
    })
  })

  test('by none if it makes no groups, or if it does not exist', async () => {
    for (const by of ['why', 'nothing']) expect(await compared(`?by=${by}`)).toEqual({ questions: [] })
    expect((await get('?by=No%20vale')).statusCode).toBe(400)
  })

  test('the average score of a questionnaire, without the ones that have something to be corrected', async () => {
    await publishForm(database, 'canteen', quiz)
    const numbers = [await answer(given, 3), await answer({ ...given, drink: false }, 3)]
    await answer(given, 3)
    for (const number of numbers) expect((await correct(number, 1)).statusCode).toBe(200)
    expect(((await written('?by=drink')) as Results).quiz!.compared!.groups).toMatchObject([
      { id: 'yes', count: 1, average: 3 },
      { id: 'no', count: 1, average: 3.5 },
    ])
  })
})

test('only for who can see the submissions, and nothing of them is in the log', async () => {
  await answer({ why: 'Un secreto' })
  for (const path of ['', '/why']) {
    expect((await app.inject(`/api/manage/forms/canteen/results${path}`)).statusCode).toBe(401)
    expect((await get(path, marcos)).statusCode).toBe(403)
    expect((await get(path)).body).toContain('Un secreto')
  }
  await database.query(
    `insert into form_members select forms.id, users.id, 'viewer' from forms, users where subject = 'marcos'`,
  )
  expect((await get('', marcos)).statusCode).toBe(200)
  expect(log).not.toContain('Un secreto')
})
