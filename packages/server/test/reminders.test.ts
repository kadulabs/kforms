import type { ExpectedOption } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Email, Message } from '../src/email.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { forgetWhoWasInCharge, sendReminders } from '../src/reminders.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, publicUrl, startApp } from './start-app.ts'

const option = (id: string, label: string, more: object = {}) => ({ id, label, ...more })
const question = (id: string, label: string, options: object[], more: object = {}) => ({
  id,
  type: 'choice',
  label,
  options,
  ...more,
})
/** Who represents each group, that is of a degree, that is of a campus. */
const form = {
  ...newForm('Representantes'),
  summary: 'Uno de cada grupo',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            question('campus', 'Campus', [option('north', 'Norte'), option('south', 'Sur')]),
            question(
              'degree',
              'Grado',
              [
                option('law', 'Derecho', { onlyWith: ['south', 'north'] }),
                option('art', 'Arte', { onlyWith: ['north'] }),
              ],
              { optionsBy: 'campus' },
            ),
            question(
              'group',
              '¿De qué grupo?',
              [
                option('l1', 'Derecho 1', { onlyWith: ['law'] }),
                option('l2', 'Derecho 2', { onlyWith: ['law'] }),
                option('a1', 'Arte 1', { onlyWith: ['art'] }),
                option('all', 'Delegación'),
              ],
              { optionsBy: 'degree', expected: 'any' },
            ),
          ],
        },
      ],
    },
  ],
} as Form

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let sent: Message[] = []
/** What happens with some addresses. */
let failures: Record<string, object> = {}
const email: Email = {
  send: async (message) => {
    const failure = failures[message.to]
    if (failure) throw Object.assign(new Error('No'), failure)
    sent.push(message)
  },
}
const send = () =>
  sendReminders({
    database,
    email,
    institution: 'Universidad de Ejemplo',
    publicUrl,
    timeZone: 'Europe/Madrid',
  })

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { email, invitationsPerDay: 3 })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'delegates', form, await keepPerson(database, ines))
  sent = []
  failures = {}
})

const expected = '/api/manage/forms/delegates/expected'
const address = `${expected}/group/reminders`
const ask = async (
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  payload?: object,
  account = ines,
) => {
  const response = await app.inject({
    method,
    url,
    headers: await headersOf(database, account),
    ...(payload && { payload }),
  })
  return {
    status: response.statusCode,
    body: response.body.startsWith('{') ? response.json() : response.body,
  }
}
const put = (people: Record<string, string[]>) =>
  ask('PUT', `${expected}/group/in-charge`, {
    options: Object.entries(people).map(([id, names]) => ({
      option: id,
      emails: names.map((name) => `${name}@example.org`),
    })),
  })
const mailing = { subject: 'Faltan grupos', message: 'Hola:\n\n¿Nos lo envías?' }
const remind = (options?: string[], account = ines) =>
  ask('POST', address, { ...mailing, ...(options && { options }) }, account)
const answer = (group: string) =>
  ask('POST', '/api/forms/delegates/submissions', {
    version: 1,
    key: randomUUID(),
    answers: {
      campus: { option: 'north' },
      degree: { option: group === 'a1' ? 'art' : 'law' },
      group: { option: group },
    },
    isAnonymous: false,
  })
/** What is known of each person, without when. */
const people = async () => {
  const { questions } = (await ask('GET', expected)).body as { questions: { options: ExpectedOption[] }[] }
  return Object.fromEntries(
    questions[0]!.options.flatMap(({ inCharge }) =>
      inCharge.map(({ email: to, remindedAt, canBeReminded, ...rest }) => [
        to.split('@')[0],
        [...(remindedAt ? ['reminded'] : []), ...Object.keys(rest), ...(canBeReminded ? ['can'] : [])].join(
          ' ',
        ),
      ]),
    ),
  )
}
/** As if that time had passed. */
const later = (hours: number) =>
  database.query(
    `with asked as (update asked_emails set asked_at = asked_at - make_interval(hours => $1))
    update in_charge_emails set send_at = send_at - time, reminded_at = reminded_at - time, asked_at = asked_at - time
    from make_interval(hours => $1) as time`,
    [hours],
  )
const to = () => sent.map((each) => each.to.split('@')[0])
/** The ones that are still known, once the rest are forgotten. */
const left = async () => {
  await forgetWhoWasInCharge(database)
  const { rows } = await database.query('select email from in_charge_emails order by email')
  return rows.map((row) => row.email.split('@')[0])
}
/** What Marcos can do with the form. */
const give = (settings: object) =>
  ask('POST', '/api/manage/forms/delegates/members', { email: marcos.email, ...settings })
