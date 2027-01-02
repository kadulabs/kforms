import type { Inbox, Session } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { sendDoubtNotices } from '../src/doubt-notices.ts'
import type { Email, Message } from '../src/email.ts'
import type { Account } from '../src/identity.ts'
import { createLimit } from '../src/limits.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, publicUrl, startApp } from './start-app.ts'

const form = {
  ...newForm('Ayudas de viaje'),
  pages: [
    {
      id: 'trip',
      title: '',
      blocks: [{ id: 'costs', questions: [{ id: 'amount', type: 'number', label: 'Importe' }] }],
    },
  ],
} as Form

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let sent: Message[] = []
let isBroken = false
const email: Email = {
  send: async (message) => {
    if (isBroken) throw new Error('It does not answer')
    sent.push(message)
  },
}
/** What has been sent now, and to whom. */
const send = async () => {
  sent = []
  const institution = 'Universidad de Ejemplo'
  await sendDoubtNotices({ database, email, institution, publicUrl, timeZone: 'Europe/Madrid' })
  return sent.map(({ to, subject }) => `${to}: ${subject}`)
}

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { email, limits: { doubts: createLimit(1000, 60) } })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  isBroken = false
  for (const account of [marcos, lorena]) await keepPerson(database, account)
  await publishForm(database, 'viajes', form, await keepPerson(database, ines))
})

const managed = '/api/manage/forms/viajes'
const call = async (
  method: 'GET' | 'POST' | 'PUT' | 'PATCH',
  url: string,
  account = ines,
  payload?: object,
) => {
  const headers = await headersOf(database, account)
  const response = await app.inject({ method, url, headers, ...(payload && { payload }) })
  return { status: response.statusCode, body: response.body ? response.json() : undefined }
}
const turnOn = () => call('PATCH', managed, ines, { takesDoubts: true })
const ask = async () => {
  const payload = { key: randomUUID(), version: 1, part: 'amount', text: '¿Con IVA?', email: 'a@example.org' }
  const { statusCode } = await app.inject({ method: 'POST', url: '/api/forms/viajes/doubts', payload })
  expect(statusCode).toBe(204)
  return payload.key
}
const settle = (doubts: string[]) => call('POST', `${managed}/doubts/replies`, ines, { doubts })
const choose = (isNotified: boolean, account = ines) =>
  call('PUT', `${managed}/doubts/notice`, account, { isNotified })
const noticesOf = async (account = ines) => (await call('GET', `${managed}/doubts`, account)).body.notices
const add = (account: Account, role: string) =>
  call('POST', `${managed}/members`, ines, { email: account.email, role })
/** As if a quarter of an hour had gone by. */
const waitAWhile = () => database.query(`update doubt_notices set send_at = now()`)

