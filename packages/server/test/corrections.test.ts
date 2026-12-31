import type { Corrections } from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { answers, quiz } from './lab.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

// What everybody has answered to one question of a questionnaire, to correct all of them one after another.

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let owner: string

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
  owner = await keepPerson(database, ines)
  await publishForm(database, 'lab', quiz, owner)
})

const send = async (changes: Record<string, unknown> = {}, version = 1) => {
  const response = await app.inject({
    url: '/api/forms/lab/submissions',
    method: 'POST',
    payload: { version, key: randomUUID(), answers: { ...answers, ...changes } },
  })
  expect(response.statusCode).toBe(201)
  return response.json<{ number: string }>().number
}
const mark = async (number: string, question: string, change: object) => {
  const response = await app.inject({
    url: `/api/manage/forms/lab/submissions/${number}/marks/${question}`,
    method: 'PATCH',
    headers: await headersOf(database, ines),
    payload: change,
  })
  expect(response.statusCode).toBe(200)
}
const ask = async (question?: string, account = ines) => {
  const response = await app.inject({
    url: `/api/manage/forms/lab/corrections${question ? `?question=${question}` : ''}`,
    headers: await headersOf(database, account),
  })
  return { status: response.statusCode, body: response.json<Corrections>() }
}
const read = async (question?: string) => (await ask(question)).body
const orderOf = async (question: string) =>
  (await read(question)).current!.answers!.map(({ number }) => number)
/** The same questionnaire, with some changes in one of its questions. */
const changed = (id: string, changes: object): Form => ({
  ...quiz,
  pages: quiz.pages.map((page) => ({
    ...page,
    blocks: page.blocks.map((block) => ({
      ...block,
      questions: block.questions.map((question) =>
        question.id === id ? ({ ...question, ...changes } as typeof question) : question,
      ),
    })),
  })),
})

test('the ones that a person corrects go first, with what is left of each one', async () => {
  const [first] = [await send(), await send({ spill: { option: 'tell' } })]
  await mark(first, 'burn', { points: 0.5 })
  const { total, questions, current } = await read()
  expect(total).toBe(2)
  expect(questions.map(({ id }) => id)).toEqual([
    'burn',
    'spill',
    'wear',
    'drink',
    'sheet',
    'acid',
    'bins',
    'alarm',
  ])
  expect(questions[0]).toMatchObject({ isByPerson: true, pending: 1, partly: 1, right: 0, wrong: 0 })
  expect(questions[1]).toMatchObject({ isByPerson: false, pending: 0, right: 1, wrong: 1 })
  expect(current?.id).toBe('burn')
})

describe('the ones that a person corrects', () => {
  test('one by one, with what has been said of each one', async () => {
    const [first, second] = [await send({ burn: 'Agua' }), await send({ burn: 'Hielo' })]
    await mark(first, 'burn', { points: 1, comment: 'Bien' })
    const { variants, answers: given = [], same } = (await read('burn')).current!
    expect(same).toBeUndefined()
    expect(variants).toHaveLength(1)
    const own = { id: 'burn', verdict: 'pending', of: 1 }
    expect(given).toHaveLength(2)
    expect(given).toContainEqual({
      variant: 0,
      answer: 'Agua',
      own,
      number: first,
      mark: { points: 1, comment: 'Bien', givenBy: { name: 'Inés Robledo', isYou: true } },
    })
    expect(given).toContainEqual({ variant: 0, answer: 'Hielo', own, number: second })
  })

  test('always in the same order, that is not the one in which they arrived', async () => {
    const numbers = []
    // oxlint-disable-next-line no-await-in-loop -- One after another: their order is what is compared.
    for (let index = 0; index < 12; index += 1) numbers.push(await send())
    const seen = await orderOf('burn')
    expect(seen.toSorted()).toEqual(numbers.toSorted())
    expect(seen).not.toEqual(numbers)
    expect(seen).not.toEqual(numbers.toReversed())
    await mark(numbers[0]!, 'burn', { points: 1 })
    expect(await orderOf('burn')).toEqual(seen)
  })

  test('with who has sent each one and whether it knows its score', async () => {
    await database.query(`update forms set needs_account = true, is_told_later = true where slug = 'lab'`)
    const response = await app.inject({
      url: '/api/forms/lab/submissions',
      method: 'POST',
      headers: await headersOf(database, marcos),
      payload: { version: 1, key: randomUUID(), answers, isAnonymous: false },
    })
    const { number } = response.json<{ number: string }>()
    await mark(number, 'burn', { points: 1 })
    expect((await read('burn')).current!.answers).toMatchObject([{ number, person: 'Marcos Vidal' }])
    expect((await read('burn')).current!.answers![0]).not.toHaveProperty('isReleased')
    await database.query('update submissions set is_released = true')
    expect((await read('burn')).current!.answers).toMatchObject([{ number, isReleased: true }])
  })

  test('what was left blank is only counted', async () => {
    await database.query('update form_versions set definition = $1', [
      JSON.stringify(changed('burn', { required: false })),
    ])
    await send({ burn: '' })
    const { questions, current } = await read('burn')
    expect(questions.find(({ id }) => id === 'burn')).toMatchObject({ blank: 1, pending: 0 })
    expect(current!.answers).toEqual([])
  })
})

