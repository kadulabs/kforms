import type { AnsweredForm, PublishedVersion, Regraded, SubmissionTable } from '@kaduforms/api'
import { type Form, questionsOf } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { answers, quiz } from './lab.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

// When something else is right in a questionnaire, what has already been answered can be corrected again as it is published.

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
  await publishForm(database, 'lab', quiz, await keepPerson(database, ines))
})

/** What they do first when an acid is spilt. The right one is `tell`, and it is worth 1 point. */
const send = async (spill: string, { version = 1, account = marcos, more = {} } = {}) => {
  const response = await app.inject({
    url: '/api/forms/lab/submissions',
    method: 'POST',
    headers: await headersOf(database, account),
    payload: {
      version,
      key: randomUUID(),
      isAnonymous: false,
      answers: { ...answers, spill: { option: spill }, ...more },
    },
  })
  expect(response.statusCode).toBe(201)
  return response.json<{ number: string }>().number
}
const ask = async (
  method: 'GET' | 'PUT' | 'POST' | 'PATCH',
  path: string,
  payload?: object,
  account = ines,
) =>
  app.inject({
    url: `/api/manage/forms/lab${path}`,
    method,
    headers: await headersOf(database, account),
    ...(payload && { payload }),
  })

const withKey = (form: Form, id: string, answerKey: object): Form => ({
  ...form,
  pages: form.pages.map((page) => ({
    ...page,
    blocks: page.blocks.map((block) => ({
      ...block,
      questions: block.questions.map((question) =>
        question.id === id ? ({ ...question, answerKey } as typeof question) : question,
      ),
    })),
  })),
})
const preview = async (form: Form, account = ines) => ask('POST', '/regrading', { form }, account)
/** It is written, and published. */
const publish = async (change: (form: Form) => Form, regrades?: { isTold: boolean }) => {
  const { form, revision } = (await ask('GET', '/draft')).json<{ form: Form; revision: number }>()
  const saved = await ask('PUT', '/draft', { form: change(form), revision })
  const response = await ask('POST', '/versions', {
    ...saved.json<{ revision: number }>(),
    ...(regrades && { regrades }),
  })
  expect(response.statusCode).toBe(201)
  return response.json<PublishedVersion>()
}
const keyIn = (form: Form, id: string) => {
  const question = questionsOf(form.pages).find((each) => each.id === id)!
  return ('answerKey' in question && question.answerKey) || {}
}
const water = (form: Form) => withKey(form, 'spill', { right: ['water'] })
const readTable = async (query = '') => (await ask('GET', `/submissions${query}`)).json<SubmissionTable>()
const pointsOf = async () =>
  Object.fromEntries(
    (await readTable()).submissions.map(({ number, score }) => [number, [score!.points, score!.before]]),
  )
const keysOf = async (id: string) =>
  (
    await database.query<{ definition: Form; original: Form | null }>(
      'select definition, original from form_versions order by number',
    )
  ).rows.map(({ definition, original }) =>
    [definition, original].map((form) => {
      const question = form && questionsOf(form.pages).find((each) => each.id === id)
      return question && 'answerKey' in question
        ? (question.answerKey as { right: unknown }).right
        : undefined
    }),
  )

describe('before it is published', () => {
  test('it is said how many scores change, and nothing does', async () => {
    const [first] = [await send('water'), await send('water'), await send('tell'), await send('paper')]
    const before = await pointsOf()
    const response = await preview(water(quiz))
    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({
      total: 4,
      up: { total: 2, by: 1 },
      down: { total: 1, by: 1 },
      settled: 0,
      byHand: 0,
      // They have seen the points of what is not corrected by a person.
      known: 3,
      tellable: 0,
    })
    expect(await pointsOf()).toEqual(before)
    expect(before[first!]).toEqual([2, undefined])
  })

  test('without another right answer, there is nothing to correct again', async () => {
    await send('water')
    expect((await preview({ ...quiz, title: 'Otro' })).json<Regraded>()).toMatchObject({ total: 0, known: 0 })
  })

  test('the scores that nobody has been told yet do not matter to anybody', async () => {
    await database.query(`update forms set is_told_later = true`)
    await send('water')
    expect((await preview(water(quiz))).json<Regraded>()).toMatchObject({ up: { total: 1 }, known: 0 })
  })

  test('only who edits the form can know it, and only of one that is published', async () => {
    expect((await preview(quiz, marcos)).statusCode).toBe(403)
    expect((await ask('POST', '/regrading', { form: { title: 3 } })).statusCode).toBe(422)
  })
})

