import type { ManagedFormList, MemberList, NewHandover } from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { sendAccess } from '../src/access-emails.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Email, Message } from '../src/email.ts'
import { endHandovers } from '../src/handovers.ts'
import type { Account } from '../src/identity.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, publicUrl, startApp } from './start-app.ts'

const form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Salida al jardín botánico',
  contact: 'botanica@example.org',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'name', type: 'text', label: 'Nombre' }] }],
    },
  ],
} as unknown as Form
const garden = 'Servicio de Jardines'
const nuria: Account = {
  subject: 'nuria',
  name: 'Nuria Casal',
  email: 'nuria@example.org',
  isEmailVerified: true,
  groups: [garden],
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let sent: Message[] = []
const email: Email = { send: async (message) => void sent.push(message) }
const sendAll = async () => {
  sent = []
  const institution = 'Universidad de Ejemplo'
  await sendAccess({ database, email, institution, publicUrl, timeZone: 'Europe/Madrid' })
  return sent
}

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { email })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'trip', form, await keepPerson(database, ines))
  for (const account of [marcos, nuria]) await keepPerson(database, account)
})

const managed = '/api/manage/forms/trip'
const ask = async (
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  account = ines,
  payload?: object,
) => app.inject({ method, url, headers: await headersOf(database, account), ...(payload && { payload }) })
const handOver = (to: NewHandover, account = ines) => ask('PUT', `${managed}/handover`, account, to)
const accept = (account = marcos) => ask('POST', '/api/handovers/trip/accept', account)
const decline = (account = marcos) => ask('POST', '/api/handovers/trip/decline', account)
const list = async (account = ines) => (await ask('GET', `${managed}/members`, account)).json() as MemberList
const mine = async (account: Account) =>
  (await ask('GET', '/api/manage/forms', account)).json() as ManagedFormList
const roleOf = async (account: Account) => (await mine(account)).forms[0]?.role
const toMarcos = { email: 'Marcos@example.org', roleAfter: 'editor' } as const
const endNow = () => database.query("update handovers set until = now() - interval '1 minute'")

