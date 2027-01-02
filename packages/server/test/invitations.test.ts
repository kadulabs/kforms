import type { InvitationTable } from '@kaduforms/api'
import { type Form, newForm, newQuestion } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Email, Message } from '../src/email.ts'
import { forgetRemoved } from '../src/invitees.ts'
import { refusalOf, sendInvitations } from '../src/mailings.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, publicUrl, startApp } from './start-app.ts'

const form: Form = {
  ...newForm('Jornadas de ciencia en la calle'),
  description: 'El 17 y el 18 de abril, en el Campus Norte.\n\nEs gratis.',
}
form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'name', label: 'Nombre' }]

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let sent: Message[] = []
/** What happens with some addresses. */
let failures: Record<string, object> = {}
const email: Email = {
  send: async (message) => {
    const failure = failures[message.to] ?? failures.all
    if (failure) throw Object.assign(new Error('No'), failure)
    sent.push(message)
  },
}
const sender = () => ({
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
  app = startApp(database, { email, invitationsPerDay: 10 })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions, mailings, invitees cascade')
  await publishForm(database, 'fair', form, await keepPerson(database, ines))
  await keepPerson(database, marcos)
  sent = []
  failures = {}
})

const address = '/api/manage/forms/fair/invitations'
const ask = async (
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  url: string,
  payload?: object,
  { account = ines, from = app }: { account?: typeof ines; from?: typeof app } = {},
) => from.inject({ method, url, headers: await headersOf(database, account), ...(payload && { payload }) })
const table = async (query = '') => (await ask('GET', `${address}${query}`)).json() as InvitationTable
const mailing = { subject: 'Ven a las jornadas', message: 'Hola:\n\nNos gustaría verte.' }
const invite = (...emails: string[]) => ask('POST', address, { ...mailing, emails })
const remind = () => ask('POST', `${address}/reminders`, { ...mailing, subject: 'Recordatorio' })
const set = (payload: object) => ask('PATCH', '/api/manage/forms/fair', payload)
const people = (total: number) => Array.from({ length: total }, (_, index) => `person-${index}@example.org`)
/** What there is in the link that somebody has received. */
const codeOf = (to: string) => /\?i=([\w-]+)/.exec(sent.findLast((each) => each.to === to)!.text)![1]!
const answer = async (invitation?: string, account?: typeof ines) => {
  const payload = {
    version: 1,
    key: crypto.randomUUID(),
    answers: { name: 'Ana' },
    ...(invitation && { invitation }),
    ...(account && { isAnonymous: false }),
  }
  const headers = account ? await headersOf(database, account) : {}
  return app.inject({ method: 'POST', url: '/api/forms/fair/submissions', headers, payload })
}
/** As if that time had passed. */
const later = (hours: number) =>
  database.query(
    `with asked as (update asked_emails set asked_at = asked_at - make_interval(hours => $1))
    update invitees set send_at = send_at - time, invited_at = invited_at - time, reminded_at = reminded_at - time,
      removed_at = removed_at - time from make_interval(hours => $1) as time`,
    [hours],
  )
/** Of what a server of email answers. */
const said = (command: string, response: string) =>
  refusalOf({ command, response, responseCode: Number(response.slice(0, 3)) })
const statesOf = ({ invitees }: InvitationTable) =>
  Object.fromEntries(invitees.map(({ email: whole, state }) => [whole.split('@')[0], state]))

