import type { FormSettings } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { finishOverdue } from '../src/attempts.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp, pretendEmail } from './start-app.ts'

const formOf = (label: string): Form => ({
  ...newForm('Examen'),
  description: 'Una parte del primer tema.',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'what', type: 'text', label, required: true },
            { id: 'many', type: 'number', label: '¿Cuántos?', required: false },
          ],
        },
      ],
    },
  ],
})

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let log = ''

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { email: pretendEmail, log: { write: (line) => void (log += line) } })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'exam', formOf('¿Qué es?'), await keepPerson(database, ines))
  await set({ timeLimit: 30 })
  log = ''
})

type Account = typeof marcos
const ask = async (
  url: string,
  {
    account = undefined as Account | undefined,
    method = 'GET',
    payload = undefined as object | undefined,
  } = {},
) => {
  const response = await app.inject({
    url,
    method: method as 'GET',
    ...(account && { headers: await headersOf(database, account) }),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.json() }
}
const set = async (payload: FormSettings) => {
  const { status, body } = await ask('/api/manage/forms/exam', { account: ines, method: 'PATCH', payload })
  expect(status).toBe(200)
  return body
}
const open = (account?: Account) => ask('/api/forms/exam', { account })
const tryToStart = (account?: Account, isAnonymous?: boolean) =>
  ask('/api/forms/exam/attempts', { account, method: 'POST', payload: { isAnonymous } })
const start = async (account?: Account, isAnonymous = false) => {
  const { status, body } = await tryToStart(account, isAnonymous)
  expect(status).toBe(200)
  return body
}
const read = (id: string, account?: Account) => ask(`/api/attempts/${id}`, { account })
const save = (id: string, answers: object, account?: Account) =>
  ask(`/api/attempts/${id}`, { account, method: 'PUT', payload: { answers } })
const finish = (id: string, answers: object, account?: Account) =>
  ask(`/api/attempts/${id}/finish`, { account, method: 'POST', payload: { answers } })
const received = async () =>
  (await ask('/api/manage/forms/exam/submissions.json', { account: ines })).body.submissions as object[]
const refused = (status: number, error: string) => ({ status, body: { error } })

/** As if it had begun before. */
const goBack = (seconds: number) =>
  database.query(`update attempts set started_at = started_at - $1 * interval '1 second'`, [seconds])
const sweep = () =>
  finishOverdue({ database, sendsEmail: true }, (error) => {
    throw error
  })

describe('before beginning', () => {
  test('the questions are not told, only how much time there is', async () => {
    const { status, body } = await open()
    expect(status).toBe(200)
    expect(body).toEqual({
      slug: 'exam',
      language: 'es',
      title: 'Examen',
      description: 'Una parte del primer tema.',
      minutes: 30,
      available: 30,
    })
  })

  test('there is less if the form is closed before that', async () => {
    const closesAt = new Date(Date.now() + 10.5 * 60_000).toISOString()
    await set({ closesAt })
    expect((await open()).body).toMatchObject({ minutes: 30, available: 10, closesAt })
    expect((await start()).secondsLeft).toBeCloseTo(630, -1)
  })

  test('nothing can be sent without beginning', async () => {
    const payload = { version: 1, key: crypto.randomUUID(), answers: { what: 'Eso' } }
    expect(await ask('/api/forms/exam/submissions', { method: 'POST', payload })).toEqual(
      refused(409, 'not_started'),
    )
  })

  test('to begin asks for the same as to answer', async () => {
    await set({ needsAccount: true })
    expect(await tryToStart()).toEqual(refused(401, 'not_signed_in'))
    // It had not been told that its name is kept.
    expect(await tryToStart(marcos)).toEqual(refused(409, 'conditions_changed'))
    await set({ isLimited: true })
    expect(await tryToStart(marcos, false)).toEqual(refused(403, 'not_allowed'))
    await set({ state: 'closed' })
    expect(await tryToStart(marcos, false)).toEqual(refused(410, 'closed'))
    await set({ state: 'open', needsAccount: false, timeLimit: null })
    expect(await tryToStart()).toEqual(refused(409, 'conditions_changed'))
    expect(await ask('/api/forms/other/attempts', { method: 'POST', payload: {} })).toEqual(
      refused(404, 'not_found'),
    )
  })

  test('the time is between a minute and a day', async () => {
    for (const timeLimit of [-1, 1441, 1.5]) {
      const payload = { timeLimit }
      const { status } = await ask('/api/manage/forms/exam', { account: ines, method: 'PATCH', payload })
      expect(status).toBe(400)
    }
    expect(await set({ timeLimit: null })).not.toHaveProperty('timeLimit')
    expect((await open()).body).toHaveProperty('form')
  })
})

describe('while there is time', () => {
  test('what is written is kept, and nobody else sees it', async () => {
    const { id, slug, version, minutes, secondsLeft, answers, form } = await start()
    expect({ slug, version, minutes, answers }).toEqual({
      slug: 'exam',
      version: 1,
      minutes: 30,
      answers: {},
    })
    expect(form.pages[0].blocks[0].questions[0].label).toBe('¿Qué es?')
    expect(secondsLeft).toBeCloseTo(1800, -1)
    await goBack(300)
    // Half done, and as it is written.
    const saved = await save(id, { what: 'Una', many: '3,' })
    expect(saved.body.secondsLeft).toBeCloseTo(1500, -1)
    expect((await read(id)).body).toMatchObject({ id, answers: { what: 'Una', many: '3,' } })
    expect(await received()).toEqual([])
    expect((await ask('/api/manage/forms/exam', { account: ines })).body.submissions).toBe(0)
  })

  test('all has to be right to send it, and it is sent once', async () => {
    const { id } = await start()
    expect(await finish(id, { many: 3 })).toEqual(refused(422, 'invalid_answers'))
    const { status, body } = await finish(id, { what: ' Eso ', many: 3 })
    expect(status).toBe(200)
    expect(body).toMatchObject({ slug: 'exam', answers: { what: 'Eso', many: 3 } })
    expect(body.receipt).toMatchObject({ number: expect.any(String), isNamed: false, canChange: false })
    expect(body.receipt).not.toHaveProperty('isTimeOver')
    expect((await finish(id, { what: 'Otra cosa' })).body).toEqual(body)
    expect((await read(id)).body).toEqual(body)
    expect(await save(id, {})).toEqual(refused(410, 'time_over'))
    expect(await received()).toMatchObject([{ number: body.receipt.number, answers: { what: 'Eso' } }])
  })

  test('two at the same time are one', async () => {
    const { id } = await start()
    const all = await Promise.all([1, 2, 3].map(() => finish(id, { what: 'Eso' })))
    expect(new Set(all.map(({ body }) => body.receipt.number)).size).toBe(1)
    expect(await received()).toHaveLength(1)
  })

  test('who has begun keeps its minutes, and the version that it was reading', async () => {
    const { id } = await start()
    await set({ timeLimit: 10 })
    await publishForm(database, 'exam', formOf('¿Qué no es?'))
    const { body } = await read(id)
    expect(body).toMatchObject({ minutes: 30, version: 1 })
    expect((await start()).minutes).toBe(10)
    expect((await finish(id, { what: 'Eso' })).status).toBe(200)
    // Also if there is no longer any limit.
    const other = await start()
    await set({ timeLimit: null })
    expect((await finish(other.id, { what: 'Eso' })).status).toBe(200)
  })

  test('what has not been begun does not exist', async () => {
    const id = crypto.randomUUID()
    for (const each of [read(id), save(id, {}), finish(id, {})])
      expect(await each).toEqual(refused(404, 'not_found'))
    expect((await read('1')).status).toBe(400)
  })

  test('its identifier is not written in the log', async () => {
    const { id } = await start()
    await save(id, { what: 'Eso' })
    expect(log).toContain('/api/attempts/-')
    expect(log).not.toContain(id)
  })
})

describe('who begins with its account', () => {
  beforeEach(() => set({ needsAccount: true }))

  test('goes on in another browser, with the time that was left', async () => {
    const { id, respondent } = await start(marcos)
    expect(respondent).toMatchObject({ name: 'Marcos Vidal', isAnonymous: false })
    await save(id, { what: 'Una' }, marcos)
    await goBack(300)
    expect((await open(marcos)).body).toMatchObject({ attempt: id })
    const again = await start(marcos)
    expect(again).toMatchObject({ id, answers: { what: 'Una' } })
    expect(again.secondsLeft).toBeCloseTo(1500, -1)
  })

  test('is the only one that can read it, before and after sending it', async () => {
    const { id } = await start(marcos)
    const isOnlyOwn = async () => {
      for (const each of [read(id), save(id, {}), finish(id, {})])
        expect(await each).toEqual(refused(401, 'not_signed_in'))
      expect(await read(id, ines)).toEqual(refused(404, 'not_found'))
      expect(await finish(id, {}, ines)).toEqual(refused(404, 'not_found'))
    }
    await isOnlyOwn()
    expect((await finish(id, { what: 'Eso' }, marcos)).body.receipt).toMatchObject({
      isNamed: true,
      canChange: false,
    })
    await isOnlyOwn()
    expect(await received()).toMatchObject([{ person: { name: 'Marcos Vidal' } }])
  })

  test('can begin another one after sending it, if it does not take only one', async () => {
    const { id } = await start(marcos)
    await finish(id, { what: 'Eso' }, marcos)
    expect((await open(marcos)).body).not.toHaveProperty('attempt')
    expect((await start(marcos)).id).not.toBe(id)
  })

  test('cannot begin again if it takes only one', async () => {
    await set({ isOnce: true })
    const { id } = await start(marcos)
    expect((await start(marcos)).id).toBe(id)
    const { number } = (await finish(id, { what: 'Eso' }, marcos)).body.receipt
    expect(await tryToStart(marcos, false)).toEqual(refused(409, 'already_answered'))
    expect((await open(marcos)).body).toMatchObject({ reason: 'already_answered', own: { number } })
  })

  test('if it had begun another one just while the first one was being sent, the second one is not kept', async () => {
    await set({ isOnce: true })
    const { id } = await start(marcos)
    await finish(id, { what: 'Eso' }, marcos)
    const second = crypto.randomUUID()
    await database.query(
      `insert into attempts (id, form_id, version, minutes, person_id)
      select $1, form_id, version, 30, person_id from submissions`,
      [second],
    )
    expect(await finish(second, { what: 'Otra cosa' }, marcos)).toEqual(refused(409, 'already_answered'))
    expect(await read(second, marcos)).toEqual(refused(404, 'not_found'))
    expect(await received()).toHaveLength(1)
  })

  test('receives a copy, if there is one', async () => {
    await set({ sendsCopy: true })
    const { id } = await start(marcos)
    expect((await finish(id, { what: 'Eso' }, marcos)).body.receipt.copyTo).toBe('marcos@example.org')
    expect((await database.query('select from copies')).rowCount).toBe(1)
  })

  test('cannot change it later', async () => {
    await set({ allowsChanges: true })
    const { id } = await start(marcos)
    const { receipt } = (await finish(id, { what: 'Eso' }, marcos)).body
    expect(receipt.canChange).toBe(false)
    expect((await ask(`/api/submissions/${receipt.number}`, { account: marcos })).body.changes).toBe('never')
  })
})

describe('without its name', () => {
  beforeEach(() => set({ needsAccount: true, isAnonymous: true }))

  test('it is not kept whose it is, and it goes on where it was begun', async () => {
    const { id, respondent } = await start(marcos)
    expect(respondent).toMatchObject({ isAnonymous: true })
    expect((await database.query('select person_id from attempts')).rows).toEqual([{ person_id: null }])
    expect((await open(marcos)).body).not.toHaveProperty('attempt')
    expect((await read(id, marcos)).status).toBe(200)
    await finish(id, { what: 'Eso' }, marcos)
    expect(await received()).toHaveLength(1)
    expect((await received())[0]).not.toHaveProperty('person')
  })

  test('with only one, it has already answered when it begins', async () => {
    await set({ isOnce: true })
    const { id } = await start(marcos)
    expect(await tryToStart(marcos)).toEqual(refused(409, 'already_answered'))
    expect((await open(marcos)).body).toMatchObject({
      reason: 'already_answered',
      isMaybeRunning: true,
      personId: expect.any(String),
    })
    expect((await finish(id, { what: 'Eso' }, marcos)).status).toBe(200)
    expect(await tryToStart(marcos)).toEqual(refused(409, 'already_answered'))
  })
})

describe('when the time is over', () => {
  test('a scale that is half done is not lost', async () => {
    const form = formOf('¿Qué es?')
    const items = ['a', 'b'].map((id) => ({ id, label: id }))
    form.pages[0]!.blocks[0]!.questions = [
      { id: 'talk', type: 'matrix', label: 'La charla', required: true, rows: items, options: items },
    ]
    await publishForm(database, 'exam', form)
    const { id } = await start()
    expect((await finish(id, { talk: { a: 'b' } })).status).toBe(422)
    await goBack(1799)
    expect((await finish(id, { talk: { a: 'b' } })).body.answers).toEqual({ talk: { a: 'b' } })
  })

  test('what there is in the page is sent, also if something is missing', async () => {
    const { id } = await start()
    await goBack(1799)
    const { status, body } = await finish(id, { many: 3, other: 'x' })
    expect(status).toBe(200)
    expect(body.answers).toEqual({ many: 3 })
    expect(body.receipt).toMatchObject({ isTimeOver: true })
    expect(await received()).toMatchObject([{ isTimeOver: true, answers: { many: 3 } }])
    const { number } = body.receipt
    const managed = await ask(`/api/manage/forms/exam/submissions/${number}`, { account: ines })
    expect(managed.body).toMatchObject({ isTimeOver: true })
    const { startedAt, submittedAt } = managed.body
    expect(Math.round((Date.parse(submittedAt) - Date.parse(startedAt)) / 1000)).toBeCloseTo(1799, -1)
  })

  test('what was written in the last moment has a while to arrive', async () => {
    const { id } = await start()
    await goBack(1820)
    const saved = await save(id, { what: 'Eso' })
    expect(saved.status).toBe(200)
    expect(saved.body.secondsLeft).toBeLessThan(0)
    await sweep()
    expect(await received()).toEqual([])
    await goBack(11)
    expect(await save(id, { what: 'Otra cosa' })).toEqual(refused(410, 'time_over'))
    // Too late: it is what was kept.
    expect((await finish(id, { what: 'Otra cosa' })).body.answers).toEqual({ what: 'Eso' })
  })

  test('it is sent although nobody asks for it, with the time when it was over', async () => {
    const [first, second, third] = [await start(), await start(), await start()]
    await save(first.id, { what: 'Eso', many: '3,' })
    await goBack(7200)
    await database.query('update attempts set started_at = now() where id = $1', [third.id])
    await sweep()
    expect((await read(third.id)).body).toHaveProperty('secondsLeft')
    const { answers, receipt } = (await read(first.id)).body
    expect(answers).toEqual({ what: 'Eso' })
    expect(receipt.isTimeOver).toBe(true)
    // It ended an hour and a half ago.
    expect((Date.now() - Date.parse(receipt.submittedAt)) / 60_000).toBeCloseTo(90, 0)
    // Also a blank one.
    expect((await read(second.id)).body.answers).toEqual({})
    expect(await received()).toHaveLength(2)
  })

  test('to close the form ends all of them, with what each one had', async () => {
    const { id } = await start()
    await save(id, { what: 'Eso' })
    await set({ state: 'closed' })
    expect((await read(id)).body.secondsLeft).toBeLessThanOrEqual(0)
    expect((await finish(id, { what: 'Eso mismo' })).body).toMatchObject({
      answers: { what: 'Eso mismo' },
      receipt: { isTimeOver: true },
    })
  })

  test('one that fails does not stop the others', async () => {
    const [first, second] = [await start(), await start()]
    await goBack(7200)
    await database.query(`update attempts set started_at = started_at - interval '1 minute' where id = $1`, [
      first.id,
    ])
    const isWrong = `alter table submissions add constraint wrong check (key <> '${first.id}')`
    await database.query(isWrong)
    const problems: unknown[] = []
    await finishOverdue({ database, sendsEmail: false }, (error) => problems.push(error))
    await database.query('alter table submissions drop constraint wrong')
    expect(problems).toHaveLength(1)
    expect((await read(second.id)).body).toHaveProperty('receipt')
    expect((await read(first.id)).body).toHaveProperty('secondsLeft')
  })
})
