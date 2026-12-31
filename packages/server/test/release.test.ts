import type { AnsweredForm, OwnSubmissionList, Receipt, SubmissionTable } from '@kaduforms/api'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { answers, quiz } from './lab.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

// When who has answered a questionnaire knows its score, with what a person has said of it. Here answers Lorena.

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
  await database.query(`update forms set needs_account = true, is_told_later = true`)
  await database.query(`insert into form_members select id, $1, 'viewer' from forms where slug = 'lab'`, [
    await keepPerson(database, marcos),
  ])
})

type Method = 'GET' | 'PATCH' | 'PUT' | 'POST'
const ask = async (url: string, account: typeof marcos, method: Method = 'GET', payload?: object) => {
  const headers = await headersOf(database, account)
  const response = await app.inject({ url, method, headers, ...(payload && { payload }) })
  return { status: response.statusCode, body: response.json() as unknown }
}
const manage = '/api/manage/forms/lab'
const sendAll = async (changes: Record<string, unknown> = {}) => {
  const payload = { version: 1, key: randomUUID(), answers: { ...answers, ...changes }, isAnonymous: false }
  const { status, body } = await ask('/api/forms/lab/submissions', lorena, 'POST', payload)
  expect(status).toBe(201)
  return body as Receipt
}
const send = async (changes?: Record<string, unknown>) => (await sendAll(changes)).number
const mark = async (number: string, question: string, change: object) => {
  const { status } = await ask(`${manage}/submissions/${number}/marks/${question}`, ines, 'PATCH', change)
  expect(status).toBe(200)
}
const release = (numbers: string[], isReleased = true, account = ines) =>
  ask(`${manage}/scores`, account, 'PUT', { isReleased, numbers })
const own = async (number: string) => (await ask(`/api/submissions/${number}`, lorena)).body as AnsweredForm
const listed = async () => ((await ask('/api/submissions', lorena)).body as OwnSubmissionList).submissions
const table = async (query = '') => (await ask(`${manage}/submissions${query}`, ines)).body as SubmissionTable
const change = async (number: string) => {
  const { status } = await ask(`/api/submissions/${number}`, lorena, 'PUT', {
    version: 1,
    answers: { ...answers, burn: 'Agua' },
  })
  return status
}
/** The score can also be known as soon as it is sent. */
const tellAtOnce = () => database.query('update forms set is_told_later = false')

describe('until it is published', () => {
  test('who has answered only knows that it has a score', async () => {
    const receipt = await sendAll()
    expect(receipt).toMatchObject({ isScoreLater: true })
    expect(receipt).not.toHaveProperty('result')
    const { number } = receipt
    await mark(number, 'burn', { points: 1, comment: 'Vale' })
    const found = await own(number)
    expect(found).toMatchObject({ scoreState: 'waiting' })
    expect(found).not.toHaveProperty('score')
    expect(JSON.stringify(found)).not.toMatch(/Vale|answerKey/)
    expect(await listed()).toMatchObject([{ number, scoreState: 'waiting' }])
  })

  test('before answering, it is said', async () => {
    const { body } = await ask('/api/forms/lab', lorena)
    expect(body).toMatchObject({ score: { told: 'marks', isLater: true } })
  })

  test('if it is told as soon as it is sent, only what has been corrected by a person is missing', async () => {
    await tellAtOnce()
    const receipt = await sendAll()
    expect(receipt).not.toHaveProperty('isScoreLater')
    expect(receipt.result?.score).toMatchObject({ points: 2, of: 8, pending: { questions: 1 } })
    await mark(receipt.number, 'spill', { points: 1, comment: 'Vale' })
    const found = await own(receipt.number)
    expect(found).toMatchObject({
      scoreState: 'partly',
      score: { points: 2, of: 8, pending: { questions: 1 } },
    })
    expect(JSON.stringify(found)).not.toContain('Vale')
  })
})

