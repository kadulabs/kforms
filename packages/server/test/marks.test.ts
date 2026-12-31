import type { ManagedSubmission, SubmissionTable } from '@kforms/api'
import { type Form, questionsOf } from '@kforms/core'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

// What a person says of what others have answered to a questionnaire: its points, and a comment.

const file = new URL('../../../examples/seguridad-laboratorio.json', import.meta.url)
const example = JSON.parse(readFileSync(file, 'utf8')) as Form
/** Without the one that asks for a file, there is only one that a person corrects: `burn`, that is worth 1 point of the 9. */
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
/** They have 2 of the 8 points of the others. */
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
  await database.query(`insert into form_members select id, $1, 'viewer' from forms where slug = 'lab'`, [
    await keepPerson(database, marcos),
  ])
})

const ask = async (path: string, account?: typeof marcos, method: 'GET' | 'PATCH' = 'GET', body?: object) => {
  const response = await app.inject({
    url: `/api/manage/forms/lab${path}`,
    method,
    ...(account && { headers: await headersOf(database, account) }),
    ...(body && { payload: body }),
  })
  return { status: response.statusCode, body: response.json() as unknown }
}
const send = async (changes: Record<string, unknown> = {}) => {
  const response = await app.inject({
    url: '/api/forms/lab/submissions',
    method: 'POST',
    payload: { version: 1, key: randomUUID(), answers: { ...answers, ...changes } },
  })
  expect(response.statusCode).toBe(201)
  return response.json<{ number: string }>().number
}
const mark = (number: string, question: string, change: object, account = ines) =>
  ask(`/submissions/${number}/marks/${question}`, account, 'PATCH', change)
const read = async (number: string, account = ines, query = '') =>
  (await ask(`/submissions/${number}${query}`, account)).body as ManagedSubmission
const table = async (query = '') => (await ask(`/submissions${query}`, ines)).body as SubmissionTable
const numbersIn = async (query: string) => (await table(query)).submissions.map(({ number }) => number)

describe('to correct an answer', () => {
  test('its points and its comment are kept, each one apart', async () => {
    const number = await send()
    expect((await read(number)).marks).toEqual({})
    expect((await mark(number, 'burn', { points: 0.5 })).status).toBe(200)
    expect((await mark(number, 'burn', { comment: ' Falta el agua. ' }, marcos)).status).toBe(200)
    const givenBy = { name: 'Inés Robledo', isYou: true }
    expect((await read(number)).marks).toEqual({ burn: { points: 0.5, comment: 'Falta el agua.', givenBy } })
    expect((await read(number, marcos)).marks?.['burn']?.givenBy).toEqual({ ...givenBy, isYou: false })

    await mark(number, 'burn', { points: null })
    expect((await read(number)).marks).toEqual({ burn: { comment: 'Falta el agua.' } })
    await mark(number, 'burn', { comment: '' })
    expect((await read(number)).marks).toEqual({ burn: {} })
  })

  test('also the one that is corrected by itself', async () => {
    const number = await send()
    await mark(number, 'spill', { points: 0.25 })
    const { submissions } = await table()
    expect(submissions[0]).toMatchObject({
      score: { points: 2.25, of: 9, pending: 1 },
      verdicts: { spill: 'partly', burn: 'pending', 'bins.glass': 'wrong', 'bins.gloves': 'right' },
    })
    expect(submissions[0]!.verdicts).not.toHaveProperty('labs')
  })

  test('something can be said of all of it', async () => {
    const number = await send()
    expect(await read(number)).not.toHaveProperty('comment')
    const said = await ask(`/submissions/${number}`, marcos, 'PATCH', { comment: 'Muy bien.' })
    expect(said).toEqual({ status: 200, body: { comment: 'Muy bien.' } })
    expect((await read(number)).comment).toBe('Muy bien.')
    await ask(`/submissions/${number}`, marcos, 'PATCH', { comment: '  ' })
    expect(await read(number)).not.toHaveProperty('comment')
  })

  test.each([
    ['more than what it is worth', 'burn', { points: 1.5 }, 422, 'invalid_points'],
    ['three decimals', 'burn', { points: 0.333 }, 422, 'invalid_points'],
    ['less than nothing', 'burn', { points: -1 }, 400, 'invalid_request'],
    ['a question that is not worth anything', 'labs', { points: 0 }, 404, 'not_found'],
    ['a question that is not there', 'fire', { points: 0 }, 404, 'not_found'],
  ])('not with %s', async (_name, question, change, status, error) => {
    const number = await send()
    expect(await mark(number, question, change)).toEqual({ status, body: { error } })
    expect((await read(number)).marks).toEqual({})
  })

  test('only who can see the answers of that form', async () => {
    const number = await send()
    expect((await mark(number, 'burn', { points: 1 }, lorena)).status).toBe(403)
    expect((await ask(`/submissions/${number}/marks/burn`, undefined, 'PATCH', { points: 1 })).status).toBe(
      401,
    )
    expect((await mark('8KQ4-TM2P', 'burn', { points: 1 })).status).toBe(404)
    expect((await ask('/submissions/8KQ4-TM2P', ines, 'PATCH', { comment: 'Bien' })).status).toBe(404)
  })

  test('what somebody changes later has to be corrected again, and the rest does not', async () => {
    await database.query(`update forms set needs_account = true, allows_changes = true, told = 'nothing'`)
    const headers = await headersOf(database, lorena)
    const payload = { version: 1, key: randomUUID(), answers, isAnonymous: false }
    const sent = await app.inject({ url: '/api/forms/lab/submissions', method: 'POST', headers, payload })
    const { number } = sent.json<{ number: string }>()
    await mark(number, 'burn', { points: 1, comment: 'Bien.' })
    await mark(number, 'spill', { points: 0.5 })
    const change = { version: 1, answers: { ...answers, burn: 'Agua y llamar' } }
    const url = `/api/submissions/${number}`
    expect((await app.inject({ url, method: 'PUT', headers, payload: change })).statusCode).toBe(200)
    expect(Object.keys((await read(number)).marks!)).toEqual(['spill'])
  })

  test('nobody who answers knows it yet', async () => {
    await database.query(`update forms set needs_account = true, told = 'everything'`)
    const headers = await headersOf(database, lorena)
    const payload = { version: 1, key: randomUUID(), answers, isAnonymous: false }
    const sent = await app.inject({ url: '/api/forms/lab/submissions', method: 'POST', headers, payload })
    const { number } = sent.json<{ number: string }>()
    await mark(number, 'spill', { points: 1, comment: 'Vale' })
    const own = (await app.inject({ url: `/api/submissions/${number}`, headers })).json<object>()
    expect(own).toMatchObject({ score: { points: 2, of: 8, pending: { questions: 1 } } })
    expect(JSON.stringify(own)).not.toContain('Vale')
  })
})