describe('the ones that are corrected by themselves', () => {
  test('the ones that say the same are only once, first what more people say', async () => {
    await send({ sheet: 'etiqueta' })
    await send({ sheet: 'FDS' })
    await send({ sheet: ' Etiqueta. ' })
    const { same = [], answers: given } = (await read('sheet')).current!
    expect(given).toBeUndefined()
    expect(same.map(({ total, own }) => [total, own.verdict])).toEqual([
      [2, 'wrong'],
      [1, 'right'],
    ])
  })

  test('as more people write it and, if there are as many of each, the shortest way', async () => {
    for (const sheet of ['La Hoja', 'la hoja', 'la hoja', 'la hoja.', '«Etiqueta»', 'Etiqueta', 'etiqueta.'])
      // oxlint-disable-next-line no-await-in-loop -- One after another: the last one is not the one that is seen.
      await send({ sheet })
    const { same = [] } = (await read('sheet')).current!
    expect(same.map(({ answer, total }) => [answer, total])).toEqual([
      ['la hoja', 4],
      ['Etiqueta', 3],
    ])
  })

  test('the ones whose points somebody has changed go apart', async () => {
    const first = await send()
    await send()
    await mark(first, 'sheet', { points: 0.5 })
    const { questions, current } = await read('sheet')
    expect(current!.same).toHaveLength(2)
    expect(current!.same).toContainEqual(expect.objectContaining({ total: 1, points: 0.5 }))
    expect(questions.find(({ id }) => id === 'sheet')).toMatchObject({ partly: 1, wrong: 1 })
  })

  test('with several versions, each answer is with the question that it was asked', async () => {
    await send({ sheet: 'etiqueta' })
    const { rows } = await database.query<{ id: string }>(`select id from forms where slug = 'lab'`)
    await database.query('insert into form_versions (form_id, number, definition) values ($1, 2, $2)', [
      rows[0]!.id,
      JSON.stringify(changed('sheet', { answerKey: { right: ['Etiqueta'] } })),
    ])
    await database.query('update forms set published_version = 2')
    await send({ sheet: 'etiqueta' }, 2)
    const { variants, same } = (await read('sheet')).current!
    expect(variants[0]).toMatchObject({ answerKey: { right: ['Etiqueta'] } })
    expect(same!.map(({ variant, own }) => [variant, own.verdict]).toSorted()).toEqual([
      [0, 'right'],
      [1, 'wrong'],
    ])
  })
})

test('only for who can see the answers, and only of what is worth points', async () => {
  await send()
  expect((await ask('burn', lorena)).status).toBe(403)
  expect((await ask('labs')).status).toBe(404)
  expect((await ask('nothing')).status).toBe(404)
})

test('of a form that is not a questionnaire there is nothing to correct', async () => {
  const { quiz: _quiz, ...form } = quiz
  await database.query('update form_versions set definition = $1', [JSON.stringify(form)])
  await send()
  expect(await read()).toEqual({ total: 1, questions: [] })
})
