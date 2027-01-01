import { type Form, newForm } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const form: Form = {
  ...newForm('Incidencias en las aulas'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'room', type: 'text', label: 'Aula' }] }],
    },
  ],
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
  await database.query('truncate users, forms, form_versions cascade')
  log = ''
  await publishForm(database, 'aulas', form, await keepPerson(database, ines))
})

const ask = async (
  method: 'GET' | 'PUT' | 'DELETE' | 'POST',
  url: string,
  account = ines,
  payload?: object,
) => {
  const headers = await headersOf(database, account, account === ines)
  const response = await app.inject({ method, url, headers, ...(payload && { payload }) })
  return { status: response.statusCode, body: response.json() }
}
const link = '/api/manage/forms/aulas/template'
const create = async () => (await ask('PUT', link)).body.code as string
const see = (code: string, account = marcos) => ask('GET', `/api/templates/${code}`, account)
const gone = { status: 404, body: { error: 'not_found' } }

describe('the link to copy a form', () => {
  test('is the same one until it is cancelled, and then there is another', async () => {
    expect((await ask('GET', '/api/manage/forms/aulas')).body).not.toHaveProperty('template')
    const [code, again] = await Promise.all([create(), create()])
    expect(code).toMatch(/^([2-9B-DF-HJKMNP-TV-Z]{4}-){2}[2-9B-DF-HJKMNP-TV-Z]{4}$/)
    expect(again).toBe(code)
    expect((await ask('GET', '/api/manage/forms/aulas')).body).toMatchObject({ template: code })

    expect(await ask('DELETE', link)).toEqual({ status: 200, body: {} })
    expect((await ask('GET', '/api/manage/forms/aulas')).body).not.toHaveProperty('template')
    expect(await see(code)).toEqual(gone)
    const next = await create()
    expect(next).not.toBe(code)
    expect(await see(code)).toEqual(gone)
    expect((await see(next)).status).toBe(200)
  })

  test('is only of who has created it, and of what is published', async () => {
    const { slug } = (await ask('POST', '/api/manage/forms', ines, { form: newForm('Sin publicar') })).body
    const draft = `/api/manage/forms/${slug}/template`
    expect(await ask('PUT', draft)).toEqual({ status: 409, body: { error: 'not_published' } })
    expect((await ask('PUT', link, marcos)).status).toBe(403)
    expect((await ask('DELETE', link, marcos)).status).toBe(403)

    // Who can see the submissions does not see it: it is for who decides who copies the form.
    await create()
    await database.query(
      `insert into form_members (form_id, user_id, role) select id, $1, 'viewer' from forms where slug = 'aulas'`,
      [await keepPerson(database, marcos)],
    )
    const [seen] = (await ask('GET', '/api/manage/forms', marcos)).body.forms
    expect(seen).toMatchObject({ slug: 'aulas', role: 'viewer' })
    expect(seen).not.toHaveProperty('template')
  })
})

describe('what there is in the link', () => {
  test('the form as it is published now, for who has signed in', async () => {
    const code = await create()
    expect(await see(code)).toEqual({ status: 200, body: { form, owner: ines.name, isDelivered: false } })
    await database.query('update forms set is_delivered = true')
    expect((await see(code)).body).toMatchObject({ isDelivered: true })
    expect((await see(code.toLowerCase())).status).toBe(200)
    expect((await app.inject(`/api/templates/${code}`)).statusCode).toBe(401)
    const { revision } = (await ask('GET', '/api/manage/forms/aulas/draft')).body
    const next = { ...form, title: 'Averías' }
    await ask('PUT', '/api/manage/forms/aulas/draft', ines, { form: next, revision })
    expect((await see(code)).body.form.title).toBe(form.title)
  })

  test('also if it is closed, but not if it is in the trash', async () => {
    const code = await create()
    await database.query('update forms set closed_at = now()')
    expect((await see(code)).status).toBe(200)
    await database.query('update forms set trashed_at = now()')
    expect(await see(code)).toEqual(gone)
    await database.query('update forms set trashed_at = null')
    expect((await see(code)).status).toBe(200)
  })

  test('its code is not written in the log', async () => {
    const code = await create()
    await see(code)
    await app.inject(`/template/${code}`)
    await app.inject(`/template/${code}/form`)
    expect(log).toContain('/api/templates/-')
    expect(log).toContain('/template/-/form')
    expect(log).not.toContain(code)
  })
})