describe('who is invited', () => {
  test('receives an email of its own, with what the form is about and how to answer', async () => {
    expect((await invite('Ana@Example.org', 'ana@example.org', 'leo@example.org')).json()).toMatchObject({
      invited: 2,
      answered: 0,
      states: { waiting: 2 },
      sending: { isReminder: false, sent: 0, total: 2 },
      canRemind: false,
    })
    await sendInvitations(sender())
    expect(sent.map(({ to }) => to)).toEqual(['ana@example.org', 'leo@example.org'])
    expect(sent[0]).toMatchObject({
      subject: 'Ven a las jornadas',
      fromName: 'Inés Robledo, de Universidad de Ejemplo',
      replyTo: { name: 'Inés Robledo', address: 'ines@example.org' },
    })
    const code = codeOf('ana@example.org')
    expect(code).toMatch(/^[2-9B-Z]{4}-[2-9B-Z]{4}-[2-9B-Z]{4}$/)
    expect(codeOf('leo@example.org')).not.toBe(code)
    expect(sent[0]!.text).toBe(
      [
        'Universidad de Ejemplo\nJornadas de ciencia en la calle',
        'Inés Robledo te invita a responder. El 17 y el 18 de abril, en el Campus Norte.',
        'Hola:',
        'Nos gustaría verte.',
        `Responder:\nhttps://forms.example.org/fair?i=${code}`,
        '--\nEste enlace es sólo para ti. Quien te invita sabrá si has respondido.\n¿Tienes dudas? Contesta a este correo y le llegará a Inés Robledo.',
        `No quiero más correos de este formulario:\nhttps://forms.example.org/fair/no-more-emails?i=${code}`,
      ].join('\n\n'),
    )
    expect(sent[0]!.headers).toEqual({
      'List-Unsubscribe': `<https://forms.example.org/api/invitations/${code}/opt-out>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    })
    expect(statesOf(await table())).toEqual({ ana: 'unanswered', leo: 'unanswered' })
    // Nobody receives it twice.
    await later(48)
    await invite('ana@example.org')
    await sendInvitations(sender())
    expect(sent).toHaveLength(2)
  })

  test('is known to have answered by its link, and nothing says which one its submission is', async () => {
    await invite('ana@example.org', 'leo@example.org')
    await sendInvitations(sender())
    expect((await answer()).statusCode).toBe(201)
    expect(statesOf(await table())).toEqual({ ana: 'unanswered', leo: 'unanswered' })
    expect((await answer(codeOf('leo@example.org'))).statusCode).toBe(201)
    expect(await table()).toMatchObject({ invited: 2, answered: 1, states: { unanswered: 1 } })
    expect(statesOf(await table())).toEqual({ ana: 'unanswered', leo: 'answered' })
    const { rows } = await database.query('select * from submissions')
    expect(JSON.stringify(rows)).not.toContain(codeOf('leo@example.org'))
    // One of another form, or that does not exist, is not a problem.
    expect((await answer('2222-2222-2222')).statusCode).toBe(201)
  })

  test('is also known by its account, if the form asks for it', async () => {
    await set({ needsAccount: true })
    await invite('Marcos@example.org', 'leo@example.org')
    await sendInvitations(sender())
    expect((await answer(undefined, marcos)).statusCode).toBe(201)
    expect(statesOf(await table())).toEqual({ leo: 'unanswered', marcos: 'answered' })
    // It had answered before being invited.
    await database.query('delete from invitees')
    await invite('marcos@example.org')
    expect(statesOf(await table())).toEqual({ marcos: 'answered' })
  })

  test('with a time limit, since it begins', async () => {
    await set({ timeLimit: 30 })
    await invite('ana@example.org')
    await sendInvitations(sender())
    const payload = { invitation: codeOf('ana@example.org') }
    const begun = await app.inject({ method: 'POST', url: '/api/forms/fair/attempts', payload })
    expect(begun.statusCode).toBe(200)
    expect(statesOf(await table())).toEqual({ ana: 'answered' })
  })

  test('is searched, and seen by how it is', async () => {
    await invite(...people(3), 'ana@example.org')
    await sendInvitations(sender())
    await answer(codeOf('person-1@example.org'))
    expect(statesOf(await table('?search=PERSON'))).toEqual({
      'person-0': 'unanswered',
      'person-1': 'answered',
      'person-2': 'unanswered',
    })
    expect(await table('?state=answered&page=7')).toMatchObject({ found: 1, page: 1, invited: 4 })
    expect(await table('?search=%25')).toMatchObject({ found: 0, invited: 4 })
  })
})

describe('what cannot be done', () => {
  test('only its owner invites, and sees who it has invited', async () => {
    await ask('POST', '/api/manage/forms/fair/members', { email: marcos.email, role: 'viewer' })
    for (const [method, url] of [
      ['GET', address],
      ['POST', address],
      ['GET', `${address}/proposal`],
      ['GET', `${address}/email`],
      ['POST', `${address}/reminders`],
    ] as const) {
      const response = await ask(
        method,
        url,
        method === 'POST' ? { ...mailing, emails: ['a@example.org'] } : undefined,
        { account: marcos },
      )
      expect(response.statusCode).toBe(403)
    }
  })

  test('more than what there is for a day, in all the forms of the same person', async () => {
    expect((await invite(...people(11))).json()).toEqual({ error: 'too_many' })
    expect((await table()).invited).toBe(0)
    await invite(...people(8))
    await publishForm(database, 'other', form, await keepPerson(database, ines))
    const other = '/api/manage/forms/other/invitations'
    expect((await ask('GET', `${other}/proposal`)).json()).toMatchObject({ left: 2 })
    expect((await ask('POST', other, { ...mailing, emails: people(3) })).statusCode).toBe(409)
    // Who had already been invited does not count.
    expect((await invite(...people(10))).statusCode).toBe(200)
    await later(25)
    expect((await ask('POST', other, { ...mailing, emails: people(3) })).statusCode).toBe(200)
  })

  test('to a form that nobody can answer, or without a server of email', async () => {
    await set({ state: 'closed' })
    expect((await invite('ana@example.org')).json()).toEqual({ error: 'not_open' })
    expect((await ask('GET', `${address}/proposal`)).statusCode).toBe(409)
    await set({ state: 'open' })
    const without = startApp(database)
    const payload = { ...mailing, emails: ['ana@example.org'] }
    expect((await ask('POST', address, payload, { from: without })).json()).toEqual({ error: 'no_email' })
    await without.close()
  })

  test('with something that is not an address, or without a subject', async () => {
    expect((await invite('ana@example.org', 'Colegio Los Olmos')).statusCode).toBe(422)
    const blank = { ...mailing, subject: '  ', emails: ['ana@example.org'] }
    expect((await ask('POST', address, blank)).statusCode).toBe(400)
    expect((await table()).invited).toBe(0)
  })

  test('in the trash, its invitations go with it', async () => {
    await invite('ana@example.org')
    const { id } = (await ask('DELETE', '/api/manage/forms/fair')).json()
    await sendInvitations(sender())
    expect(sent).toEqual([])
    expect((await ask('DELETE', `/api/manage/trash/${id}`)).statusCode).toBe(200)
    expect((await database.query('select from invitees')).rowCount).toBe(0)
  })

  test('while it is closed, what was waiting is not sent', async () => {
    await invite('ana@example.org')
    await set({ state: 'closed' })
    await sendInvitations(sender())
    expect(sent).toEqual([])
    await set({ state: 'open' })
    await sendInvitations(sender())
    expect(sent).toHaveLength(1)
  })
})

describe('before sending them', () => {
  test('it is said who has already been invited, and who could not answer', async () => {
    await invite('ana@example.org')
    const check = async (...emails: string[]) => (await ask('POST', `${address}/check`, { emails })).json()
    expect(await check('Ana@example.org', 'leo@example.org')).toEqual({
      invited: ['Ana@example.org'],
      notAllowed: [],
    })
    await set({ needsAccount: true, isLimited: true })
    await ask('POST', '/api/manage/forms/fair/allowlist', { emails: ['nuria@example.org'] })
    const emails = ['ana@example.org', 'nuria@example.org', 'leo@example.org', 'ines@example.org']
    expect(await check(...emails)).toEqual({
      invited: ['ana@example.org'],
      notAllowed: ['leo@example.org', 'ines@example.org'],
    })
    // It is not known in which groups is who has never entered.
    await ask('POST', '/api/manage/forms/fair/allowlist', { group: 'form-creators' })
    await database.query(`update users set groups = '{form-creators}' where email = 'ines@example.org'`)
    expect(await check(...emails, 'marcos@example.org')).toMatchObject({ notAllowed: ['marcos@example.org'] })
    expect((await ask('GET', `${address}/proposal`)).json()).toMatchObject({
      allowed: ['nuria@example.org'],
      groups: 1,
    })
  })

  test('something to begin with is proposed, in the language of the form', async () => {
    expect((await ask('GET', `${address}/proposal`)).json()).toEqual({
      from: 'Inés Robledo, de Universidad de Ejemplo',
      subject: 'Jornadas de ciencia en la calle: te invitamos a responder',
      message: 'Hola:\n\nNos gustaría contar con tu respuesta.\n\nGracias,\nInés Robledo',
      allowed: [],
      groups: 0,
      left: 10,
    })
    await publishForm(database, 'fair', { ...form, language: 'ca' })
    expect((await ask('GET', `${address}/proposal?reminder=true`)).json()).toMatchObject({
      subject: 'Recordatori: Jornadas de ciencia en la calle',
    })
  })

  test('how it is, and one to oneself that does not invite anybody', async () => {
    const seen = await ask('GET', `${address}/email`)
    expect(seen.headers['content-type']).toBe('text/html; charset=utf-8')
    expect(seen.headers['content-security-policy']).toMatch(/style-src 'unsafe-inline'/)
    expect(seen.body).toContain('Inés Robledo te invita a responder.')
    const tried = await ask('POST', `${address}/trial`, { ...mailing, isReminder: false })
    expect(tried.json()).toEqual({ to: 'ines@example.org' })
    expect(sent[0]!.text).toContain('https://forms.example.org/manage/fair/preview')
    expect(sent[0]!.headers).toBeUndefined()
    expect((await table()).invited).toBe(0)
    failures = { all: { code: 'ESOCKET' } }
    expect((await ask('POST', `${address}/trial`, { ...mailing, isReminder: false })).statusCode).toBe(502)
  })
})

describe('the reminders', () => {
  test('go to who has not answered, a day after the last one', async () => {
    await invite(...people(3), 'full@example.org')
    failures = { 'full@example.org': { command: 'RCPT TO', responseCode: 552 } }
    await sendInvitations(sender())
    expect((await remind()).json()).toEqual({ error: 'nobody_to_remind' })
    await later(25)
    await answer(codeOf('person-0@example.org'))
    const code = codeOf('person-1@example.org')
    await app.inject({ method: 'POST', url: `/api/invitations/${code}/opt-out` })
    expect(await table()).toMatchObject({ canRemind: true, toRemind: 1 })
    sent = []
    expect((await remind()).json()).toMatchObject({
      canRemind: false,
      sending: { isReminder: true, sent: 0, total: 1 },
    })
    await sendInvitations(sender())
    expect(sent.map(({ to }) => to)).toEqual(['person-2@example.org'])
    expect(sent[0]!.text).toContain('Inés Robledo te recuerda que aún puedes responder.')
    expect(sent[0]!.text).toContain('Si ya respondiste con otro enlace, no tienes que hacer nada.')
    const reminded = (await table()).invitees.filter(({ remindedAt }) => remindedAt)
    expect(reminded.map(({ email: to }) => to)).toEqual(['person-2@example.org'])
    expect((await remind()).statusCode).toBe(409)
  })

  test('do not go to who answers while they are on their way', async () => {
    await invite('ana@example.org')
    await sendInvitations(sender())
    await later(25)
    await remind()
    await answer(codeOf('ana@example.org'))
    sent = []
    await sendInvitations(sender())
    expect(sent).toEqual([])
    expect((await table()).sending).toBeUndefined()
  })
})

describe('the ones that cannot be sent', () => {
  test('say why, and can be tried again', async () => {
    failures = {
      'nobody@example.org': { command: 'RCPT TO', responseCode: 550, response: '550 5.1.1 User unknown' },
      'busy@example.org': { command: 'RCPT TO', responseCode: 451, response: '451 4.7.1 Greylisted' },
    }
    await invite('nobody@example.org', 'busy@example.org', 'ana@example.org')
    await sendInvitations(sender())
    expect(sent.map(({ to }) => to)).toEqual(['ana@example.org'])
    const { invitees, states } = await table()
    expect(states).toEqual({ failed: 1, waiting: 1, unanswered: 1 })
    const [busy, nobody] = [invitees[1]!, invitees[2]!]
    expect(nobody).toMatchObject({ state: 'failed', failure: 'unknown' })
    expect(busy).toMatchObject({ email: 'busy@example.org', state: 'waiting' })
    failures = {}
    await ask('POST', `${address}/${nobody.id}/again`)
    await later(1)
    await sendInvitations(sender())
    expect((await table()).states).toEqual({ unanswered: 3 })
  })

  test('if the server does not work, the rest wait, and nobody is said to have a wrong address', async () => {
    failures = { all: { code: 'EAUTH', command: 'AUTH PLAIN', responseCode: 535 } }
    await invite(...people(3))
    await expect(sendInvitations(sender())).rejects.toThrow('No')
    await sendInvitations(sender())
    expect((await table()).states).toEqual({ waiting: 3 })
    failures = {}
    await later(1)
    await sendInvitations(sender())
    expect(sent).toHaveLength(3)
  })

  test('what a server says', () => {
    expect(said('RCPT TO', '550 5.1.1 <a@b.c> User unknown')).toEqual({ failure: 'unknown', isForEver: true })
    expect(said('RCPT TO', '550 No such user')).toEqual({ failure: 'unknown', isForEver: true })
    expect(said('RCPT TO', '550 5.7.1 Blocked')).toEqual({ failure: 'refused', isForEver: true })
    expect(said('RCPT TO', '452 4.2.2 Over quota')).toEqual({ failure: 'full', isForEver: false })
    expect(said('DATA', '554 5.7.1 Spam')).toEqual({ failure: 'refused', isForEver: true })
    expect(said('MAIL FROM', '550 5.1.8 Bad sender')).toBeUndefined()
    expect(refusalOf(new Error('ECONNREFUSED'))).toBeUndefined()
  })
})

describe('who does not want more emails', () => {
  test('says it from its own program of email, or in a page, and can change its mind', async () => {
    await invite('ana@example.org')
    await sendInvitations(sender())
    const url = `/api/invitations/${codeOf('ana@example.org')}`
    expect((await app.inject(url)).json()).toMatchObject({
      slug: 'fair',
      title: 'Jornadas de ciencia en la calle',
      hasOptedOut: false,
      isClosed: false,
    })
    const oneClick = await app.inject({
      method: 'POST',
      url: `${url}/opt-out`,
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      payload: 'List-Unsubscribe=One-Click',
    })
    expect(oneClick.statusCode).toBe(204)
    expect((await app.inject(url)).json()).toMatchObject({ hasOptedOut: true })
    expect((await table()).states).toEqual({ opted_out: 1 })
    await later(25)
    expect((await remind()).statusCode).toBe(409)
    // It cannot be taken away: it could be invited again without knowing it.
    const [invitee] = (await table()).invitees
    await ask('DELETE', `${address}/${invitee!.id}`)
    expect((await table()).invited).toBe(1)

    expect((await app.inject({ method: 'DELETE', url: `${url}/opt-out` })).statusCode).toBe(204)
    expect((await table()).states).toEqual({ unanswered: 1 })
    expect((await app.inject('/api/invitations/2222-2222-2222')).statusCode).toBe(404)
  })
})

describe('who is taken away', () => {
  test('is not written to, and can come back until the next day', async () => {
    await invite('ana@example.org', 'leo@example.org')
    const [ana] = (await table()).invitees
    expect((await ask('DELETE', `${address}/${ana!.id}`)).json()).toMatchObject({ invited: 1 })
    await sendInvitations(sender())
    expect(sent.map(({ to }) => to)).toEqual(['leo@example.org'])
    await ask('POST', `${address}/${ana!.id}/restore`)
    await sendInvitations(sender())
    expect(statesOf(await table())).toEqual({ ana: 'unanswered', leo: 'unanswered' })

    await ask('DELETE', `${address}/${ana!.id}`)
    await forgetRemoved(database)
    await later(25)
    await forgetRemoved(database)
    await ask('POST', `${address}/${ana!.id}/restore`)
    expect(await table()).toMatchObject({ invited: 1 })
    expect((await database.query('select from invitees')).rowCount).toBe(1)
  })
})

/** As if they had answered. */
const mark = (...emails: string[]) =>
  database.query('update invitees set has_answered = true where email = any($1)', [emails])

/** What is seen after reminding it to the only one that has been invited. */
const remindOne = async (to: string) => {
  await database.query('truncate invitees, mailings cascade')
  await invite(to)
  await sendInvitations(sender())
  await later(25)
  sent = []
  const waiting = (await remind()).json() as InvitationTable
  await sendInvitations(sender())
  return { waiting: waiting.sending, after: (await table()).canRemind, received: sent.length }
}

describe('in an anonymous form', () => {
  beforeEach(async () => {
    await set({ needsAccount: true, isAnonymous: true, isOnce: true })
  })

  test('how many have answered goes up in steps of three, and with fewer it is not said', async () => {
    await invite(...people(8))
    await sendInvitations(sender())
    const seen = []
    for (const person of people(7)) {
      // oxlint-disable-next-line no-await-in-loop -- one after another
      await mark(person)
      // oxlint-disable-next-line no-await-in-loop
      seen.push((await table()).answered)
    }
    expect(seen).toEqual([undefined, undefined, 3, 3, 3, 6, 6])
  })

  test('to invite who had already answered does not say it', async () => {
    await answer(undefined, marcos)
    await invite(...people(5), marcos.email)
    await sendInvitations(sender())
    await mark(...people(2))
    expect(await table()).not.toHaveProperty('answered')
    await mark(...people(3))
    expect((await table()).answered).toBe(3)
    await later(25)
    await remind()
    sent = []
    await sendInvitations(sender())
    expect(sent.map(({ to }) => to)).toEqual(people(5).slice(3))
  })

  test('a reminder says nothing of a single person', async () => {
    await answer(undefined, marcos)
    const [answered, missing] = [await remindOne(marcos.email), await remindOne('ana@example.org')]
    expect([answered.received, missing.received]).toEqual([0, 1])
    expect({ ...answered, received: 1 }).toEqual(missing)
  })

  test('nothing says who has answered: only how many, if they are not a few', async () => {
    await invite(...people(5), marcos.email)
    await sendInvitations(sender())
    expect(sent[0]!.text).toContain('pero no si tú lo has hecho')
    expect((await answer(undefined, marcos)).statusCode).toBe(201)
    await mark('person-3@example.org', 'person-4@example.org')
    const seen = await table()
    expect(seen).toMatchObject({ isAnonymous: true, invited: 6, answered: 3, states: { sent: 6 } })
    expect(new Set(seen.invitees.map(({ state }) => state))).toEqual(new Set(['sent']))
    expect((await table('?state=answered')).found).toBe(0)

    // How many are on their way would say how many are missing, and who has one, that it has not answered.
    await later(25)
    expect((await table()).canRemind).toBe(true)
    sent = []
    failures = { 'person-0@example.org': { command: 'RCPT TO', responseCode: 550 } }
    const reminding = (await remind()).json() as InvitationTable
    expect(reminding.sending).toEqual({ isReminder: true })
    expect(reminding.toRemind).toBeUndefined()
    await sendInvitations(sender())
    expect(sent.map(({ to }) => to)).toEqual(people(3).slice(1))
    const after = await table()
    expect(after.states).toEqual({ sent: 6 })
    expect(after.invitees.every((each) => !each.remindedAt && !each.failure)).toBe(true)
  })

  test('with fewer than five that have received it, not even how many', async () => {
    failures = { 'person-4@example.org': { command: 'RCPT TO', responseCode: 550 } }
    await invite(...people(5))
    await sendInvitations(sender())
    expect(await table()).not.toHaveProperty('answered')
    // That there is nobody to remind would say that all have answered.
    await later(25)
    await database.query('update invitees set has_answered = true')
    expect((await remind()).statusCode).toBe(200)
  })

  test('who is taken away is still counted, without its address', async () => {
    await invite(...people(6))
    await sendInvitations(sender())
    await mark(...people(3))
    const before = await table()
    await ask('DELETE', `${address}/${before.invitees[0]!.id}`)
    expect(await table()).toMatchObject({ invited: 6, answered: 3, found: 5 })
    await later(25)
    await forgetRemoved(database)
    expect(await table()).toMatchObject({ invited: 6, answered: 3, found: 5 })
    const { rows } = await database.query('select email from invitees where email is null')
    expect(rows).toHaveLength(1)
  })

  test('it cannot stop being it: the emails said that it was', async () => {
    expect((await set({ isAnonymous: false })).statusCode).toBe(200)
    await set({ isAnonymous: true })
    await invite('ana@example.org')
    expect((await set({ isAnonymous: false })).json()).toEqual({ error: 'told_anonymous' })
    expect((await set({ needsAccount: false })).json()).toEqual({ error: 'told_anonymous' })
    expect((await set({ isOnce: false })).statusCode).toBe(200)
  })
})
