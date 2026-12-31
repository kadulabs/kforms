import type { ReviewStatus } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { finishOverdue } from '../src/attempts.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { addForm } from '../src/editing.ts'
import type { Account } from '../src/identity.ts'
import { createLimit } from '../src/limits.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { sendAccess } from '../src/access-emails.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, pretendEmail, publicUrl, startApp } from './start-app.ts'

const form: Form = {
  ...newForm('Renueva tu cuenta'),
  description: 'Hazlo hoy',
  contact: 'quien-sea@example.org',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'aula', type: 'text', label: 'Aula' },
            { id: 'urgente', type: 'yes-no', label: '¿Es urgente?' },
          ],
        },
      ],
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
  app = startApp(database, {
    administrators: ['lorena@example.org'],
    contact: 'formularios@example.org',
    email: pretendEmail,
    limits: { reports: createLimit(1000, 60) },
  })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'cuenta', form, await keepPerson(database, ines))
  await tell()
})

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
const ask = async (method: Method, url: string, account?: Account, payload?: object) => {
  const response = await app.inject({
    method,
    url,
    ...(account && { headers: await headersOf(database, account, true) }),
    ...(payload && { payload }),
  })
  return {
    status: response.statusCode,
    body: response.headers['content-type']?.toString().includes('json') ? response.json() : undefined,
  }
}
const tell = () =>
  ask('POST', '/api/forms/cuenta/reports', undefined, { key: crypto.randomUUID(), reasons: ['passwords'] })
const review = async () => (await ask('GET', '/api/reports/cuenta', lorena)).body
const decide = (from: ReviewStatus, status: ReviewStatus, rest: object = {}) =>
  ask('PUT', '/api/reports/cuenta', lorena, { from, status, ...rest })
const suspend = (rest?: object) => decide('pending', 'suspended', rest)
const close = async (rest: object = {}) => {
  await suspend(rest)
  return decide('suspended', 'closed', { message: 'Pide contraseñas' })
}
const send = async () =>
  await ask('POST', '/api/forms/cuenta/submissions', undefined, {
    version: 1,
    key: crypto.randomUUID(),
    answers: { aula: '204', urgente: true },
  })
const seen = async () => (await ask('GET', '/api/forms/cuenta')).body
const managed = async (account = ines) => (await ask('GET', '/api/manage/forms/cuenta', account)).body

