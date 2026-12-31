import type { FormSettings, Submission } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const form: Form = {
  ...newForm('Uso de los laboratorios'),
  summary: 'Una pregunta',
  description: 'Para repartir las horas del curso que viene.',
  audience: 'Quien da clase',
  contact: 'laboratorios@example.org',
  purpose: 'Repartir las horas.',
  retention: 'Hasta que acabe el curso.',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'hours', type: 'number', label: 'Horas' }] }],
    },
  ],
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
  await publishForm(database, 'labs', form, await keepPerson(database, ines))
})

/** Somebody that has signed in, or nobody. */
type Who = typeof ines | undefined
const as = async (who: Who) => (who ? { headers: await headersOf(database, who) } : {})
const set = async (payload: FormSettings, who = ines) => {
  const response = await app.inject({
    method: 'PATCH',
    url: '/api/manage/forms/labs',
    payload,
    ...(await as(who)),
  })
  return { status: response.statusCode, body: response.json() }
}
const open = async (who: Who) => (await app.inject({ url: '/api/forms/labs', ...(await as(who)) })).json()
const send = async (who: Who, change: Partial<Submission> = {}) => {
  const payload = { version: 1, key: randomUUID(), answers: { hours: 4 }, ...change }
  const request = { method: 'POST', url: '/api/forms/labs/submissions', payload } as const
  const response = await app.inject({ ...request, ...(await as(who)) })
  return { status: response.statusCode, body: response.json() }
}
const named = { isAnonymous: false }
const anonymous = { isAnonymous: true }
const refused = (status: number, error: string) => ({ status, body: { error } })
const read = async (path: string, who = ines) =>
  app.inject({ url: `/api/manage/forms/labs${path}`, ...(await as(who)) })
const table = async (query = '') => (await read(`/submissions${query}`)).json()

/** The names of who has sent each one, in the order of the table. */
const people = async (query: string) =>
  (await table(query)).submissions.map(({ person }: { person: { name: string } }) => person.name)

describe('a form that asks for the account', () => {
  beforeEach(async () => {
    await set({ needsAccount: true })
  })

  test('without it, what it is and who it is for, and not its questions', async () => {
    expect(await open(undefined)).toEqual({
      slug: 'labs',
      reason: 'not_signed_in',
      isAnonymous: false,
      language: 'es',
      title: form.title,
      description: form.description,
      audience: form.audience,
      contact: form.contact,
      purpose: form.purpose,
      retention: form.retention,
    })
    expect(await send(undefined, named)).toEqual(refused(401, 'not_signed_in'))
    expect(await table()).toMatchObject({ total: 0 })
  })

  test('with it, the form and what is kept of who answers', async () => {
    const { id } = (await database.query("select id from users where subject = 'ines'")).rows[0]
    expect(await open(ines)).toEqual({
      slug: 'labs',
      version: 1,
      form,
      respondent: { id, name: ines.name, email: ines.email, isAnonymous: false, isOnce: false },
    })
    expect((await send(marcos, named)).status).toBe(201)
    expect(await table()).toMatchObject({
      hasPeople: true,
      submissions: [{ person: { name: marcos.name, email: marcos.email }, texts: ['4'] }],
    })
  })

  test('another page cannot send it with the account of who is looking at it', async () => {
    const { headers } = (await as(marcos)) as { headers: Record<string, string> }
    const response = await app.inject({
      method: 'POST',
      url: '/api/forms/labs/submissions',
      headers: { ...headers, origin: 'https://other.example.org' },
      payload: { version: 1, key: randomUUID(), answers: {}, ...named },
    })
    expect([response.statusCode, response.json()]).toEqual([403, { error: 'other_origin' }])
  })

  test('what is sent before asking for the account has nobody', async () => {
    await set({ needsAccount: false })
    await send(marcos)
    await set({ needsAccount: true })
    await send(marcos, named)
    const { submissions } = await table()
    expect(submissions.map(({ person }: { person?: object }) => person !== undefined)).toEqual([true, false])
  })

  test('the settings are of its owner, apart from what is published', async () => {
    expect((await set({ needsAccount: false }, marcos)).status).toBe(403)
    expect((await set({ isOnce: true })).body).toMatchObject({
      needsAccount: true,
      isAnonymous: false,
      isOnce: true,
    })
    await publishForm(database, 'labs', { ...form, title: 'Laboratorios' })
    expect(await open(undefined)).toMatchObject({ reason: 'not_signed_in', title: 'Laboratorios' })
    await set({ needsAccount: false })
    expect(await open(undefined)).toMatchObject({ version: 2 })
    expect(await open(ines)).not.toHaveProperty('respondent')
  })

  test('closed, it says so also to who has not signed in', async () => {
    await set({ state: 'closed' })
    expect(await open(undefined)).toMatchObject({ reason: 'closed' })
    expect(await send(marcos, named)).toEqual(refused(410, 'closed'))
  })
})