describe('to publish it', () => {
  test('who has answered reads its score, with what has been said of it', async () => {
    const number = await send()
    await mark(number, 'burn', { points: 0.5, comment: 'Falta el agua.' })
    await ask(`${manage}/submissions/${number}`, ines, 'PATCH', { comment: 'Muy bien.' })
    expect(await release([number])).toEqual({ status: 200, body: { changed: 1, told: 0 } })
    const found = await own(number)
    expect(found).toMatchObject({
      scoreState: 'ready',
      score: { points: 2.5, of: 9 },
      comment: 'Muy bien.',
      comments: { burn: 'Falta el agua.' },
    })
    // Who has said it is only for who corrects.
    expect(JSON.stringify(found)).not.toContain('Inés')
    expect(await listed()).toMatchObject([{ scoreState: 'ready' }])

    await mark(number, 'burn', { points: 1 })
    expect((await own(number)).score).toMatchObject({ points: 3 })
  })

  test('not the ones that are still to be corrected, nor the ones of another form', async () => {
    await publishForm(database, 'other', quiz, await keepPerson(database, ines))
    const [corrected, pending] = [await send(), await send()]
    await mark(corrected, 'burn', { points: 0 })
    expect((await release([corrected, pending, '8KQ4-TM2P'])).body).toEqual({ changed: 1, told: 0 })
    expect((await release([corrected])).body).toEqual({ changed: 0, told: 0 })
    const other = await ask('/api/manage/forms/other/scores', ines, 'PUT', {
      isReleased: false,
      numbers: [corrected],
    })
    expect(other.body).toEqual({ changed: 0, told: 0 })
    expect((await own(corrected)).scoreState).toBe('ready')
    expect((await own(pending)).scoreState).toBe('waiting')
  })

  test('it can be hidden again', async () => {
    const number = await send()
    await mark(number, 'burn', { points: 1 })
    await release([number])
    expect((await release([number], false)).body).toEqual({ changed: 1, told: 0 })
    expect(await own(number)).toMatchObject({ scoreState: 'waiting' })
  })

  test('only who can change the form, and not who only sees the answers', async () => {
    const number = await send()
    expect((await release([number], true, marcos)).status).toBe(403)
    expect((await release([number], true, lorena)).status).toBe(403)
    expect((await release([])).status).toBe(400)
  })

  test('nothing is published if the score is never told', async () => {
    await database.query(`update forms set told = 'nothing'`)
    const number = await send()
    await mark(number, 'burn', { points: 1 })
    expect((await release([number])).body).toEqual({ changed: 0, told: 0 })
    const found = await table()
    expect(found.piles).toEqual({ all: 1, pending: 0, corrected: 1 })
    expect(found).not.toHaveProperty('toRelease')
    expect(found.submissions[0]).not.toHaveProperty('release')
    expect(await own(number)).not.toHaveProperty('scoreState')
  })
})

describe('in the table', () => {
  test('each one is in its pile, and the ones that can be published are said', async () => {
    const [pending, hidden, released] = [await send(), await send(), await send({ burn: 'Frío' })]
    await mark(hidden, 'burn', { points: 1 })
    await mark(released, 'burn', { points: 1 })
    await release([released])
    const all = await table()
    expect(all).toMatchObject({
      piles: { all: 3, pending: 1, unreleased: 1, released: 1 },
      toRelease: [hidden],
      toHide: [released],
      submissions: [
        { number: released, release: 'released', canChangeRelease: true },
        { number: hidden, release: 'unreleased', canChangeRelease: true },
        { number: pending, release: 'unreleased' },
      ],
    })
    expect(all.submissions[2]).not.toHaveProperty('canChangeRelease')
    expect(await table('?pile=released')).toMatchObject({ found: 1, submissions: [{ number: released }] })
    expect(await table('?pile=unreleased')).toMatchObject({ found: 1, submissions: [{ number: hidden }] })
    expect(await table('?search=frio')).toMatchObject({ toRelease: [], toHide: [released] })
  })

  test('if it is told as soon as it is sent, the ones that nobody has to correct are already published', async () => {
    await tellAtOnce()
    // What is not answered has no points, and nobody has to read it.
    const optional = JSON.stringify(quiz).replaceAll('"required":true', '"required":false')
    await database.query('update form_versions set definition = $1', [optional])
    const alone = await send({ burn: undefined })
    const byPerson = await send()
    await mark(alone, 'spill', { points: 1, comment: 'Vale' })
    expect((await own(alone)).comments).toEqual({ spill: 'Vale' })
    await mark(byPerson, 'burn', { points: 1 })
    const { submissions, toHide, toRelease } = await table()
    expect(submissions).toMatchObject([{ release: 'unreleased' }, { release: 'released' }])
    expect([toRelease, toHide]).toEqual([[byPerson], []])
    // Then there is nothing to hide: it was told when it was sent.
    expect((await release([alone], false)).body).toEqual({ changed: 0, told: 0 })
  })
})

describe('to change what was sent', () => {
  beforeEach(() => database.query('update forms set allows_changes = true'))

  test('it can be done until the score is published, and not later, although it is hidden', async () => {
    const receipt = await sendAll()
    expect(receipt.canChange).toBe(true)
    const { number } = receipt
    expect(await change(number)).toBe(200)
    await mark(number, 'burn', { points: 1 })
    await release([number])
    expect(await change(number)).toBe(409)
    await release([number], false)
    expect(await change(number)).toBe(409)
  })

  test('it cannot be done if the score is told as soon as it is sent', async () => {
    await tellAtOnce()
    const receipt = await sendAll()
    expect(receipt.canChange).toBe(false)
    expect(await change(receipt.number)).toBe(409)
  })
})
