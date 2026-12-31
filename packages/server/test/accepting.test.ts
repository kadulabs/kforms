import type { AcceptedIn, Corrections, Draft } from '@kaduforms/api'
import { type Form, questionsOf } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { answers, quiz } from './lab.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

// To say that something that nobody had thought of is also right, for everybody that has answered it.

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

const send = async (sheet: string, version = 1) => {
  const response = await app.inject({
    url: '/api/forms/lab/submissions',
    method: 'POST',
    payload: { version, key: randomUUID(), answers: { ...answers, sheet } },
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
const accept = async (answer: string, isAccepted = true, question = 'sheet') => {
  const response = await ask('PUT', `/corrections/${question}/accepted`, { answer, isAccepted })
  expect(response.statusCode).toBe(200)
  return response.json<AcceptedIn>().changed
}
const read = async () => (await ask('GET', '/corrections?question=sheet')).json<Corrections>().current!.same!
const readDraft = async () => (await ask('GET', '/draft')).json<Draft>()
const waysIn = (form: Form) => {
  const question = questionsOf(form.pages).find(({ id }) => id === 'sheet')!
  return question.type === 'text' ? question.answerKey!.right! : []
}
const own = waysIn(quiz)
const readVersions = async () =>
  (
    await database.query<{ definition: Form; original: Form | null }>(
      'select definition, original from form_versions order by number',
    )
  ).rows
/** The draft as another version, with one more right answer if it is said. */
const publishAgain = async (way?: string) => {
  const { form, revision } = await readDraft()
  const next = {
    ...form,
    title: `${form.title} ${revision}`,
    pages: form.pages.map((page) => ({
      ...page,
      blocks: page.blocks.map((block) => ({
        ...block,
        questions: block.questions.map((question) =>
          question.id === 'sheet' && question.type === 'text' && way
            ? { ...question, answerKey: { right: [...question.answerKey!.right!, way] } }
            : question,
        ),
      })),
    })),
  }
  expect((await ask('PUT', '/draft', { form: next, revision })).statusCode).toBe(200)
  expect((await ask('POST', '/versions', { revision: revision + 1 })).statusCode).toBe(201)
}

test('it is right for all the ones that say it, and it says how many', async () => {
  await send('hoja de seguridad')
  await send(' Hoja de seguridad. ')
  await send('etiqueta')
  expect(await accept('hoja de seguridad')).toBe(2)
  const same = await read()
  expect(same.map(({ total, own: mark, isAccepted }) => [total, mark.verdict, isAccepted])).toEqual([
    [2, 'right', true],
    [1, 'wrong', undefined],
  ])
})

test('also for who answers later', async () => {
  await accept('hoja de seguridad')
  await send('hoja de seguridad')
  expect((await read())[0]).toMatchObject({ total: 1, own: { verdict: 'right' } })
})

test('it is also in what is being edited, with who has done it, and there is nothing to publish', async () => {
  const before = await readDraft()
  await accept('hoja de seguridad')
  const after = await readDraft()
  expect(waysIn(after.form)).toEqual([...own, 'hoja de seguridad'])
  expect(after.revision).toBe(before.revision + 1)
  const { rows } = await database.query(
    'select user_id = $1 as "isHer" from draft_authors where revision = $2',
    [owner, after.revision],
  )
  expect(rows).toContainEqual({ isHer: true })
  expect((await readVersions())[0]!.definition).toEqual(after.form)
})

test('what somebody else was editing is not lost', async () => {
  const { form, revision } = await readDraft()
  await accept('hoja de seguridad')
  const response = await ask('PUT', '/draft', { form: { ...form, title: 'Otro título' }, revision })
  expect(response.statusCode).toBe(409)
})

test('a version keeps how it was published, until it is again the same', async () => {
  await accept('hoja de seguridad')
  await accept('ficha técnica')
  const [changed] = await readVersions()
  expect(waysIn(changed!.definition)).toEqual([...own, 'hoja de seguridad', 'ficha técnica'])
  expect(waysIn(changed!.original!)).toEqual(own)
  await accept('hoja de seguridad', false)
  await accept('ficha técnica', false)
  expect(await readVersions()).toEqual([{ definition: quiz, original: null }])
  expect((await readDraft()).form).toEqual(quiz)
})

describe('with several versions', () => {
  test('it is right in all of them', async () => {
    await send('hoja de seguridad')
    await publishAgain()
    await send('hoja de seguridad', 2)
    expect(await accept('hoja de seguridad')).toBe(2)
    expect((await readVersions()).map(({ definition }) => waysIn(definition).at(-1))).toEqual([
      'hoja de seguridad',
      'hoja de seguridad',
    ])
  })

  test('it no longer is also in the ones that were published later with it', async () => {
    await accept('hoja de seguridad')
    await publishAgain()
    await send('hoja de seguridad', 2)
    expect((await read())[0]).toMatchObject({ isAccepted: true })
    expect(await accept('hoja de seguridad', false)).toBe(1)
    expect((await readVersions()).map(({ definition }) => waysIn(definition))).toEqual([own, own])
  })

  test('what was already right when it was published still is', async () => {
    await publishAgain('hoja de seguridad')
    await send('hoja de seguridad', 2)
    expect((await read())[0]).not.toHaveProperty('isAccepted')
    expect(await accept('hoja de seguridad', false)).toBe(0)
    expect((await read())[0]).toMatchObject({ own: { verdict: 'right' } })
  })
})

test('the points that a person has given do not change', async () => {
  const number = await send('hoja de seguridad')
  await send('hoja de seguridad')
  await ask('PATCH', `/submissions/${number}/marks/sheet`, { points: 0.5 })
  expect(await accept('hoja de seguridad')).toBe(1)
  expect((await read()).find(({ points }) => points === 0.5)).toMatchObject({ total: 1 })
})

test('what is already right, and what a person corrects, do not change', async () => {
  const before = [await readVersions(), await readDraft()]
  expect(await accept('FDS')).toBe(0)
  expect(await accept('Llamar', true, 'burn')).toBe(0)
  expect(await accept('Llamar', true, 'nothing')).toBe(0)
  expect([await readVersions(), await readDraft()]).toEqual(before)
})

test('who can only see the answers cannot do it, nor can anybody with the answers hidden', async () => {
  const other = await keepPerson(database, marcos)
  await database.query(
    `insert into form_members (form_id, user_id, role) select id, $1, 'viewer' from forms where slug = 'lab'`,
    [other],
  )
  const change = { answer: 'hoja de seguridad', isAccepted: true }
  expect((await ask('PUT', '/corrections/sheet/accepted', change, marcos)).statusCode).toBe(403)
  await database.query(`update form_members set role = 'editor'`)
  expect((await ask('PUT', '/corrections/sheet/accepted', change, marcos)).statusCode).toBe(200)
})