describe('to another person', () => {
  test('it is whose it was until it is accepted, and then what who had it can do is what it chose', async () => {
    expect((await handOver(toMarcos)).json()).toEqual({ isDone: false })
    expect((await list()).handover).toEqual({
      to: 'Marcos Vidal',
      isGroup: false,
      until: expect.any(String),
    })
    expect([await roleOf(ines), await roleOf(marcos)]).toEqual(['owner', undefined])
    const { handovers } = await mine(marcos)
    expect(handovers).toEqual([
      { slug: 'trip', title: form.title, by: 'Inés Robledo', until: expect.any(String) },
    ])
    expect((await accept()).statusCode).toBe(200)
    expect([await roleOf(ines), await roleOf(marcos)]).toEqual(['editor', 'owner'])
    expect((await mine(ines)).forms[0]).toMatchObject({ slug: 'trip', owner: 'Marcos Vidal' })
    expect((await list(marcos)).handover).toBeUndefined()
    expect((await accept()).statusCode).toBe(404)
  })

  test('who had it can stay only to see it, or leave it', async () => {
    await handOver({ email: 'marcos@example.org', roleAfter: 'viewer' })
    await accept()
    expect(await roleOf(ines)).toBe('viewer')
    await handOver({ email: 'ines@example.org' }, marcos)
    await accept(ines)
    expect([await roleOf(ines), await roleOf(marcos)]).toEqual(['owner', undefined])
  })

  test('it can be asked to somebody that has not entered yet', async () => {
    await handOver({ email: 'Eva@example.org', roleAfter: 'editor' })
    expect((await list()).handover).toMatchObject({ to: 'eva@example.org' })
    const eva = { ...marcos, subject: 'eva', name: 'Eva Prado', email: 'Eva@Example.org' }
    await keepPerson(database, { ...eva, isEmailVerified: false })
    expect((await accept({ ...eva, isEmailVerified: false })).statusCode).toBe(404)
    await keepPerson(database, eva)
    expect((await ask('GET', '/api/session', eva)).json()).toMatchObject({ managesForms: true })
    expect((await accept(eva)).statusCode).toBe(200)
    expect(await roleOf(eva)).toBe('owner')
  })

  test('before accepting it, it is seen what it is', async () => {
    await ask('POST', `${managed}/members`, ines, { email: 'nuria@example.org', role: 'viewer' })
    await ask('POST', `${managed}/members`, ines, { email: 'eva@example.org', role: 'viewer' })
    await ask('POST', `${managed}/members`, ines, { group: garden, role: 'viewer' })
    await handOver(toMarcos)
    expect((await ask('GET', '/api/handovers/trip', marcos)).json()).toEqual({
      slug: 'trip',
      title: form.title,
      by: 'Inés Robledo',
      byEmail: 'ines@example.org',
      roleAfter: 'editor',
      until: expect.any(String),
      state: 'open',
      submissions: 0,
      people: 3,
      groups: [garden],
      contact: 'botanica@example.org',
    })
    expect((await ask('GET', '/api/handovers/trip', nuria)).statusCode).toBe(404)
    expect((await accept(nuria)).statusCode).toBe(404)
  })

  test('it can say no, and who asked knows it', async () => {
    await handOver(toMarcos)
    expect((await decline()).statusCode).toBe(200)
    expect((await list()).handover).toMatchObject({ to: 'Marcos Vidal', ended: 'declined' })
    expect((await mine(marcos)).handovers).toEqual([])
    expect((await accept()).statusCode).toBe(404)
    expect(await roleOf(ines)).toBe('owner')
    await handOver({ email: 'nuria@example.org' })
    expect((await list()).handover).toEqual(expect.not.objectContaining({ ended: 'declined' }))
  })

  test('until the last moment of the fourteenth day', async () => {
    await handOver(toMarcos)
    const { until } = (await list()).handover!
    const day = { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'medium' } as const
    expect(new Date(until).toLocaleString('sv-SE', day)).toMatch(/ 23:59:59$/)
    const left = (new Date(until).getTime() - Date.now()) / 86_400_000
    expect(left).toBeGreaterThan(13.9)
    expect(left).toBeLessThan(15.1)
    await endNow()
    expect((await list()).handover).toMatchObject({ ended: 'expired' })
    expect((await accept()).statusCode).toBe(404)
    expect((await mine(marcos)).handovers).toEqual([])
  })

  test('who asked can cancel it', async () => {
    await handOver(toMarcos)
    expect((await ask('DELETE', `${managed}/handover`)).statusCode).toBe(200)
    expect((await list()).handover).toBeUndefined()
    expect((await accept()).statusCode).toBe(404)
  })

  test('only whose it is hands it over, and not to itself nor to what is not an address', async () => {
    await ask('POST', `${managed}/members`, ines, { email: 'marcos@example.org', role: 'editor' })
    expect((await handOver({ email: 'nuria@example.org' }, marcos)).statusCode).toBe(403)
    expect((await ask('GET', `${managed}/handover`, marcos)).statusCode).toBe(403)
    expect((await handOver({ email: 'ines@example.org' })).json()).toEqual({ error: 'is_theirs' })
    expect((await handOver({ email: 'marcos' })).json()).toEqual({ error: 'not_an_email' })
    expect((await handOver({})).json()).toEqual({ error: 'not_a_group' })
    expect((await handOver({ group: 'Servicio de Jardinería' })).json()).toEqual({ error: 'unknown_group' })
    await handOver({ email: 'nuria@example.org' })
    expect((await list(marcos)).handover).toBeUndefined()
  })

  test('not while the form is in the trash', async () => {
    await handOver(toMarcos)
    await ask('DELETE', managed)
    expect((await accept()).statusCode).toBe(404)
    expect((await mine(marcos)).handovers).toEqual([])
  })
})

describe('to a group', () => {
  test('anybody that is in it accepts it, and then all of them can do everything', async () => {
    await handOver({ group: garden, roleAfter: 'viewer' })
    expect((await mine(nuria)).handovers).toEqual([expect.objectContaining({ group: garden })])
    expect((await accept(marcos)).statusCode).toBe(404)
    // One cannot say no for the others.
    expect((await decline(nuria)).statusCode).toBe(404)
    expect((await accept(nuria)).statusCode).toBe(200)
    expect(await roleOf(ines)).toBe('viewer')
    expect((await mine(nuria)).forms[0]).toMatchObject({ role: 'owner', owner: garden, isOfGroup: true })
    const { members } = await list(nuria)
    expect(members.map(({ name, role, isYou }) => [name, role, isYou])).toEqual([
      [garden, 'owner', true],
      ['Inés Robledo', 'viewer', false],
    ])
    // Nobody takes it out, nor changes what it can do.
    await ask('DELETE', `${managed}/members/${members[0]!.id}`, nuria)
    await ask('PATCH', `${managed}/members/${members[0]!.id}`, nuria, { role: 'viewer' })
    await ask('POST', `${managed}/members`, nuria, { group: garden, role: 'viewer' })
    expect(await roleOf(nuria)).toBe('owner')
    const { id } = (await ask('DELETE', managed, nuria)).json()
    const pau = { ...nuria, subject: 'pau', name: 'Pau Vila', email: 'pau@example.org' }
    expect((await ask('GET', '/api/manage/trash', pau)).json().forms).toHaveLength(1)
    expect((await ask('POST', `/api/manage/trash/${id}/restore`, pau)).statusCode).toBe(200)
  })

  test('to its own one, nobody has to accept it', async () => {
    const [first] = ines.groups
    expect((await ask('GET', `${managed}/handover`)).json()).toEqual({
      groups: [
        { name: first, people: 1, isYours: true },
        { name: garden, people: 1, isYours: false },
      ],
      contact: 'botanica@example.org',
    })
    expect((await handOver({ group: first! })).json()).toEqual({ isDone: true })
    expect((await mine(ines)).forms[0]).toMatchObject({ role: 'owner', owner: first, isOfGroup: true })
    expect((await list()).members).toHaveLength(1)
    expect((await handOver({ group: first! })).json()).toEqual({ error: 'is_theirs' })
    // And one of them can take it for itself.
    expect((await handOver({ email: 'ines@example.org' })).json()).toEqual({ isDone: true })
    expect((await mine(ines)).forms[0]).toMatchObject({ owner: 'Inés Robledo' })
    expect((await mine(ines)).forms[0]).not.toHaveProperty('isOfGroup')
  })

  test('who receives the notices goes on receiving them', async () => {
    const { id } = (await list()).members[0]!
    await ask('PATCH', `${managed}/members/${id}`, ines, { isNotified: true })
    await handOver({ group: ines.groups[0]! })
    expect((await list()).members[1]).toMatchObject({ email: ines.email, role: 'editor', isNotified: true })
  })

  test('if another one of the group has asked it, it is said', async () => {
    const pau = { ...nuria, subject: 'pau', name: 'Pau Vila', email: 'pau@example.org' }
    await handOver({ group: garden })
    await accept(nuria)
    await handOver(toMarcos, pau)
    expect((await list(nuria)).handover).toMatchObject({ to: 'Marcos Vidal', by: 'Pau Vila' })
    expect((await list(pau)).handover).not.toHaveProperty('by')
  })
})