describe('anonymous', () => {
  beforeEach(async () => {
    await set({ needsAccount: true, isAnonymous: true })
  })

  test('it says so, and nothing says who has sent each one', async () => {
    expect((await open(marcos)).respondent).toMatchObject({ isAnonymous: true })
    const { body } = await send(marcos, anonymous)
    expect(await table()).toMatchObject({ hasPeople: false, submissions: [{ number: body.number }] })
    for (const path of [
      '/submissions',
      `/submissions/${body.number}`,
      '/submissions.csv',
      '/submissions.json',
    ])
      expect((await read(path)).body, path).not.toContain('marcos')
    expect((await database.query('select person_id from submissions')).rows).toEqual([{ person_id: null }])
    expect((await database.query('select from respondents')).rowCount).toBe(0)
  })

  test('the name is not kept if the page had said that it would not be', async () => {
    await set({ isAnonymous: false })
    expect(await send(marcos, anonymous)).toEqual(refused(409, 'conditions_changed'))
    // Nor if it did not say anything, because it did not ask for the account.
    expect(await send(marcos)).toEqual(refused(409, 'conditions_changed'))
    expect(await table()).toMatchObject({ total: 0 })
    expect((await send(marcos, named)).status).toBe(201)
  })

  test('if it is decided later, the ones from before keep their name', async () => {
    await set({ isAnonymous: false })
    await send(marcos, named)
    await set({ isAnonymous: true })
    // To keep less than what was said is not a problem.
    expect((await send(ines, named)).status).toBe(201)
    const { hasPeople, submissions } = await table()
    expect(hasPeople).toBe(true)
    expect(submissions.map(({ person }: { person?: { name: string } }) => person?.name)).toEqual([
      undefined,
      marcos.name,
    ])
  })
})

describe('one from each person', () => {
  test.each([named, anonymous])('the second one is refused: %o', async (told) => {
    await set({ needsAccount: true, isOnce: true, ...told })
    const key = randomUUID()
    const first = await send(marcos, { ...told, key })
    expect(first.status).toBe(201)
    expect(await send(marcos, told)).toEqual(refused(409, 'already_answered'))
    // The same one again is not another one: its answer could have been lost.
    expect(await send(marcos, { ...told, key })).toEqual({ status: 200, body: first.body })
    expect(await open(marcos)).toMatchObject({ reason: 'already_answered', title: form.title })
    expect(await open(marcos)).not.toHaveProperty('form')
    expect(await open(ines)).toHaveProperty('form')
    expect((await send(ines, told)).status).toBe(201)
    expect(await table()).toMatchObject({ total: 2 })
  })

  test('two at the same time are only one', async () => {
    await set({ needsAccount: true, isOnce: true })
    const sent = await Promise.all([send(marcos, named), send(marcos, named), send(marcos, named)])
    expect(sent.map(({ status }) => status).toSorted()).toEqual([201, 409, 409])
    expect(await table()).toMatchObject({ total: 1 })
  })

  test('who had already answered with its name when it was decided, too', async () => {
    await set({ needsAccount: true })
    await send(marcos, named)
    await send(marcos, named)
    await set({ isOnce: true })
    expect(await send(marcos, named)).toEqual(refused(409, 'already_answered'))
    // And if it is decided again.
    await set({ isOnce: false })
    expect((await send(marcos, named)).status).toBe(201)
    await set({ isOnce: true })
    expect(await open(marcos)).toMatchObject({ reason: 'already_answered' })
  })

  test('it has no effect while anybody can answer', async () => {
    await set({ isOnce: true, isAnonymous: true })
    expect((await send(undefined)).status).toBe(201)
    expect((await send(undefined)).status).toBe(201)
  })

  test('what is not accepted does not count', async () => {
    await set({ needsAccount: true, isOnce: true })
    expect((await send(marcos, { ...named, answers: { hours: 'four' } })).status).toBe(422)
    expect((await send(marcos, named)).status).toBe(201)
  })
})

describe('who has sent each one', () => {
  beforeEach(async () => {
    await set({ needsAccount: true })
    await send(marcos, { ...named, answers: { hours: 2 } })
    await send(ines, { ...named, answers: { hours: 3 } })
  })

  test('it can be searched, and put in order', async () => {
    expect(await people('?search=vidal')).toEqual([marcos.name])
    expect(await people('?search=ines@example')).toEqual([ines.name])
    expect(await people('?sort=personName')).toEqual([ines.name, marcos.name])
    expect(await people('?sort=personEmail&order=desc')).toEqual([marcos.name, ines.name])
  })

  test('in one of them, and in what is downloaded', async () => {
    const [{ number }] = (await table('?search=vidal')).submissions
    const person = { name: marcos.name, email: marcos.email }
    expect((await read(`/submissions/${number}`)).json()).toMatchObject({ person })
    expect((await read('/submissions.json?search=vidal')).json().submissions).toMatchObject([{ person }])
    const lines = (await read('/submissions.csv?search=vidal')).body.split('\r\n')
    expect(lines[0]).toBe('\uFEFFNúmero,Fecha,Enviado por,Correo de la cuenta,Horas')
    expect(lines[1]).toMatch(/^[^,]+,[^,]+,Marcos Vidal,marcos@example\.org,2$/)
    expect((await read('/submissions.xlsx')).statusCode).toBe(200)
  })

  test('a name cannot be a formula either', async () => {
    await send({ ...marcos, name: '=1+1' }, { ...named, answers: {} })
    expect((await read('/submissions.csv')).body).toContain(`,'=1+1,`)
  })
})