const codeOf = (message: Message) => /\?i=([\w-]+)/.exec(message.text)![1]!

describe('who is in charge of what is missing', () => {
  test('receives one email with all of theirs, each one with its link', async () => {
    await put({ l1: ['ana'], a1: ['ana', 'bruno'], all: ['ana'], l2: ['ana'] })
    await answer('l2')
    expect(await remind()).toEqual({ status: 200, body: { isDone: true } })
    expect(await people()).toEqual({ ana: 'isWaiting', bruno: 'isWaiting' })
    await send()
    expect(to()).toEqual(['ana', 'bruno'])
    const [ana] = sent
    expect(ana).toMatchObject({
      subject: 'Faltan grupos',
      fromName: 'Inés Robledo, de Universidad de Ejemplo',
      replyTo: { name: 'Inés Robledo', address: 'ines@example.org' },
    })
    const code = codeOf(ana!)
    expect(ana!.text).toBe(
      [
        'Universidad de Ejemplo\nRepresentantes',
        'Inés Robledo te recuerda que falta por enviar algo de lo que te encargas. Uno de cada grupo',
        'Hola:',
        '¿Nos lo envías?',
        [
          'Faltan por llegar:',
          '- Derecho 1\n  https://forms.example.org/delegates#campus=south&degree=law&group=l1',
          '- Arte 1\n  https://forms.example.org/delegates#campus=north&degree=art&group=a1',
          '- Delegación\n  https://forms.example.org/delegates#group=all',
        ].join('\n'),
        '--\nTe llega a ti porque apareces como responsable.\nSi ya lo has enviado, no tienes que hacer nada. ¿Tienes dudas? Contesta a este correo y le llegará a Inés Robledo.',
        `No quiero más correos de este formulario:\nhttps://forms.example.org/delegates/no-more-emails?i=${code}`,
      ].join('\n\n'),
    )
    expect(ana!.html).toContain(
      'href="https://forms.example.org/delegates#campus=south&amp;degree=law&amp;group=l1"',
    )
    expect(ana!.headers!['List-Unsubscribe']).toBe(
      `<https://forms.example.org/api/invitations/${code}/opt-out>`,
    )
    expect(codeOf(sent[1]!)).not.toBe(code)
    expect(await people()).toEqual({ ana: 'reminded', bruno: 'reminded' })
  })

  test('only of some of them, if it is said', async () => {
    await put({ l1: ['ana'], l2: ['bruno'], a1: ['ana'] })
    await remind(['l1'])
    await send()
    expect(to()).toEqual(['ana'])
    // It is the only one that it is going to receive today.
    expect(sent[0]!.text).toContain('Arte 1')
  })

  test('nobody receives two in a day', async () => {
    await put({ l1: ['ana'] })
    await remind()
    expect(await remind()).toEqual({ status: 409, body: { error: 'nobody_to_remind' } })
    await send()
    await later(23)
    expect((await remind()).status).toBe(409)
    await later(1)
    expect(await people()).toEqual({ ana: 'reminded can' })
    expect((await remind()).status).toBe(200)
    await send()
    expect(to()).toEqual(['ana', 'ana'])
  })

  test('nothing is sent if it has arrived meanwhile, or while the form is closed', async () => {
    await put({ l1: ['ana'], l2: ['bruno'] })
    await remind()
    await answer('l1')
    await ask('PATCH', '/api/manage/forms/delegates', { state: 'closed' })
    await send()
    expect(to()).toEqual([])
    await ask('PATCH', '/api/manage/forms/delegates', { state: 'open' })
    await send()
    expect(to()).toEqual(['bruno'])
    expect(await people()).toEqual({ ana: 'can', bruno: 'reminded' })
  })

  test('not of what has arrived, of what is not needed or if nobody is in charge', async () => {
    const nobody = { status: 409, body: { error: 'nobody_to_remind' } }
    expect(await remind()).toEqual(nobody)
    await put({ l1: ['ana'], l2: ['bruno'] })
    await answer('l1')
    await ask('PUT', `${expected}/group/not-needed`, { options: ['l2'], reason: 'No hay' })
    expect(await remind()).toEqual(nobody)
  })

  test('not if they are more than the ones of a day', async () => {
    await put({ l1: ['ana', 'bruno'], l2: ['carla', 'dani'] })
    expect(await remind()).toEqual({ status: 409, body: { error: 'too_many' } })
    expect((await remind(['l1'])).status).toBe(200)
    expect((await ask('GET', `${address}/proposal`)).body.left).toBe(1)
    await later(24)
    expect((await ask('GET', `${address}/proposal`)).body.left).toBe(3)
  })
})

