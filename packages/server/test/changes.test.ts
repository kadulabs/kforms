import type { FormSettings } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { sendCopies } from '../src/copies.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { createLimit } from '../src/limits.ts'
import { sendNotices } from '../src/notices.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, publicUrl, startApp, pretendEmail } from './start-app.ts'

const formOf = (label: string, required = false): Form => ({
  ...newForm('Salida'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'what', type: 'text', label, required }] }],
    },
  ],
})

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let sent: Message[] = []
const sender = () => ({
  database,
  email: { send: async (message: Message) => void sent.push(message) },
  institution: 'Universidad de Ejemplo',
  publicUrl,
  timeZone: 'Europe/Madrid',
})

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { email: pretendEmail })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'trip', formOf('Destino'), await keepPerson(database, ines))
  await set({ needsAccount: true, allowsChanges: true })
  sent = []
})

type Account = typeof marcos
const ask = async (
  url: string,
  { account = marcos, method = 'GET', payload = undefined as object | undefined, from = app } = {},
) => {
  const response = await from.inject({
    url,
    method: method as 'GET',
    headers: await headersOf(database, account),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.json() }
}
const set = async (payload: FormSettings) => {
  const { status, body } = await ask('/api/manage/forms/trip', { account: ines, method: 'PATCH', payload })
  expect(status).toBe(200)
  return body
}
const send = async (what: string, account: Account = marcos, isAnonymous = false) => {
  const payload = { version: 1, key: randomUUID(), answers: { what }, isAnonymous }
  const { status, body } = await ask('/api/forms/trip/submissions', { account, method: 'POST', payload })
  expect(status).toBe(201)
  return body as { number: string; submittedAt: string; canChange: boolean }
}
const change = (number: string, what?: string, { version = 1, account = marcos, from = app } = {}) =>
  ask(`/api/submissions/${number}`, {
    account,
    method: 'PUT',
    payload: { version, answers: what === undefined ? {} : { what } },
    from,
  })
const own = async (number: string) => (await ask(`/api/submissions/${number}`)).body
const table = async (query = '') =>
  (await ask(`/api/manage/forms/trip/submissions${query}`, { account: ines })).body
const refused = (status: number, error: string) => ({ status, body: { error } })

describe('to change what has been sent', () => {
  test('its number and its date are the same ones, and what it says is the last thing', async () => {
    const { number, submittedAt, canChange } = await send('Soria')
    expect(canChange).toBe(true)
    expect(await own(number)).toMatchObject({ changes: 'open' })
    expect(await own(number)).not.toHaveProperty('changedAt')
    expect(await change(number, ' Teruel ')).toEqual({ status: 200, body: {} })
    expect(await own(number)).toMatchObject({
      number,
      submittedAt,
      changedAt: expect.any(String),
      answers: { what: 'Teruel' },
    })
    expect(await table()).toMatchObject({
      total: 1,
      hasChanges: true,
      submissions: [{ number, texts: ['Teruel'] }],
    })
  })

  test('to send the same thing is not to change it', async () => {
    const { number } = await send('Soria')
    await change(number, 'Soria')
    expect(await own(number)).not.toHaveProperty('changedAt')
    await change(number, 'Teruel')
    const { changedAt } = await own(number)
    expect((await change(number, 'Teruel')).status).toBe(200)
    expect((await own(number)).changedAt).toBe(changedAt)
  })

  test('it is with what the form asks now', async () => {
    const { number, submittedAt } = await send('Soria')
    const before = (await ask(`/api/submissions/${number}/change`)).body
    expect(before).toMatchObject({ slug: 'trip', number, submittedAt, version: 1, isNewVersion: false })
    await publishForm(database, 'trip', formOf('¿A dónde vas?', true))
    const { status, body } = await ask(`/api/submissions/${number}/change`)
    expect([status, body.version, body.isNewVersion, body.answers]).toEqual([200, 2, true, { what: 'Soria' }])
    expect(body.form.pages[0].blocks[0].questions[0].label).toBe('¿A dónde vas?')
    expect(await change(number, undefined, { version: 2 })).toEqual(refused(422, 'invalid_answers'))
    // The version that somebody had open is still good, as when it is sent for the first time.
    expect((await change(number, undefined, { version: 1 })).status).toBe(200)
    expect((await change(number, 'Teruel', { version: 2 })).status).toBe(200)
    expect((await own(number)).form.pages[0].blocks[0].questions[0].label).toBe('¿A dónde vas?')
    expect(await change(number, 'Teruel', { version: 9 })).toEqual(refused(404, 'not_found'))
  })

  test('also with one from each person', async () => {
    await set({ isOnce: true })
    const { number } = await send('Soria')
    expect((await ask('/api/forms/trip')).body.own).toMatchObject({ number, canChange: true })
    expect((await change(number, 'Teruel')).status).toBe(200)
  })
})

/** Nor what is needed to change it is given. */
const isRefused = async (number: string, status: number, error: string, changes: string) => {
  expect(await ask(`/api/submissions/${number}/change`)).toEqual(refused(status, error))
  expect(await change(number, 'Teruel')).toEqual(refused(status, error))
  expect(await own(number)).toMatchObject({ changes, answers: { what: 'Soria' } })
}

describe('it cannot be changed', () => {
  test('if its owner has not said that it can', async () => {
    expect(await set({ allowsChanges: false })).toMatchObject({ allowsChanges: false })
    const { number, canChange } = await send('Soria')
    expect(canChange).toBe(false)
    await isRefused(number, 409, 'not_changeable', 'never')
  })

  test('when the form is closed, by hand or on its date', async () => {
    const { number } = await send('Soria')
    const closesAt = new Date(Date.now() + 60_000).toISOString()
    await set({ closesAt })
    expect(await own(number)).toMatchObject({ changes: 'open', closesAt })
    await database.query("update forms set closes_at = now() - interval '1 second'")
    await isRefused(number, 410, 'closed', 'over')
    await set({ closesAt: null, state: 'closed' })
    await isRefused(number, 410, 'closed', 'over')
  })

  test('by who is no longer in the list', async () => {
    const { number } = await send('Soria')
    await set({ isLimited: true })
    await isRefused(number, 410, 'closed', 'over')
    const payload = { emails: [marcos.email] }
    await ask('/api/manage/forms/trip/allowlist', { account: ines, method: 'POST', payload })
    expect((await change(number, 'Teruel')).status).toBe(200)
  })

  test('since the form is anonymous, or does not ask for the account', async () => {
    const { number } = await send('Soria')
    expect(await set({ isAnonymous: true })).toMatchObject({ allowsChanges: true })
    await isRefused(number, 409, 'not_changeable', 'never')
    await set({ isAnonymous: false, needsAccount: false })
    await isRefused(number, 409, 'not_changeable', 'never')
  })

  test('by another person, also if it manages the form, nor without signing in', async () => {
    const { number } = await send('Soria')
    expect(await change(number, 'Teruel', { account: ines })).toEqual(refused(404, 'not_found'))
    expect((await ask(`/api/submissions/${number}/change`, { account: ines })).status).toBe(404)
    const payload = { version: 1, answers: { what: 'Teruel' } }
    const response = await app.inject({ method: 'PUT', url: `/api/submissions/${number}`, payload })
    expect(response.statusCode).toBe(401)
    expect((await own(number)).answers).toEqual({ what: 'Soria' })
  })

  test('without stopping', async () => {
    const { number } = await send('Soria')
    const limited = startApp(database, {
      limits: { network: createLimit(1, 600), form: createLimit(9, 600) },
    })
    expect((await change(number, 'Teruel', { from: limited })).status).toBe(200)
    expect(await change(number, 'Soria', { from: limited })).toEqual(refused(429, 'too_many_requests'))
    await limited.close()
  })
})

describe('who manages the form', () => {
  test('sees which ones have changed, and can have them first', async () => {
    expect(await table()).toMatchObject({ hasChanges: false })
    const [first, second] = [await send('Soria'), await send('Lugo', ines)]
    expect((await table()).submissions[1]).not.toHaveProperty('changedAt')
    await change(first.number, 'Teruel')
    const numbers = async (query: string) =>
      (await table(query)).submissions.map(({ number }: { number: string }) => number)
    expect(await numbers('')).toEqual([second.number, first.number])
    expect(await numbers('?sort=changedAt')).toEqual([first.number, second.number])
    const { body } = await ask(`/api/manage/forms/trip/submissions/${first.number}`, { account: ines })
    expect(body.changedAt).toBe((await own(first.number)).changedAt)
  })

  test('downloads when each one was changed', async () => {
    const { number } = await send('Soria')
    const download = async (extension: string) => {
      const url = `/api/manage/forms/trip/submissions.${extension}?timeZone=UTC`
      return (await app.inject({ url, headers: await headersOf(database, ines) })).body
    }
    expect(await download('csv')).toContain('Número,Fecha,Enviado por')
    expect(JSON.parse(await download('json')).submissions[0]).not.toHaveProperty('changedAt')
    await change(number, 'Teruel')
    await database.query(
      "update submissions set submitted_at = '2027-01-29T13:05Z', changed_at = '2027-01-30T08:00Z'",
    )
    const csv = await download('csv')
    expect(csv).toContain('Número,Fecha,Cambiada,Enviado por')
    expect(csv).toContain(`${number},2027-01-29 13:05:00,2027-01-30 08:00:00,Marcos Vidal`)
    expect(JSON.parse(await download('json')).submissions[0].changedAt).toBe('2027-01-30T08:00:00.000Z')
  })

  test('receives an email, together with the ones that have arrived', async () => {
    const [{ id }] = (await ask('/api/manage/forms/trip/members', { account: ines })).body.members
    const payload = { isNotified: true }
    await ask(`/api/manage/forms/trip/members/${id}`, { account: ines, method: 'PATCH', payload })
    const { number } = await send('Soria')
    await change(number, 'Teruel')
    await sendNotices(sender())
    await change(number, 'Teruel')
    await change(number, 'Un secreto')
    await database.query("update notices set send_at = now() - interval '1 minute'")
    await sendNotices(sender())
    await database.query("update notices set send_at = now() - interval '1 minute'")
    await sendNotices(sender())
    expect(sent.map(({ subject }) => subject)).toEqual([
      'Respuesta nueva en «Salida»',
      'Respuestas cambiadas en «Salida»',
    ])
    expect(sent[0]!.text).toContain('Además, alguien ha cambiado lo que había respondido a «Salida».')
    expect(sent[1]!.text).toContain('Hola, Inés Robledo:\n\nAlguien ha cambiado')
    expect(sent[1]!.text).toContain('https://forms.example.org/manage/trip?sort=changedAt\n')
    expect(sent[1]!.text).not.toContain('secreto')
  })
})

test('who has changed it receives another copy', async () => {
  await set({ sendsCopy: true })
  const { number } = await send('Soria')
  await sendCopies(sender())
  expect((await change(number, 'Teruel')).body).toEqual({ copyTo: marcos.email })
  expect((await change(number, 'Teruel')).body).toEqual({})
  await change(number, 'Lugo')
  await sendCopies(sender())
  expect(sent).toHaveLength(2)
  expect(sent[1]!.text).toContain('Has cambiado tu respuesta a «Salida». Vale esta, y no la anterior.')
  expect(sent[1]!.text).toMatch(/\nCambiada: \d+ de /)
  expect(sent[1]!.text).toContain('Destino\n  Lugo')
})

test('what is changed while its copy is being sent is not lost', async () => {
  await set({ sendsCopy: true })
  const { number } = await send('Soria')
  const slow = {
    ...sender(),
    email: {
      send: async (message: Message) => {
        if (sent.push(message) === 1) await change(number, 'Teruel')
      },
    },
  }
  await sendCopies(slow)
  expect(sent.map(({ text }) => /Destino\n {2}(.*)/.exec(text)?.[1])).toEqual(['Soria', 'Teruel'])
})
