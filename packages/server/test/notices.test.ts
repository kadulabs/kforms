import type { Member, MemberList } from '@kaduforms/api'
import { type Form, newForm, newQuestion } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Email, Message } from '../src/email.ts'
import { sendNotices } from '../src/notices.ts'
import { startSending } from '../src/outbox.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, publicUrl, startApp, pretendEmail } from './start-app.ts'

const form: Form = { ...newForm('Salida al jardín botánico') }
form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'name', label: 'Nombre' }]

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let sent: Message[] = []
let isWorking = true
const email: Email = {
  send: async (message) => {
    if (!isWorking) throw new Error('It does not answer')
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
  await keepPerson(database, marcos)
  sent = []
  isWorking = true
})

const members = '/api/manage/forms/trip/members'
const ask = async (
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  url: string,
  {
    account = ines,
    payload,
    from = app,
  }: { account?: typeof ines; payload?: object; from?: typeof app } = {},
) => from.inject({ method, url, headers: await headersOf(database, account), ...(payload && { payload }) })
const listed = async (from = app): Promise<Member[]> =>
  ((await ask('GET', members, { from })).json() as MemberList).members
const share = (address: string) => ask('POST', members, { payload: { email: address, role: 'viewer' } })
const choose = async (address: string, isNotified = true) => {
  const { id } = (await listed()).find((member) => member.email === address)!
  return ask('PATCH', `${members}/${id}`, { payload: { isNotified } })
}
const answer = async (times = 1) => {
  for (let time = 0; time < times; time += 1) {
    const payload = { version: 1, key: crypto.randomUUID(), answers: { name: 'Un secreto' } }
    const response = await app.inject({ method: 'POST', url: '/api/forms/trip/submissions', payload })
    expect(response.statusCode).toBe(201)
  }
}
/** As if that time had passed. */
const later = (minutes: number) =>
  database.query('update notices set send_at = send_at - make_interval(mins => $1)', [minutes])

describe('who receives an email with each submission', () => {
  test('at the beginning, nobody', async () => {
    expect((await listed()).map(({ isNotified }) => isNotified)).toEqual([false])
    await answer()
    await sendNotices(sender())
    expect(sent).toEqual([])
  })

  test('who has been chosen, until somebody changes its mind', async () => {
    await share('marcos@example.org')
    expect((await choose('ines@example.org')).json().members).toMatchObject([
      { email: 'ines@example.org', isNotified: true },
      { email: 'marcos@example.org', isNotified: false },
    ])
    await choose('marcos@example.org')
    // Twice is the same as once.
    await choose('marcos@example.org')
    expect((await ask('GET', '/api/manage/forms/trip')).json().notified).toBe(2)
    await answer()
    await sendNotices(sender())
    expect(sent.map(({ to }) => to).toSorted()).toEqual(['ines@example.org', 'marcos@example.org'])

    await choose('ines@example.org', false)
    await answer()
    await later(15)
    await sendNotices(sender())
    expect(sent.slice(2).map(({ to }) => to)).toEqual(['marcos@example.org'])
  })

  test('nobody that can no longer see them, also with something to send', async () => {
    await share('marcos@example.org')
    await choose('marcos@example.org')
    await answer()
    const [, { id }] = (await listed()) as [Member, Member]
    await ask('DELETE', `${members}/${id}`)
    await sendNotices(sender())
    expect(sent).toEqual([])
  })

  test('nobody that has not entered, or whose address has not been checked', async () => {
    await share('nuria@example.org')
    const invited = (await listed()).find(({ name }) => !name)!
    expect(invited.isNotified).toBeUndefined()
    expect((await choose('nuria@example.org')).json()).toEqual({ error: 'cannot_be_notified' })

    await choose('ines@example.org')
    await answer()
    const account = { ...ines, isEmailVerified: false }
    const [owner] = ((await ask('GET', members, { account })).json() as MemberList).members
    expect(owner!.isNotified).toBeUndefined()
    const payload = { isNotified: true }
    expect((await ask('PATCH', `${members}/${owner!.id}`, { account, payload })).statusCode).toBe(409)
    await sendNotices(sender())
    expect(sent).toEqual([])
  })

  test('its owner chooses for everybody, and the others only for themselves', async () => {
    await share('marcos@example.org')
    const [owner, other] = (await listed()) as [Member, Member]
    const payload = { isNotified: true }
    const refused = await ask('PATCH', `${members}/${owner.id}`, { account: marcos, payload })
    expect([refused.statusCode, refused.json()]).toEqual([403, { error: 'not_yours' }])
    const accepted = await ask('PATCH', `${members}/${other.id}`, { account: marcos, payload })
    expect(accepted.statusCode).toBe(200)
    // It does not know whether the others are told.
    expect((accepted.json() as MemberList).members.map(({ isNotified }) => isNotified)).toEqual([
      undefined,
      true,
    ])
    expect((await ask('PATCH', `${members}/${crypto.randomUUID()}`, { payload })).statusCode).toBe(409)
    // Who only sees them does not know who is told.
    expect((await ask('GET', '/api/manage/forms/trip', { account: marcos })).json()).not.toHaveProperty(
      'notified',
    )
  })

  test('without a server of email, nobody can be chosen', async () => {
    const without = startApp(database)
    const [owner] = (await listed(without)) as [Member]
    expect(owner).not.toHaveProperty('isNotified')
    const payload = { isNotified: true }
    const refused = await ask('PATCH', `${members}/${owner.id}`, { payload, from: without })
    expect(refused.statusCode).toBe(409)
    expect((await ask('GET', '/api/manage/forms/trip', { from: without })).json()).not.toHaveProperty(
      'notified',
    )
    await without.close()
  })
})