describe('a suspended form', () => {
  test('says only its title, and receives nothing', async () => {
    await send()
    expect((await suspend()).status).toBe(200)
    expect(await seen()).toEqual({ slug: 'cuenta', reason: 'suspended', language: 'es', title: form.title })
    expect(await send()).toEqual({ status: 410, body: { error: 'suspended' } })
    expect((await ask('GET', '/api/forms')).body.forms).toEqual([])
    expect(await managed()).toMatchObject({ state: 'suspended', submissions: 1 })
  })

  test('is opened again as it was, and its owner can have closed it meanwhile', async () => {
    await suspend({ message: 'Quita el teléfono' })
    expect((await managed()).stopped).toEqual({
      at: expect.any(String),
      isForGood: false,
      hidesSubmissions: false,
      message: 'Quita el teléfono',
    })
    // What its owner does is kept, but it does not open it.
    await ask('PATCH', '/api/manage/forms/cuenta', ines, { state: 'open' })
    expect(await managed()).toMatchObject({ state: 'suspended' })
    await ask('PATCH', '/api/manage/forms/cuenta', ines, { state: 'closed' })
    await decide('suspended', 'fine')
    expect(await managed()).toMatchObject({ state: 'closed' })
    expect(await managed()).not.toHaveProperty('stopped')
    await ask('PATCH', '/api/manage/forms/cuenta', ines, { state: 'open' })
    expect((await send()).status).toBe(201)
  })

  test('can be changed and published, and it is not opened', async () => {
    await suspend()
    const { body: draft } = await ask('GET', '/api/manage/forms/cuenta/draft', ines)
    const saved = await ask('PUT', '/api/manage/forms/cuenta/draft', ines, {
      revision: draft.revision,
      form: { ...draft.form, title: 'Otro título' },
    })
    expect(saved.status).toBe(200)
    const published = await ask('POST', '/api/manage/forms/cuenta/versions', ines, {
      revision: saved.body.revision,
    })
    expect(published.status).toBe(201)
    expect(await seen()).toMatchObject({ reason: 'suspended', title: 'Otro título' })
  })

  test('cannot be removed, nor what it has, nor be of somebody else', async () => {
    const { body: receipt } = await send()
    await suspend()
    const refused = { status: 409, body: { error: 'under_review' } }
    expect(await ask('DELETE', '/api/manage/forms/cuenta', ines)).toEqual(refused)
    expect(await ask('DELETE', '/api/manage/forms/cuenta/submissions?total=1', ines)).toEqual(refused)
    expect(await ask('DELETE', `/api/manage/forms/cuenta/submissions/${receipt.number}`, ines)).toEqual(
      refused,
    )
    const handover = { email: 'marcos@example.org' }
    expect(await ask('PUT', '/api/manage/forms/cuenta/handover', ines, handover)).toEqual(refused)
  })

  test('that was being handed over is not accepted until it is opened', async () => {
    await keepPerson(database, marcos)
    await ask('PUT', '/api/manage/forms/cuenta/handover', ines, { email: 'marcos@example.org' })
    await suspend()
    expect((await ask('POST', '/api/handovers/cuenta/accept', marcos)).status).toBe(404)
    expect((await ask('GET', '/api/manage/forms', marcos)).body.handovers).toEqual([])
    await decide('suspended', 'fine')
    expect((await ask('POST', '/api/handovers/cuenta/accept', marcos)).status).toBe(200)
  })

  test('shows neither its public results nor its template', async () => {
    for (let index = 0; index < 5; index += 1) await send()
    await ask('PUT', '/api/manage/forms/cuenta/public-results', ines, { questions: ['urgente'] })
    const { code } = (await ask('PUT', '/api/manage/forms/cuenta/template', ines)).body
    const both = async () => [
      (await ask('GET', '/api/forms/cuenta/results')).status,
      (await ask('GET', `/api/templates/${code}`, marcos)).status,
    ]
    expect(await both()).toEqual([200, 200])
    await suspend()
    expect(await both()).toEqual([404, 404])
    await decide('suspended', 'fine')
    expect(await both()).toEqual([200, 200])
  })

  test('sends no invitation until it is opened', async () => {
    await suspend()
    const invited = await ask('POST', '/api/manage/forms/cuenta/invitations', ines, {
      emails: ['lucia@example.org'],
      subject: 'Hola',
      message: '',
    })
    expect(invited.status).toBe(409)
  })

  test('keeps what was being answered with a time limit, and sends it when it is opened', async () => {
    await ask('PATCH', '/api/manage/forms/cuenta', ines, { timeLimit: 10 })
    const { body: attempt } = await ask('POST', '/api/forms/cuenta/attempts', undefined, {})
    const address = `/api/attempts/${attempt.id}`
    await ask('PUT', address, undefined, { answers: { aula: '204' } })
    await suspend()
    expect(await ask('POST', `${address}/finish`, undefined, { answers: { aula: '204' } })).toEqual({
      status: 410,
      body: { error: 'suspended' },
    })
    await database.query("update attempts set started_at = now() - interval '1 hour'")
    const overdue = () =>
      finishOverdue({ database, sendsEmail: false }, (error) => {
        throw error
      })
    await overdue()
    expect(await managed()).toMatchObject({ submissions: 0 })
    await decide('suspended', 'fine')
    await overdue()
    expect(await managed()).toMatchObject({ submissions: 1 })
  })

  test('tells who runs the installation more than one time, and it is still suspended', async () => {
    await suspend()
    await tell()
    expect(await review()).toMatchObject({ status: 'suspended', reports: 2 })
  })
})

