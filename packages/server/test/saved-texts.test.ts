import { mostSavedTexts, type SavedTexts } from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

// What who reviews a form writes again and again. Inés has created it, and Marcos only sees what arrives.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Ayudas',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'what', type: 'text', label: 'Qué necesitas' }] }],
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
  await publishForm(database, 'ayudas', form, await keepPerson(database, ines))
  await keepPerson(database, marcos)
  const members = '/api/manage/forms/ayudas/members'
  await app.inject({
    method: 'POST',
    url: members,
    headers: await headersOf(database, ines),
    payload: { email: marcos.email, role: 'viewer' },
  })
})

const url = '/api/manage/forms/ayudas/texts'
const ask = async (account: typeof ines, method: 'GET' | 'PUT' | 'DELETE', payload?: object, id?: string) => {
  const response = await app.inject({
    method,
    url: id ? `${url}/${id}` : url,
    headers: await headersOf(database, account),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.json() as SavedTexts & { error?: string } }
}
const save = (account: typeof ines, name: string, text: string) => ask(account, 'PUT', { name, text })

test('a text is for all the ones who review the form, by name', async () => {
  expect(await ask(ines, 'GET')).toEqual({ status: 200, body: { texts: [] } })
  await save(ines, ' Falta un papel ', ' Nos falta el certificado.\n\nGracias. ')
  const { status, body } = await save(marcos, 'cita previa', 'Ven el martes.')
  expect(status).toBe(200)
  expect(body.texts).toEqual([
    { id: expect.any(String), name: 'cita previa', text: 'Ven el martes.', isYours: true },
    { id: expect.any(String), name: 'Falta un papel', text: 'Nos falta el certificado.\n\nGracias.' },
  ])
  // Who can edit the form can change all of them.
  expect((await ask(ines, 'GET')).body.texts.map(({ isYours }) => isYours)).toEqual([true, true])
  expect((await ask(lorena, 'GET')).status).toBe(403)
})

test('one with the same name is changed, if it is of who writes it', async () => {
  await save(marcos, 'Cita', 'Ven el martes.')
  const again = await save(marcos, 'CITA', 'Ven el jueves.')
  expect(again.body.texts).toMatchObject([{ name: 'CITA', text: 'Ven el jueves.' }])
  expect((await save(ines, 'Cita', 'Ven el viernes.')).body.texts).toMatchObject([
    { text: 'Ven el viernes.' },
  ])
  // It is of Inés now.
  expect(await save(marcos, 'Cita', 'Ven el martes.')).toMatchObject({
    status: 409,
    body: { error: 'taken' },
  })
})

test('it is removed by who wrote it, or by who can edit the form', async () => {
  await save(ines, 'Uno', 'Hola.')
  const { id } = (await save(marcos, 'Otro', 'Hola.')).body.texts[0]!
  const one = (await ask(ines, 'GET')).body.texts.find(({ name }) => name === 'Uno')!
  expect((await ask(marcos, 'DELETE', undefined, one.id)).status).toBe(404)
  expect((await ask(marcos, 'DELETE', undefined, id)).body.texts).toMatchObject([{ name: 'Uno' }])
  expect((await ask(ines, 'DELETE', undefined, one.id)).body.texts).toEqual([])
  expect((await ask(ines, 'DELETE', undefined, randomUUID())).status).toBe(404)
})

test('there are not too many, nor blank ones', async () => {
  expect((await save(ines, ' ', 'Hola.')).status).toBe(400)
  expect((await save(ines, 'Uno', ' \n ')).status).toBe(400)
  await database.query(
    `insert into saved_texts (form_id, name, text) select forms.id, 'Número ' || n, 'Hola.' from forms, generate_series(1, $1::integer) n`,
    [mostSavedTexts],
  )
  expect(await save(ines, 'Otro más', 'Hola.')).toMatchObject({ status: 409, body: { error: 'too_many' } })
  expect((await save(ines, 'Número 7', 'Adiós.')).status).toBe(200)
})