describe('the email', () => {
  test('says that something has arrived, but not what', async () => {
    await share('marcos@example.org')
    await choose('marcos@example.org')
    await answer()
    await sendNotices(sender())
    const [{ to, subject, text }] = sent as [Message]
    expect([to, subject]).toEqual(['marcos@example.org', 'Respuesta nueva en «Salida al jardín botánico»'])
    expect(text).toContain('Hola, Marcos Vidal:')
    expect(text).toContain('https://forms.example.org/manage/trip\n')
    expect(text).toContain('quita la marca en:\nhttps://forms.example.org/manage/trip/members')
    expect(text).not.toContain('secreto')
  })

  test('the ones that arrive in the next minutes go together', async () => {
    await choose('ines@example.org')
    await answer()
    await sendNotices(sender())
    await answer(3)
    await later(14)
    await sendNotices(sender())
    expect(sent).toHaveLength(1)
    await later(1)
    await sendNotices(sender())
    expect(sent.map(({ subject }) => subject)).toEqual([
      'Respuesta nueva en «Salida al jardín botánico»',
      '3 respuestas nuevas en «Salida al jardín botánico»',
    ])
    // And then there is nothing else to send.
    await later(60)
    await sendNotices(sender())
    expect(sent).toHaveLength(2)
  })

  test('the same submission sent twice is one', async () => {
    await choose('ines@example.org')
    const payload = { version: 1, key: crypto.randomUUID(), answers: {} }
    for (const expected of [201, 200]) {
      const response = await app.inject({ method: 'POST', url: '/api/forms/trip/submissions', payload })
      expect(response.statusCode).toBe(expected)
    }
    await sendNotices(sender())
    expect(sent.map(({ subject }) => subject)).toEqual(['Respuesta nueva en «Salida al jardín botánico»'])
  })

  test('if it cannot be sent, it waits longer each time, and nothing is lost', async () => {
    await choose('ines@example.org')
    await answer()
    isWorking = false
    await expect(sendNotices(sender())).rejects.toThrow('It does not answer')
    // Not yet: it would insist without stopping.
    await sendNotices(sender())
    await later(1)
    await expect(sendNotices(sender())).rejects.toThrow('It does not answer')
    await answer()
    isWorking = true
    await later(1)
    await sendNotices(sender())
    expect(sent).toEqual([])
    await later(1)
    await sendNotices(sender())
    expect(sent.map(({ subject }) => subject)).toEqual(['2 respuestas nuevas en «Salida al jardín botánico»'])
  })

  test('two servers do not send the same one', async () => {
    await share('marcos@example.org')
    await choose('ines@example.org')
    await choose('marcos@example.org')
    await answer()
    await Promise.all([sendNotices(sender()), sendNotices(sender()), sendNotices(sender())])
    expect(sent.map(({ to }) => to).toSorted()).toEqual(['ines@example.org', 'marcos@example.org'])
  })

  test('to stop waits for the one that is being sent', async () => {
    const problems: unknown[] = []
    const stop = startSending(sender(), (error) => problems.push(error))
    await stop()
    expect(problems).toEqual([])
  })
})