describe('what has already been answered', () => {
  test('is corrected again, with what it was asked then', async () => {
    const [right, wrong] = [await send('water'), await send('tell')]
    const { version, regraded } = await publish((form) => water({ ...form, title: 'Otro título' }), {
      isTold: false,
    })
    expect(version).toBe(2)
    expect(regraded).toMatchObject({ total: 2, up: { total: 1, by: 1 }, down: { total: 1, by: 1 }, told: 0 })
    expect(await pointsOf()).toEqual({ [right!]: [3, 2], [wrong!]: [2, 3] })
    expect(await keysOf('spill')).toEqual([
      [['water'], ['tell']],
      [['water'], undefined],
    ])
    const { rows } = await database.query(
      `select definition ->> 'title' as title from form_versions order by number`,
    )
    expect(rows).toEqual([{ title: quiz.title }, { title: 'Otro título' }])
  })

  test('stays as it was if nobody asks for it, and the next ones are corrected with the new one', async () => {
    const first = await send('water')
    expect(await publish(water)).not.toHaveProperty('regraded')
    const second = await send('water', { version: 2 })
    expect(await pointsOf()).toEqual({ [first!]: [2, undefined], [second!]: [3, undefined] })
  })

  test('is the same again if what was right before is right again', async () => {
    const number = await send('water')
    await publish(water, { isTold: false })
    await publish((form) => withKey(form, 'spill', keyIn(quiz, 'spill')), { isTold: false })
    expect(await pointsOf()).toEqual({ [number!]: [2, undefined] })
    expect(await keysOf('spill')).toEqual([
      [['tell'], undefined],
      [['tell'], ['water']],
      [['tell'], undefined],
    ])
  })

  test('keeps the points that a person has given', async () => {
    const number = await send('water')
    await ask('PATCH', `/submissions/${number}/marks/spill`, { points: 0.5 })
    expect((await preview(water(quiz))).json<Regraded>()).toMatchObject({
      total: 1,
      up: { total: 0 },
      byHand: 1,
    })
    await publish(water, { isTold: false })
    expect(await pointsOf()).toEqual({ [number!]: [2.5, undefined] })
  })

  test('does not wait for a person any more if now it can be corrected alone', async () => {
    await publishForm(database, 'lab', withKey(quiz, 'sheet', { guide: 'La ficha de datos de seguridad' }))
    await send('tell', { version: 2, more: { sheet: 'La FDS' } })
    await send('tell', { version: 2, more: { sheet: 'La etiqueta' } })
    const { regraded } = await publish((form) => withKey(form, 'sheet', { right: ['La FDS'] }), {
      isTold: false,
    })
    expect(regraded).toMatchObject({ total: 2, settled: 2, up: { total: 0 }, down: { total: 0 } })
    // `burn` still does.
    expect((await readTable()).submissions.map(({ score }) => score!.pending)).toEqual([1, 1])
  })

  test('can be found, with the points that it had', async () => {
    const number = await send('water')
    await send('paper')
    await publish(water, { isTold: false })
    const { submissions, piles } = await readTable('?pile=changed')
    expect(piles).toMatchObject({ all: 2, changed: 1 })
    expect(submissions).toMatchObject([{ number, score: { points: 3, before: 2 } }])
  })

  test('is not looked at if who administers has hidden it', async () => {
    await send('water')
    await publishForm(database, 'lab', quiz)
    await database.query('update forms set stopped_at = now(), hides_submissions = true')
    expect((await preview(water(quiz))).statusCode).toBe(403)
    const { revision } = (await ask('GET', '/draft')).json<{ revision: number }>()
    const response = await ask('POST', '/versions', { revision, regrades: { isTold: false } })
    expect(response.statusCode).toBe(403)
  })
})

test('who has answered finds what is right now, and why', async () => {
  await database.query(`update forms set told = 'everything', needs_account = true`)
  const number = await send('water')
  await publish((form) => withKey(form, 'spill', { right: ['water'], explanation: 'Lo diluye.' }), {
    isTold: false,
  })
  const response = await app.inject({
    url: `/api/submissions/${number}`,
    headers: await headersOf(database, marcos),
  })
  const { score, form } = response.json<AnsweredForm>()
  expect(score!.questions!.find(({ id }) => id === 'spill')).toMatchObject({ verdict: 'right', points: 1 })
  expect(questionsOf(form.pages).find(({ id }) => id === 'spill')).toMatchObject({
    answerKey: { right: ['water'], explanation: 'Lo diluye.' },
  })
})