describe('what is told by email', () => {
  test('to who is asked, once, and to who asked', async () => {
    await handOver(toMarcos)
    await ask('DELETE', `${managed}/handover`)
    await handOver(toMarcos)
    expect(await sendAll()).toEqual([
      {
        to: 'marcos@example.org',
        subject: 'Inés Robledo quiere pasarte «Salida al jardín botánico»',
        text: expect.stringMatching(
          /Hola, Marcos Vidal:.*https:\/\/forms\.example\.org\/handover\/trip\n.*hasta el \d+ de \w+/s,
        ),
        replyTo: { name: 'Inés Robledo', address: 'ines@example.org' },
      },
    ])
    await accept()
    const [news, ...others] = await sendAll()
    expect(others).toEqual([])
    expect(news).toMatchObject({
      to: 'ines@example.org',
      subject: '«Salida al jardín botánico» ya es de Marcos Vidal',
      replyTo: { name: 'Marcos Vidal', address: 'marcos@example.org' },
    })
    expect(news!.text).toContain('seguir editando')
  })

  test('nothing to who is not asked any more', async () => {
    await handOver(toMarcos)
    await handOver({ email: 'nuria@example.org' })
    expect((await sendAll()).map(({ to }) => to)).toEqual(['nuria@example.org'])
  })

  test('if it says no, and if it is asked again', async () => {
    await handOver(toMarcos)
    await sendAll()
    await decline()
    const [news] = await sendAll()
    expect(news).toMatchObject({
      to: 'ines@example.org',
      subject: 'Marcos Vidal no se queda con «Salida al jardín botánico»',
    })
    expect(news!.text).toContain('Sigue siendo tuyo')
    await handOver(toMarcos)
    expect((await sendAll()).map(({ to }) => to)).toEqual(['marcos@example.org'])
  })

  test('if nobody answers, only once', async () => {
    await handOver({ email: 'eva@example.org' })
    await sendAll()
    await endHandovers(database)
    expect(await sendAll()).toEqual([])
    await endNow()
    await endHandovers(database)
    await endHandovers(database)
    const [news, ...others] = await sendAll()
    expect(others).toEqual([])
    expect(news!.text).toMatch(/a eva@example\.org, y se ha terminado el plazo/)
  })

  test('nobody of a group is told, and who asked is, with whose it is now', async () => {
    await handOver({ group: garden })
    expect(await sendAll()).toEqual([])
    await accept(nuria)
    const [news] = await sendAll()
    expect(news!.subject).toBe('«Salida al jardín botánico» ya es de «Servicio de Jardines»')
    expect(news!.text).toContain('Nuria Casal ha aceptado')
    expect(news!.text).toContain('Ya no puedes entrar en él')
  })

  test('nothing if no email is sent here', async () => {
    const silent = startApp(database)
    const headers = await headersOf(database, ines)
    await silent.inject({ method: 'PUT', url: `${managed}/handover`, headers, payload: toMarcos })
    await silent.close()
    expect((await database.query('select from access_emails')).rowCount).toBe(0)
    expect((await mine(marcos)).handovers).toHaveLength(1)
  })
})