describe('the email that says that there is a doubt', () => {
  test('who lets them be asked receives it, and the others when they want', async () => {
    await turnOn()
    await add(marcos, 'viewer')
    expect(await noticesOf()).toEqual({ isMine: true, others: [] })
    expect(await noticesOf(marcos)).toEqual({ isMine: false, others: ['Inés Robledo'] })
    expect((await choose(true, marcos)).status).toBe(204)
    expect((await choose(false)).status).toBe(204)
    expect(await noticesOf()).toEqual({ isMine: false, others: ['Marcos Vidal'] })
    await ask()
    expect(await send()).toEqual(['marcos@example.org: Duda nueva en «Ayudas de viaje»'])
  })

  test('it says how many, and not what', async () => {
    await turnOn()
    expect(await send()).toEqual([])
    await ask()
    await ask()
    expect(await send()).toEqual(['ines@example.org: 2 dudas nuevas en «Ayudas de viaje»'])
    expect(sent[0]!.text).toMatchInlineSnapshot(`
      "Hola, Inés Robledo:

      Hay 2 dudas nuevas en «Ayudas de viaje». Puede que quien pregunta espere la respuesta para enviar el formulario.

      Para leerlas y responderlas, entra en:
      https://forms.example.org/manage/viajes/doubts

      Recibes este correo porque en «Dudas» está marcado que te avisemos. Para no recibir más, quita la marca en esa misma página.

      Si llegan varias seguidas, van juntas en un solo correo cada cuarto de hora.

      Universidad de Ejemplo"
    `)
    expect(sent[0]!.text).not.toContain('IVA')
  })

  test('at most one every quarter of an hour, and never the same ones', async () => {
    await turnOn()
    await ask()
    expect(await send()).toHaveLength(1)
    await ask()
    expect(await send()).toEqual([])
    await waitAWhile()
    expect(await send()).toEqual(['ines@example.org: Duda nueva en «Ayudas de viaje»'])
    await waitAWhile()
    expect(await send()).toEqual([])
  })

  test('not of one that somebody has already closed', async () => {
    await turnOn()
    await settle([await ask()])
    expect(await send()).toEqual([])
  })

  test('not to who no longer sees the submissions, or only some', async () => {
    await turnOn()
    await add(marcos, 'viewer')
    await choose(true, marcos)
    await choose(false)
    await ask()
    await database.query(
      `update form_members set role = 'partial', part = '{"question":"amount","options":["a"]}' where role = 'viewer'`,
    )
    expect(await noticesOf()).toEqual({ isMine: false, others: [] })
    expect(await send()).toEqual([])
  })

  test('if the server of email does not work, it is sent later', async () => {
    await turnOn()
    await ask()
    isBroken = true
    await expect(send()).rejects.toThrow('It does not answer')
    isBroken = false
    expect(await send()).toEqual([])
    await waitAWhile()
    expect(await send()).toHaveLength(1)
  })

  test('without an address that has been checked it cannot be chosen', async () => {
    await database.query(`update users set is_email_verified = false where email = 'ines@example.org'`)
    const unchecked = { ...ines, isEmailVerified: false }
    await call('PATCH', managed, unchecked, { takesDoubts: true })
    expect(await noticesOf(unchecked)).toEqual({ others: [] })
    expect((await choose(true, unchecked)).status).toBe(409)
  })

  test('without a server of email nobody can choose it', async () => {
    const quiet = startApp(database)
    await turnOn()
    const found = await quiet.inject({ url: `${managed}/doubts`, headers: await headersOf(database, ines) })
    expect(found.json().notices).toBeUndefined()
    await quiet.close()
  })

  test('who accepts the form receives them, if the one before did it', async () => {
    await turnOn()
    await call('PUT', `${managed}/handover`, ines, { email: marcos.email })
    expect((await call('POST', '/api/handovers/viajes/accept', marcos)).status).toBeLessThan(300)
    await ask()
    expect(await send()).toEqual(['marcos@example.org: Duda nueva en «Ayudas de viaje»'])
  })
})

const session = async (account = ines): Promise<Session> => (await call('GET', '/api/session', account)).body
const inbox = async (account = ines): Promise<Inbox> =>
  (await call('GET', '/api/manage/requests', account)).body

describe('the doubts of all the forms of somebody', () => {
  test('it is known how many wait, and in which form', async () => {
    expect((await session()).doubts).toBeUndefined()
    await turnOn()
    expect((await session()).doubts).toBe(0)
    expect((await inbox()).doubts).toEqual([])
    const first = await ask()
    await ask()
    expect((await session()).doubts).toBe(2)
    expect((await inbox()).doubts).toEqual([
      { slug: 'viajes', title: 'Ayudas de viaje', open: 2, since: expect.any(String) },
    ])
    await settle([first])
    expect((await session()).doubts).toBe(1)
  })

  test('the one in which somebody has waited the most, first', async () => {
    await turnOn()
    await ask()
    await publishForm(database, 'aulas', { ...form, title: 'Aulas' }, await keepPerson(database, ines))
    await database.query(
      `insert into doubts (id, form_id, version, part, text, email, asked_at)
      select gen_random_uuid(), id, 1, 'amount', '¿Cuál?', 'a@example.org', now() - interval '3 days' from forms where slug = 'aulas'`,
    )
    expect((await inbox()).doubts.map(({ slug }) => slug)).toEqual(['aulas', 'viajes'])
  })

  test('not for who only sees some of the submissions', async () => {
    await turnOn()
    await ask()
    await add(marcos, 'viewer')
    expect((await session(marcos)).doubts).toBe(1)
    await database.query(
      `update form_members set role = 'partial', part = '{"question":"amount","options":["a"]}' where role = 'viewer'`,
    )
    expect((await session(marcos)).doubts).toBeUndefined()
    expect((await inbox(marcos)).doubts).toEqual([])
  })
})