describe('what it has received', () => {
  const readers = [
    '/submissions',
    '/submissions.csv',
    '/submissions.zip',
    '/results',
    '/results/aula',
    '/public-results/new',
  ]
  test('can be hidden from everybody that could see it', async () => {
    const { body: receipt } = await send()
    await ask('PUT', '/api/manage/forms/cuenta/members', ines, {
      email: 'marcos@example.org',
      role: 'viewer',
    })
    await suspend({ hidesSubmissions: true })
    const all = [...readers, `/submissions/${receipt.number}`]
    const statuses = await Promise.all(
      all.map(async (path) => (await ask('GET', `/api/manage/forms/cuenta${path}`, ines)).body),
    )
    expect(statuses).toEqual(all.map(() => ({ error: 'submissions_hidden' })))
    expect(await managed()).toMatchObject({ submissions: 1, stopped: { hidesSubmissions: true } })
    expect(await review()).toMatchObject({ hidesSubmissions: true })
    await decide('suspended', 'fine')
    expect((await ask('GET', '/api/manage/forms/cuenta/submissions', ines)).status).toBe(200)
    expect(await review()).toMatchObject({ hidesSubmissions: false })
  })

  test('is still seen if nobody hides it', async () => {
    await send()
    await suspend()
    expect((await ask('GET', '/api/manage/forms/cuenta/submissions', ines)).status).toBe(200)
  })
})

describe('a form that is left closed', () => {
  test('needs a reason, and to have been suspended before', async () => {
    expect((await decide('pending', 'closed', { message: 'Porque sí' })).status).toBe(400)
    await suspend()
    expect((await decide('suspended', 'closed', { message: '  ' })).status).toBe(400)
    expect(await seen()).toMatchObject({ reason: 'suspended' })
    expect((await decide('suspended', 'closed', { message: 'Pide contraseñas' })).status).toBe(200)
    expect(await seen()).toEqual({
      slug: 'cuenta',
      reason: 'closed_by_institution',
      language: 'es',
      title: form.title,
    })
    expect(await send()).toEqual({ status: 410, body: { error: 'closed' } })
  })

  test('is not opened by its owner, and only who runs the installation can do it', async () => {
    await close()
    await ask('PATCH', '/api/manage/forms/cuenta', ines, { state: 'open' })
    expect(await managed()).toMatchObject({
      state: 'closed',
      stopped: { isForGood: true, message: 'Pide contraseñas' },
    })
    expect((await decide('closed', 'fine')).status).toBe(200)
    expect((await send()).status).toBe(201)
  })

  test('can be removed by its owner, if it can see what it has received', async () => {
    await close({ hidesSubmissions: true })
    expect((await ask('DELETE', '/api/manage/forms/cuenta', ines)).status).toBe(409)
    await decide('closed', 'fine')
    await decide('fine', 'suspended')
    await decide('suspended', 'closed', { message: 'Pide contraseñas' })
    const { status, body } = await ask('DELETE', '/api/manage/forms/cuenta', ines)
    expect(status).toBe(200)
    // It comes back as it was.
    await ask('POST', `/api/manage/trash/${body.id}/restore?undo=true`, ines)
    expect(await managed()).toMatchObject({ state: 'closed', stopped: { isForGood: true } })
  })
})

describe('what has been done', () => {
  test('is written down, and to undo leaves nothing', async () => {
    await decide('pending', 'fine')
    expect((await review()).actions).toMatchObject([{ what: 'fine', by: 'Lorena Pastor' }])
    await decide('fine', 'pending')
    expect((await review()).actions).toEqual([])
    await close()
    await decide('closed', 'fine')
    expect((await review()).actions).toEqual([
      { what: 'opened', by: 'Lorena Pastor', at: expect.any(String) },
      { what: 'closed', by: 'Lorena Pastor', at: expect.any(String), message: 'Pide contraseñas' },
      { what: 'suspended', by: 'Lorena Pastor', at: expect.any(String) },
    ])
    expect(await review()).toMatchObject({ status: 'fine' })
  })

  test('is not done twice by two people', async () => {
    await suspend()
    expect(await decide('pending', 'fine')).toEqual({ status: 409, body: { error: 'already_decided' } })
    expect(await managed()).toMatchObject({ state: 'suspended' })
  })
})