describe('what is still to be corrected', () => {
  test('is in a pile of its own, that can be looked for', async () => {
    const [first, second, third] = [await send(), await send({ burn: 'Con agua fría' }), await send()]
    await mark(second, 'burn', { points: 1 })
    expect(await table()).toMatchObject({ hasScores: true, piles: { pending: 2, corrected: 1 }, found: 3 })
    expect(await table('?pile=corrected')).toMatchObject({ piles: { pending: 2, corrected: 1 }, found: 1 })
    expect(await numbersIn('?pile=pending')).toEqual([third, first])
    expect(await table('?search=fria')).toMatchObject({ piles: { pending: 0, corrected: 1 }, found: 1 })
    expect((await ask('/submissions.json?pile=corrected', ines)).body).toMatchObject({
      submissions: [{ number: second }],
    })
  })

  test('is one after another, and after the last one, the first one', async () => {
    const [first, second, third] = [await send(), await send(), await send()]
    await mark(second, 'burn', { points: 1 })
    expect(await read(third)).toMatchObject({ nextPending: first, place: { position: 1, next: second } })
    expect((await read(first)).nextPending).toBe(third)
    // When it is no longer in the pile, it still has its place among all of them.
    expect((await read(second, ines, '?pile=pending')).place).toMatchObject({
      position: 2,
      found: 3,
      page: 1,
    })
    await mark(first, 'burn', { points: 0 })
    expect(await read(third)).not.toHaveProperty('nextPending')
  })

  test('the ones with the best score can be first', async () => {
    const [worst, best] = [await send(), await send({ spill: { option: 'tell' }, drink: false })]
    const middle = await send()
    await mark(middle, 'burn', { points: 1 })
    expect(await numbersIn('?sort=quizScore')).toEqual([best, middle, worst])
    expect(await numbersIn('?sort=quizScore&order=asc')).toEqual([worst, middle, best])
  })
})

test('a form that is not a questionnaire has nothing of this', async () => {
  const { quiz: _quiz, ...form } = quiz
  await publishForm(database, 'lab', form, await keepPerson(database, ines))
  const response = await app.inject({
    url: '/api/forms/lab/submissions',
    method: 'POST',
    payload: { version: 2, key: randomUUID(), answers },
  })
  const { number } = response.json<{ number: string }>()
  const found = await table()
  expect(found).toMatchObject({ hasScores: false, submissions: [{ number }] })
  // The first version was one: somebody could have answered it.
  expect(found.submissions[0]).not.toHaveProperty('score')
  expect(await read(number)).not.toHaveProperty('marks')
  expect((await mark(number, 'burn', { points: 1 })).status).toBe(404)
  expect(questionsOf(form.pages)).toHaveLength(9)
})
