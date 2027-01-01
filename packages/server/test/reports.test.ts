import type { ReportReason } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import type { Account } from '../src/identity.ts'
import { createLimit } from '../src/limits.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { forgetTellers, sendReports } from '../src/reports.ts'
import { emptyTrash } from '../src/trash.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, pretendEmail, publicUrl, startApp } from './start-app.ts'

const administrators = ['lorena@example.org', 'otra@example.org']
const form: Form = {
  ...newForm('Renueva tu cuenta'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [{ id: 'password', type: 'text', label: 'Contraseña actual', required: true }],
        },
      ],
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
  app = startApp(database, {
    administrators,
    contact: 'formularios@example.org',
    email: pretendEmail,
    limits: { reports: createLimit(1000, 60) },
    log: { write: (line) => void (log += line) },
  })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  log = ''
  await publishForm(database, 'cuenta', form, await keepPerson(database, ines))
})

interface Telling {
  reasons?: ReportReason[]
  details?: string
  email?: string
  key?: string
  slug?: string
  server?: typeof app
}
const tell = async ({
  reasons = ['passwords'],
  key = crypto.randomUUID(),
  slug = 'cuenta',
  server = app,
  ...rest
}: Telling = {}) =>
  (
    await server.inject({
      method: 'POST',
      url: `/api/forms/${slug}/reports`,
      payload: { key, reasons, ...rest },
    })
  ).statusCode