describe('the email to its owner', () => {
  const sent: Message[] = []
  const deliver = () =>
    sendAccess({
      database,
      email: { send: async (message) => void sent.push(message) },
      institution: 'Universidad de Ejemplo',
      publicUrl,
      timeZone: 'Europe/Madrid',
      contact: 'formularios@example.org',
    })
  beforeEach(() => void (sent.length = 0))

  test('says what has happened, and never that somebody told it with its name', async () => {
    await send()
    await send()
    await suspend({ message: 'Di para qué es el teléfono' })
    await deliver()
    expect(sent).toMatchObject([
      {
        to: 'ines@example.org',
        subject: 'Hemos suspendido «Renueva tu cuenta»',
        replyTo: { address: 'formularios@example.org' },
      },
    ])
    expect(sent[0]!.text).toMatchInlineSnapshot(`
      "Hola, Inés Robledo:

      Hemos suspendido «Renueva tu cuenta» mientras lo revisamos. Nadie puede responder hasta que terminemos. Tus 2 respuestas siguen ahí.

      Lo hacemos cuando alguien nos avisa, y no quiere decir que tenga nada malo.

      Quien lo revisa te dice:
      «Di para qué es el teléfono»

      Lo puedes ver y cambiar en:
      https://forms.example.org/manage/cuenta

      ¿Tienes dudas, o ya lo has cambiado? Contesta a este correo y lo volvemos a mirar.

      Universidad de Ejemplo"
    `)

    await decide('suspended', 'closed', { message: 'Pide contraseñas' })
    await deliver()
    expect(sent[1]!.subject).toBe('Hemos cerrado «Renueva tu cuenta»')
    expect(sent[1]!.text).toMatchInlineSnapshot(`
      "Hola, Inés Robledo:

      Hemos cerrado «Renueva tu cuenta». Nadie puede responder, y no lo puedes volver a abrir. Tus 2 respuestas siguen ahí.

      El motivo es este:
      «Pide contraseñas»

      Lo puedes ver en:
      https://forms.example.org/manage/cuenta

      ¿Tienes dudas? Contesta a este correo.

      Universidad de Ejemplo"
    `)

    await decide('closed', 'fine')
    await deliver()
    expect(sent[2]!.subject).toBe('Hemos terminado de revisar «Renueva tu cuenta»')
    expect(sent[2]!.text).toMatchInlineSnapshot(`
      "Hola, Inés Robledo:

      Hemos terminado de revisar «Renueva tu cuenta», y vuelve a recibir respuestas.

      Está en:
      https://forms.example.org/manage/cuenta

      Universidad de Ejemplo"
    `)
  })

  test('is sent each time, and not if it is not true any more', async () => {
    await suspend({ hidesSubmissions: true })
    await deliver()
    expect(sent[0]!.text).toContain('Mientras tanto no puedes ver las respuestas.')
    await ask('PATCH', '/api/manage/forms/cuenta', ines, { state: 'closed' })
    await decide('suspended', 'fine')
    await deliver()
    expect(sent[1]!.text).toContain('sin recibir respuestas')
    await decide('fine', 'suspended')
    await deliver()
    expect(sent).toHaveLength(3)
    await decide('suspended', 'fine')
    await decide('fine', 'suspended')
    await deliver()
    expect(sent.map(({ subject }) => subject.slice(0, 16))).toEqual([
      'Hemos suspendido',
      'Hemos terminado ',
      'Hemos suspendido',
      'Hemos suspendido',
    ])
  })

  test('is not there if there is nothing wrong, nor if its address has not been checked', async () => {
    await decide('pending', 'fine')
    await deliver()
    expect(sent).toEqual([])
    await database.query("update users set is_email_verified = false where email = 'ines@example.org'")
    expect(await review()).toMatchObject({ writesTo: [] })
    await decide('fine', 'suspended')
    await deliver()
    expect(sent).toEqual([])
  })

  test('of a group, is for who has published it', async () => {
    await keepPerson(database, { ...marcos, groups: ['biblioteca'] })
    await keepPerson(database, { ...ines, groups: ['biblioteca'] })
    await database.query('delete from form_members')
    await database.query(
      "insert into form_groups (form_id, name, role) select id, 'biblioteca', 'owner' from forms",
    )
    expect(await review()).toMatchObject({ owner: 'biblioteca', writesTo: ['Inés Robledo'] })
    await suspend()
    await deliver()
    expect(sent.map(({ to }) => to)).toEqual(['ines@example.org'])
  })
})

test('a draft that nobody has published is not told about', async () => {
  await addForm(database, 'borrador', form, await keepPerson(database, ines))
  expect((await ask('GET', '/api/reports/borrador', lorena)).status).toBe(404)
})
