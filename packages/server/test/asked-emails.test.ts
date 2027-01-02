import { type Form, newForm, newQuestion } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { forgetAsked, leftToday, takeEmails } from '../src/asked-emails.ts'
import { type Database, inTransaction, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, pretendEmail, startApp } from './start-app.ts'

// Nobody can write to more people than that in a day, whatever it does with the forms.

const form: Form = newForm('Jornadas de ciencia')
form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'name', label: 'Nombre' }]
const most = 3

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let personId = ''

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { email: pretendEmail, invitationsPerDay: most })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions, mailings, invitees cascade')
  personId = await keepPerson(database, ines)
  await publishForm(database, 'fair', form, personId)
})

const ask = async (method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, payload?: object) => {
  const url = `/api/manage/${path}`
  const response = await app.inject({
    method,
    url,
    headers: await headersOf(database, ines),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.body === '' ? undefined : response.json() }
}
const invite = async (slug: string, ...emails: string[]) =>
  (await ask('POST', `forms/${slug}/invitations`, { subject: 'Ven', message: '', emails })).status
/** To one person, by hand, or to another one what was for the first one. */
const write = (email: string, number?: string, changedAt?: string) =>
  ask(number ? 'PUT' : 'POST', `forms/fair/deliveries${number ? `/${number}` : ''}`, {
    email,
    answers: { name: 'Ana' },
    isTold: true,
    ...(changedAt && { changedAt }),
  })
const left = () => leftToday(database, { personId, most })

test('to remove the form does not give them back', async () => {
  expect(await invite('fair', 'a@example.org', 'b@example.org')).toBe(200)
  expect(await left()).toBe(1)
  const { body } = await ask('DELETE', 'forms/fair')
  expect((await ask('DELETE', `trash/${body.id}`)).status).toBeLessThan(300)
  expect(await left()).toBe(1)
  await publishForm(database, 'fair-2', form, personId)
  expect(await invite('fair-2', 'a@example.org', 'b@example.org')).toBe(409)
  expect(await invite('fair-2', 'a@example.org')).toBe(200)
})

test('to take somebody out and invite it again is another one, and to invite who is there is not', async () => {
  await invite('fair', 'a@example.org')
  expect(await invite('fair', 'a@example.org')).toBe(200)
  expect(await left()).toBe(2)
  const again = async () => {
    const { body } = await ask('GET', 'forms/fair/invitations')
    await ask('DELETE', `forms/fair/invitations/${body.invitees[0].id}`)
    return invite('fair', 'a@example.org')
  }
  expect(await again()).toBe(200)
  expect(await again()).toBe(200)
  expect(await left()).toBe(0)
  expect(await again()).toBe(409)
})

test('each time that what was written for somebody is given to another one, it is another one', async () => {
  await database.query('update forms set is_delivered = true')
  const { number } = (await write('a@example.org')).body
  const change = async (email: string) => {
    const { body } = await ask('GET', `forms/fair/submissions/${number}`)
    return write(email, number, body.changedAt)
  }
  expect((await change('b@example.org')).status).toBe(200)
  expect((await change('c@example.org')).status).toBe(200)
  expect(await change('d@example.org')).toEqual({ status: 422, body: { error: 'too_many' } })
  // Nothing of it has been kept.
  const { rows } = await database.query('select delivered_to from submissions')
  expect(rows).toEqual([{ delivered_to: 'c@example.org' }])
})

test('two at the same time cannot be more than what there is, and to say who can enter is apart', async () => {
  const other = await keepPerson(database, marcos)
  const take = (id: string, isAccess = false) =>
    inTransaction(database, (connection) => takeEmails(connection, 2, { personId: id, isAccess, most }))
  expect((await Promise.all([take(personId), take(personId), take(personId)])).toSorted()).toEqual([
    false,
    false,
    true,
  ])
  expect([await take(personId, true), await take(other)]).toEqual([true, true])
  await forgetAsked(database)
  expect(await left()).toBe(1)
  await database.query("update asked_emails set asked_at = asked_at - interval '25 hours'")
  expect(await left()).toBe(3)
  await forgetAsked(database)
  expect((await database.query('select from asked_emails')).rowCount).toBe(0)
})
