import type { FormSettings } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { sendCopies } from '../src/copies.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, publicUrl, startApp, pretendEmail } from './start-app.ts'

const form: Form = { ...newForm('Salida al jardín botánico'), contact: 'salidas@example.org' }
form.pages[0]!.title = 'Tus datos'
form.pages[0]!.blocks[0]!.questions = [
  { id: 'name', type: 'text', label: '¿Cómo te llamas?' },
  { id: 'notes', type: 'text', label: 'Algo más', multiline: true },
  { id: 'phone', type: 'text', label: 'Teléfono' },
]

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let sent: Message[] = []
let isWorking = true
const sender = (timeZone = 'Europe/Madrid') => ({
  database,
  email: {
    send: async (message: Message) => {
      if (!isWorking) throw new Error('It does not answer')
      sent.push(message)
    },
  },
  institution: 'Universidad de Ejemplo',
  publicUrl,
  timeZone,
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
  await publishForm(database, 'trip', form, await keepPerson(database, ines))
  sent = []
  isWorking = true
})

const set = async (payload: FormSettings) => {
  const headers = await headersOf(database, ines)
  const response = await app.inject({ method: 'PATCH', url: '/api/manage/forms/trip', payload, headers })
  expect(response.statusCode).toBe(200)
  return response.json()
}
const answer = async (
  account: typeof marcos | undefined = marcos,
  { key = randomUUID(), isAnonymous = false, from = app } = {},
) => {
  const response = await from.inject({
    method: 'POST',
    url: '/api/forms/trip/submissions',
    payload: {
      version: 1,
      key,
      answers: { name: 'Marcos', notes: 'Voy en bici.\nLlego antes.' },
      isAnonymous,
    },
    ...(account && { headers: await headersOf(database, account) }),
  })
  expect([200, 201]).toContain(response.statusCode)
  return response.json()
}
const waiting = async () => (await database.query('select from copies')).rowCount

describe('what is said after sending', () => {
  test('at the beginning, only the number', async () => {
    expect(await answer()).toEqual({
      number: expect.any(String),
      submittedAt: expect.any(String),
      offersAnother: false,
      isNamed: false,
      canChange: false,
    })
  })

  test('the message of its owner, and another one, also when it is repeated', async () => {
    expect(await set({ finalMessage: ' Trae agua. ', offersAnother: true })).toMatchObject({
      finalMessage: 'Trae agua.',
      offersAnother: true,
      sendsCopy: false,
    })
    const key = randomUUID()
    const first = await answer(marcos, { key })
    expect(first).toMatchObject({ message: 'Trae agua.', offersAnother: true })
    expect(await answer(marcos, { key })).toEqual(first)
    expect(await set({ finalMessage: ' ' })).not.toHaveProperty('finalMessage')
  })

  test('the message is not in the form, that anybody can open', async () => {
    await set({ finalMessage: 'La clave es 1234.' })
    expect((await app.inject({ url: '/api/forms/trip' })).body).not.toContain('1234')
  })

  test('with one from each person, there is not another one', async () => {
    await set({ offersAnother: true, needsAccount: true, isOnce: true })
    expect(await answer()).toMatchObject({ offersAnother: false })
  })
})

describe('a copy by email', () => {
  test('to who has answered with its account, with all of it', async () => {
    await set({ needsAccount: true, sendsCopy: true, finalMessage: 'Trae agua.' })
    const { number, copyTo } = await answer()
    expect(copyTo).toBe('marcos@example.org')
    await database.query("update submissions set submitted_at = '2027-01-29T13:05Z'")
    await sendCopies(sender())
    expect(sent).toEqual([
      {
        to: 'marcos@example.org',
        subject: 'Tu respuesta a «Salida al jardín botánico»',
        text: `Hola, Marcos Vidal:

Hemos recibido tu respuesta a «Salida al jardín botánico».

Trae agua.

Número: ${number}
Fecha y hora: 29 de enero de 2027 a las 14:05
Contacto: salidas@example.org

Para volver a leerla, entra en:
https://forms.example.org/sent/${number}

Esto es lo que has respondido:

— Tus datos —

¿Cómo te llamas?
  Marcos

Algo más
  Voy en bici.
  Llego antes.

Teléfono
  Sin responder

Universidad de Ejemplo`,
      },
    ])
  })

  test('the hour is the one of the university', async () => {
    await set({ needsAccount: true, sendsCopy: true })
    await answer()
    await database.query("update submissions set submitted_at = '2027-01-29T13:05Z'")
    await sendCopies(sender('Atlantic/Canary'))
    expect(sent[0]!.text).toContain('13:05')
  })

  test('only one, although it is sent twice, and although the first time the server does not answer', async () => {
    await set({ needsAccount: true, sendsCopy: true })
    const key = randomUUID()
    await answer(marcos, { key })
    await answer(marcos, { key })
    isWorking = false
    await expect(sendCopies(sender())).rejects.toThrow('It does not answer')
    isWorking = true
    await sendCopies(sender())
    expect([sent.length, await waiting()]).toEqual([0, 1])
    await database.query("update copies set send_at = send_at - interval '1 minute'")
    await sendCopies(sender())
    await sendCopies(sender())
    expect([sent.length, await waiting()]).toEqual([1, 0])
  })

  test('after some days, it is not tried again', async () => {
    await set({ needsAccount: true, sendsCopy: true })
    await answer()
    await database.query('update copies set attempts = 15')
    await sendCopies(sender())
    expect(sent).toEqual([])
  })

  test.each<[string, FormSettings]>([
    ['nobody has asked for it', { needsAccount: true }],
    ['anybody can answer', { sendsCopy: true }],
    ['it is anonymous', { sendsCopy: true, needsAccount: true, isAnonymous: true }],
  ])('not when %s', async (_, settings) => {
    await set(settings)
    const receipt = await answer(marcos, { isAnonymous: Boolean(settings.isAnonymous) })
    expect(receipt).not.toHaveProperty('copyTo')
    expect(await waiting()).toBe(0)
  })

  test('not to an address that has not been checked', async () => {
    await set({ needsAccount: true, sendsCopy: true })
    expect(await answer({ ...marcos, isEmailVerified: false })).not.toHaveProperty('copyTo')
    expect(await waiting()).toBe(0)
  })

  test('without a server of email, it is not promised nor kept', async () => {
    const without = startApp(database)
    await set({ needsAccount: true, sendsCopy: true })
    expect(await answer(marcos, { from: without })).not.toHaveProperty('copyTo')
    expect(await waiting()).toBe(0)
    await without.close()
  })
})