describe('who does not want more emails', () => {
  test('says it with its link, and can change its mind', async () => {
    await put({ l1: ['ana'] })
    await remind()
    await send()
    const invitation = `/api/invitations/${codeOf(sent[0]!)}`
    expect((await ask('GET', invitation)).body).toMatchObject({ slug: 'delegates', hasOptedOut: false })
    expect((await ask('POST', `${invitation}/opt-out`)).status).toBe(204)
    await later(24)
    expect(await people()).toEqual({ ana: 'reminded hasOptedOut' })
    expect((await remind()).status).toBe(409)
    await ask('DELETE', `${invitation}/opt-out`)
    expect(await people()).toEqual({ ana: 'reminded can' })
    expect((await ask('POST', '/api/invitations/AAAA-BBBB-CCCC/opt-out')).status).toBe(404)
  })

  test('stays as it is, also without being in charge of anything. The others are forgotten', async () => {
    await put({ l1: ['ana', 'bruno'] })
    await remind()
    await send()
    await ask('POST', `/api/invitations/${codeOf(sent[0]!)}/opt-out`)
    await put({ l1: [] })
    // If it is put there again, it does not receive another one today.
    expect(await left()).toEqual(['ana', 'bruno'])
    await later(25)
    expect(await left()).toEqual(['ana'])
  })
})

test('why one could not be sent', async () => {
  await put({ l1: ['ana'], l2: ['bruno'] })
  failures['ana@example.org'] = { command: 'RCPT TO', responseCode: 550, response: '550 5.1.1 User unknown' }
  await remind()
  await send()
  expect(to()).toEqual(['bruno'])
  expect(await people()).toEqual({ ana: 'failure can', bruno: 'reminded' })
})

describe('before sending them', () => {
  test('it is seen as the first one is going to receive it, and can be tried', async () => {
    await put({ l2: ['bruno'], all: ['ana'] })
    expect((await ask('GET', expected)).body).toMatchObject({ canRemind: true })
    const { body: proposal } = await ask('GET', `${address}/proposal`)
    expect(proposal).toEqual({
      from: 'Inés Robledo, de Universidad de Ejemplo',
      subject: 'Recordatorio: Representantes',
      message:
        'Hola:\n\nTodavía no nos ha llegado lo que tienes debajo. ¿Nos lo puedes enviar?\n\nGracias,\nInés Robledo',
      left: 3,
    })
    const { body: html } = await ask('GET', `${address}/email`)
    expect(html).toContain('Derecho 2')
    expect(html).not.toContain('Delegación')
    // Or as who is in charge of one that has been chosen.
    expect((await ask('GET', `${address}/email?option=all`)).body).toContain('Delegación')
    // Once all of them have received theirs, it is still seen.
    await remind()
    await send()
    expect((await ask('GET', `${address}/email`)).body).toContain('Derecho 2')
    sent = []
    expect(await ask('POST', `${address}/trial`, mailing)).toEqual({ status: 200, body: { to: ines.email } })
    expect(sent[0]).toMatchObject({ to: ines.email, subject: 'Faltan grupos' })
    expect(sent[0]!.text).not.toContain('no-more-emails')
  })

  test('not if nobody can answer the form', async () => {
    await put({ l1: ['ana'] })
    await ask('PATCH', '/api/manage/forms/delegates', { state: 'closed' })
    expect((await ask('GET', expected)).body).toMatchObject({ canRemind: false })
    const closed = { status: 409, body: { error: 'not_open' } }
    expect(await ask('GET', `${address}/proposal`)).toEqual(closed)
    expect(await remind()).toEqual(closed)
  })
})

test('who sees all the submissions can remind it, and not who only sees some of them', async () => {
  await put({ l1: ['ana'] })
  await keepPerson(database, marcos)
  await give({ role: 'partial', part: { question: 'degree', options: ['law'] } })
  expect((await remind(undefined, marcos)).status).toBe(403)
  await give({ role: 'viewer' })
  expect((await remind(undefined, marcos)).status).toBe(200)
  await send()
  expect(sent[0]!.fromName).toBe('Marcos Vidal, de Universidad de Ejemplo')
})