const ask = async (
  url: string,
  { account = lorena, payload }: { account?: Account; payload?: object } = {},
) => {
  const headers = await headersOf(database, account)
  const response = await app.inject({
    method: payload ? 'PUT' : 'GET',
    url,
    headers,
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.json() }
}
const list = async () => (await ask('/api/reports')).body.forms
const see = async (slug = 'cuenta') => (await ask(`/api/reports/${slug}`)).body
const decide = (payload: object, slug = 'cuenta') =>
  ask(`/api/reports/${slug}`, { payload: { from: 'pending', ...payload } })

describe('to tell that a form looks like a trick', () => {
  test('anybody can do it, and nothing of it is in the log', async () => {
    expect(await tell({ details: 'Me pide la contraseña', email: 'lucia@example.org' })).toBe(204)
    expect(await see()).toMatchObject({
      told: [{ reasons: ['passwords'], details: 'Me pide la contraseña', email: 'lucia@example.org' }],
    })
    expect(log).not.toMatch(/lucia|contraseña/)
  })

  test('who tells it again in the same day takes the place of what it had told', async () => {
    const key = crypto.randomUUID()
    await tell({ key })
    expect(await tell({ key, reasons: ['impostor'], details: 'No es el logotipo' })).toBe(204)
    expect(await see()).toMatchObject({
      reports: 1,
      reason: 'impostor',
      told: [{ reasons: ['impostor'], details: 'No es el logotipo' }],
    })
  })

  test.each([
    ['without any reason', { reasons: [] }],
    ['with one that does not exist', { reasons: ['ugly' as ReportReason] }],
    ['with something else, without saying what', { reasons: ['other' as const], details: '  ' }],
    ['with what is not an address', { email: 'lucia' }],
    ['with too much', { details: 'x'.repeat(1001) }],
  ])('is refused %s', async (_, wrong) => {
    expect(await tell(wrong)).toBe(400)
    expect(await list()).toEqual([])
  })

  test('an address that is blank is none', async () => {
    expect(await tell({ email: ' ' })).toBe(204)
    expect((await see()).told[0]).not.toHaveProperty('email')
  })

  test('is only of a form that somebody can open', async () => {
    expect(await tell({ slug: 'otro' })).toBe(404)
    await database.query('update forms set trashed_at = now()')
    expect(await tell()).toBe(404)
  })

  test('cannot be done if nobody runs the installation', async () => {
    const alone = startApp(database)
    expect(await tell({ server: alone })).toBe(404)
    const installation = async (server: typeof app) => (await server.inject('/api/installation')).json()
    expect(await installation(alone)).toMatchObject({ takesReports: false })
    expect(await installation(app)).toMatchObject({
      takesReports: true,
      contact: 'formularios@example.org',
    })
    await alone.close()
  })

  test('has a limit, for what comes from the same network', async () => {
    const busy = startApp(database, { administrators, limits: { reports: createLimit(1, 60) } })
    expect([await tell({ server: busy }), await tell({ server: busy })]).toEqual([204, 429])
    await busy.close()
  })
})

describe('who runs the installation', () => {
  test('is somebody with one of its addresses, that has been checked', async () => {
    await tell()
    // Not even who can decide does it here: there is one more than the ones that it says that it has read.
    const payload = { status: 'fine', from: 'pending', seen: 0 }
    for (const [account, status, decided] of [
      [lorena, 200, 409],
      [{ ...lorena, isEmailVerified: false }, 403, 403],
      [ines, 403, 403],
    ] as const) {
      expect((await ask('/api/reports', { account })).status).toBe(status)
      expect((await ask('/api/reports/cuenta', { account })).status).toBe(status)
      expect((await ask('/api/reports/cuenta', { account, payload })).status).toBe(decided)
    }
    expect((await ask('/api/session')).body).toMatchObject({ toReview: 1, managesForms: false })
    expect((await ask('/api/session', { account: ines })).body).not.toHaveProperty('toReview')
    expect(
      (await ask('/api/session', { account: { ...lorena, isEmailVerified: false } })).body,
    ).not.toHaveProperty('toReview')
  })

  test('cannot see what a form has received', async () => {
    await tell()
    expect((await ask('/api/manage/forms/cuenta/submissions')).status).toBe(403)
    expect((await ask('/api/manage/forms/cuenta')).status).toBe(403)
  })

  test('sees first the ones that have been told more times, with what is told most', async () => {
    const owner = await keepPerson(database, marcos)
    await publishForm(database, 'sorteo', { ...form, title: 'Sorteo' }, owner)
    await tell({ slug: 'sorteo', reasons: ['personal'] })
    await tell({ slug: 'sorteo', reasons: ['offensive', 'impostor'] })
    await tell({ slug: 'sorteo', reasons: ['offensive'] })
    await tell()
    await tell({ reasons: ['impostor'] })
    expect(await list()).toMatchObject([
      { slug: 'sorteo', title: 'Sorteo', reports: 3, reason: 'offensive', owner: 'Marcos Vidal' },
      { slug: 'cuenta', reports: 2, reason: 'passwords', status: 'pending', state: 'open' },
    ])
  })

  test('sees what is needed to decide', async () => {
    const owner = await keepPerson(database, ines)
    await publishForm(database, 'otro', form, owner)
    await tell({ reasons: ['impostor'], details: 'Primero' })
    await tell({ reasons: ['passwords', 'other'], details: 'Después' })
    expect(await see()).toEqual({
      slug: 'cuenta',
      title: 'Renueva tu cuenta',
      state: 'open',
      status: 'pending',
      reason: 'passwords',
      reports: 2,
      lastToldAt: expect.any(String),
      owner: 'Inés Robledo',
      ownerEmail: 'ines@example.org',
      isOfGroup: false,
      createdAt: expect.stringMatching(/^20/),
      needsAccount: false,
      isDelivered: false,
      isLimited: false,
      submissions: 0,
      others: 1,
      form,
      told: [
        { reasons: ['passwords', 'other'], details: 'Después', toldAt: expect.any(String) },
        { reasons: ['impostor'], details: 'Primero', toldAt: expect.any(String) },
      ],
      hidesSubmissions: false,
      writesTo: ['Inés Robledo'],
      actions: [],
    })
    expect((await ask('/api/reports/otro')).status).toBe(404)
  })

  test('of a group, sees its name and how many more it has', async () => {
    await publishForm(database, 'del-grupo', form, await keepPerson(database, ines))
    for (const slug of ['cuenta', 'del-grupo']) {
      const isIt = '(select form_id from form_addresses where slug = $1)'
      await database.query(`delete from form_members where form_id = ${isIt}`, [slug])
      await database.query(
        `insert into form_groups (form_id, name, role) values (${isIt}, 'biblioteca', 'owner')`,
        [slug],
      )
    }
    await tell()
    const found = await see()
    expect(found).toMatchObject({ owner: 'biblioteca', isOfGroup: true, others: 1 })
    expect(found).not.toHaveProperty('ownerEmail')
  })
})

describe('a form with nothing wrong', () => {
  test('is not pending, until somebody tells it again', async () => {
    await tell()
    expect(await decide({ status: 'fine', seen: 1 })).toMatchObject({ status: 200 })
    expect(await list()).toMatchObject([{ status: 'fine', state: 'open' }])
    expect((await ask('/api/session')).body).toMatchObject({ toReview: 0 })
    await tell()
    expect(await list()).toMatchObject([{ status: 'pending', reports: 2 }])
  })

  test('is pending again if it is undone', async () => {
    await tell()
    await decide({ status: 'fine', seen: 1 })
    expect((await decide({ status: 'pending', from: 'fine' })).status).toBe(200)
    expect(await list()).toMatchObject([{ status: 'pending' }])
  })

  test('nothing is decided if there is something that has not been read', async () => {
    await tell()
    await tell()
    expect(await decide({ status: 'fine', seen: 1 })).toEqual({
      status: 409,
      body: { error: 'more_reports' },
    })
    expect(await list()).toMatchObject([{ status: 'pending' }])
  })

  test('is one that somebody has told about', async () => {
    expect((await decide({ status: 'fine' })).status).toBe(404)
    expect((await decide({ status: 'fine' }, 'otro')).status).toBe(404)
  })

  test('a year later, nobody knows who told it', async () => {
    await tell({ email: 'lucia@example.org', details: 'Raro' })
    await forgetTellers(database)
    await decide({ status: 'fine' })
    await database.query("update reviews set decided_at = now() - interval '364 days'")
    await forgetTellers(database)
    expect((await see()).told).toMatchObject([{ email: 'lucia@example.org' }])
    await database.query("update reviews set decided_at = now() - interval '366 days'")
    await forgetTellers(database)
    const [told] = (await see()).told
    expect(told).toMatchObject({ details: 'Raro' })
    expect(told).not.toHaveProperty('email')
  })
})

test('in the trash it is not in the list, and it goes away with its form', async () => {
  await tell()
  await database.query('update forms set trashed_at = now()')
  expect(await list()).toEqual([])
  expect((await ask('/api/session')).body).toMatchObject({ toReview: 0 })
  await database.query("update forms set trashed_at = now() - interval '31 days'")
  await emptyTrash(database, false)
  expect((await database.query('select from forms')).rowCount).toBe(0)
})

/** As if so much time had gone by since the last email. */
const later = (interval: string) =>
  database.query(
    'update report_emails set send_at = send_at - $1::interval, sent_at = sent_at - $1::interval',
    [interval],
  )

describe('the email to who runs the installation', () => {
  const sent: Message[] = []
  const deliver = (send: (message: Message) => Promise<void> = async (message) => void sent.push(message)) =>
    sendReports({
      database,
      email: { send },
      institution: 'Universidad de Ejemplo',
      publicUrl,
      timeZone: 'Europe/Madrid',
      administrators,
    })
  beforeEach(() => void (sent.length = 0))

  test('arrives with the first one, and then once a day', async () => {
    await tell({ details: 'Me pide la contraseña', email: 'lucia@example.org' })
    await deliver()
    expect(sent.map(({ to }) => to).toSorted()).toEqual(administrators)
    expect(sent[0]).toMatchObject({ subject: 'Han avisado de «Renueva tu cuenta»' })
    expect(sent[0]!.text).toContain(
      'Alguien ha avisado de «Renueva tu cuenta», un formulario de Inés Robledo.',
    )
    expect(sent[0]!.text).toContain('pide contraseñas')
    expect(sent[0]!.text).toContain(`${publicUrl}/reports/cuenta`)
    expect(sent[0]!.text).not.toMatch(/lucia|Me pide/)

    await tell({ reasons: ['passwords', 'impostor'] })
    await tell()
    await deliver()
    expect(sent).toHaveLength(2)
    await later('25 hours')
    await deliver()
    expect(sent).toHaveLength(4)
    expect(sent[3]!.text).toContain('Han avisado 3 veces')
    await later('25 hours')
    await deliver()
    expect(sent).toHaveLength(4)
  })

  test('is not sent if somebody has already decided', async () => {
    await tell()
    await decide({ status: 'fine' })
    await deliver()
    expect(sent).toEqual([])
  })

  test('waits if the server does not work, and stops with an address that does not exist', async () => {
    await tell()
    await expect(
      deliver(async () => {
        throw new Error('It does not answer')
      }),
    ).rejects.toThrow('It does not answer')
    await later('1 hour')
    await deliver(async (message) => {
      if (message.to === 'otra@example.org')
        throw Object.assign(new Error('No'), {
          command: 'RCPT TO',
          responseCode: 550,
          response: '550 5.1.1 No',
        })
      sent.push(message)
    })
    expect(sent.map(({ to }) => to)).toEqual(['lorena@example.org'])
    const { rows } = await database.query('select from report_emails where send_at is not null')
    expect(rows).toEqual([])
  })

  test('is not of who does not run it any more', async () => {
    await tell()
    await database.query(
      "update report_emails set email = 'antes@example.org' where email = 'otra@example.org'",
    )
    await deliver()
    expect(sent.map(({ to }) => to)).toEqual(['lorena@example.org'])
  })

  test('is not there where no email is sent', async () => {
    const silent = startApp(database, { administrators })
    await tell({ server: silent })
    expect((await database.query('select from report_emails')).rowCount).toBe(0)
    await silent.close()
  })
})
