import type { GivenRole, MemberList } from '@kforms/api'
import { type Form, newForm } from '@kforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { sendAccess } from '../src/access-emails.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { createForm } from '../src/editing.ts'
import type { Email, Message } from '../src/email.ts'
import { publishForm } from '../src/publishing.ts'
import { keepPerson } from '../src/people.ts'
import { forgetTold } from '../src/sharing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, publicUrl, startApp } from './start-app.ts'

const form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Salida al jardín botánico',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'name', type: 'text', label: 'Nombre' }] }],
    },
  ],
} as unknown as Form

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let log = ''
let sent: Message[] = []
let failure: Error | undefined
const email: Email = {
  send: async (message) => {
    if (failure) throw failure
    sent.push(message)
  },
}
const sendAll = () =>
  sendAccess({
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
  app = startApp(database, { email, log: { write: (line) => void (log += line) } })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'trip', form, await keepPerson(database, ines))
  log = ''
  sent = []
  failure = undefined
})

const members = '/api/manage/forms/trip/members'
const ask = async (
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  url: string,
  account = ines,
  payload?: object,
) => app.inject({ method, url, headers: await headersOf(database, account), ...(payload && { payload }) })
const add = (address: string, role: GivenRole = 'viewer') =>
  ask('POST', members, ines, { email: address, role })
const addGroup = (group: string, role: GivenRole = 'viewer') => ask('POST', members, ines, { group, role })
const list = async (account = ines) => (await ask('GET', members, account)).json() as MemberList
const canSee = async (account: typeof ines) =>
  (await ask('GET', '/api/manage/forms/trip/submissions', account)).statusCode === 200
const roles = ({ members: all }: MemberList) =>
  all.map((member) => [member.email ?? member.name, member.role])

const change = (title: string, account: typeof ines) =>
  ask('PATCH', '/api/manage/forms/trip', account, { finalMessage: title })
const idOf = async (address: string) =>
  (await list()).members.find((member) => (member.email ?? member.name) === address)!.id

describe('to share the submissions', () => {
  test('with somebody that has already entered: from that moment', async () => {
    await keepPerson(database, marcos)
    expect(await canSee(marcos)).toBe(false)
    const added = (await add(' Marcos@Example.org ')).json() as MemberList
    expect(added.members).toEqual([
      {
        id: expect.any(String),
        name: 'Inés Robledo',
        email: 'ines@example.org',
        role: 'owner',
        isYou: true,
        isNotified: false,
      },
      {
        id: expect.any(String),
        name: 'Marcos Vidal',
        email: 'marcos@example.org',
        role: 'viewer',
        isYou: false,
        isNotified: false,
      },
    ])
    expect(await canSee(marcos)).toBe(true)
    const { forms } = (await ask('GET', '/api/manage/forms', marcos)).json()
    expect(forms).toMatchObject([
      { slug: 'trip', role: 'viewer', owner: 'Inés Robledo', ownerEmail: 'ines@example.org' },
    ])
  })

  test('with somebody that has not: when it enters', async () => {
    expect(roles((await add('marcos@example.org')).json())).toEqual([
      ['ines@example.org', 'owner'],
      ['marcos@example.org', 'viewer'],
    ])
    expect(await canSee({ ...marcos, email: 'Marcos@example.org' })).toBe(true)
    expect(roles((await ask('GET', members)).json())).toEqual([
      ['ines@example.org', 'owner'],
      ['Marcos@example.org', 'viewer'],
    ])
  })

  test('twice, or with who created it, is the same as once', async () => {
    await add('ines@example.org')
    await add('new@example.org')
    const added = (await add('new@example.org')).json()
    expect(roles(added)).toEqual([
      ['ines@example.org', 'owner'],
      ['new@example.org', 'viewer'],
    ])
  })

  test('not with somebody that has written the address of another person', async () => {
    const impostor = { ...marcos, subject: 'other', email: 'nuria@example.org', isEmailVerified: false }
    await keepPerson(database, impostor)
    expect(roles((await add('nuria@example.org')).json())).toContainEqual(['nuria@example.org', 'viewer'])
    expect(await canSee(impostor)).toBe(false)
    expect(await canSee({ ...impostor, subject: 'nuria', isEmailVerified: true })).toBe(true)
    expect(await canSee(impostor)).toBe(false)
  })

  test('what is not an address is refused, and it is not in the log', async () => {
    const response = await add('nuria at example.org')
    expect([response.statusCode, response.json()]).toEqual([422, { error: 'not_an_email' }])
    expect((await ask('GET', members)).json().members).toHaveLength(1)
    expect(log).not.toContain('nuria')
  })
})

describe('to stop sharing them', () => {
  test('from the next request, and it can be undone', async () => {
    await add('marcos@example.org')
    expect(await canSee(marcos)).toBe(true)
    const [owner, viewer] = (await ask('GET', members)).json().members
    expect((await ask('DELETE', `${members}/${viewer.id}`)).json()).toEqual({ groups: [] })
    expect((await list()).members).toHaveLength(1)
    expect(await canSee(marcos)).toBe(false)
    await add('marcos@example.org')
    expect(await canSee(marcos)).toBe(true)
    // Who created it stays.
    await ask('DELETE', `${members}/${owner.id}`)
    expect((await list()).members).toHaveLength(2)
  })

  test('also with who had not entered', async () => {
    const { members: added } = (await add('marcos@example.org')).json() as MemberList
    await ask('DELETE', `${members}/${added[1]!.id}`)
    expect(await canSee(marcos)).toBe(false)
  })

  test('also with who has entered since the list was read', async () => {
    const { members: added } = (await add('marcos@example.org')).json() as MemberList
    expect(await canSee(marcos)).toBe(true)
    await ask('DELETE', `${members}/${added[1]!.id}`)
    expect((await list()).members).toHaveLength(1)
    expect(await canSee(marcos)).toBe(false)
  })

  test('only in its own form', async () => {
    await publishForm(database, 'other', form, await keepPerson(database, marcos))
    const { members: added } = (await add('marcos@example.org')).json() as MemberList
    await ask('DELETE', `/api/manage/forms/other/members/${added[1]!.id}`, marcos)
    expect((await ask('GET', members)).json().members).toHaveLength(2)
  })
})

describe('what each one can do', () => {
  test('who can edit also changes it and publishes it, but does not decide who else can', async () => {
    await add('marcos@example.org', 'editor')
    expect((await change('Gracias', marcos)).statusCode).toBe(200)
    expect((await ask('GET', '/api/manage/forms/trip/draft', marcos)).statusCode).toBe(200)
    const seen = (await ask('GET', '/api/manage/forms/trip', marcos)).json()
    expect(seen).toMatchObject({ role: 'editor', languages: ['es'], notified: 0 })
    const others = [
      ['POST', members, { email: 'x@example.org', role: 'viewer' }],
      ['DELETE', `${members}/${await idOf('ines@example.org')}`, undefined],
      ['PATCH', `${members}/${await idOf('marcos@example.org')}`, { role: 'viewer' }],
      ['DELETE', '/api/manage/forms/trip', undefined],
    ] as const
    for (const [method, url, payload] of others)
      expect((await ask(method, url, marcos, payload)).statusCode).toBe(403)
    expect(roles(await list())).toEqual([
      ['ines@example.org', 'owner'],
      ['marcos@example.org', 'editor'],
    ])
  })

  test('who can only see it knows who else can, and leaves when it wants', async () => {
    await add('marcos@example.org')
    await add('nuria@example.org', 'editor')
    expect((await change('Gracias', marcos)).statusCode).toBe(403)
    const seen = await list(marcos)
    expect(seen).toEqual({
      members: [
        {
          id: expect.any(String),
          name: 'Inés Robledo',
          email: 'ines@example.org',
          role: 'owner',
          isYou: false,
        },
        expect.objectContaining({ email: 'marcos@example.org', isYou: true, isNotified: false }),
        { id: expect.any(String), email: 'nuria@example.org', role: 'editor', isYou: false },
      ],
      groups: [],
    })
    expect((await ask('DELETE', `${members}/${seen.members[2]!.id}`, marcos)).statusCode).toBe(403)
    expect((await ask('DELETE', `${members}/${seen.members[1]!.id}`, marcos)).json()).toEqual({ groups: [] })
    expect(await canSee(marcos)).toBe(false)
  })

  test('its owner changes it, also for who has not entered yet', async () => {
    await add('marcos@example.org')
    const id = await idOf('marcos@example.org')
    expect(roles((await ask('PATCH', `${members}/${id}`, ines, { role: 'editor' })).json())).toContainEqual([
      'marcos@example.org',
      'editor',
    ])
    expect((await change('Gracias', marcos)).statusCode).toBe(200)
    // The list was read before it entered.
    await ask('PATCH', `${members}/${id}`, ines, { role: 'viewer' })
    expect((await change('Gracias', marcos)).statusCode).toBe(403)
    await add('marcos@example.org', 'editor')
    expect((await change('Gracias', marcos)).statusCode).toBe(200)
    // Who created it can always do everything.
    await ask('PATCH', `${members}/${await idOf('ines@example.org')}`, ines, { role: 'viewer' })
    expect((await change('Gracias', ines)).statusCode).toBe(200)
  })

  test('nobody can be made its owner', async () => {
    const refused = await ask('POST', members, ines, { email: 'marcos@example.org', role: 'owner' })
    expect(refused.statusCode).toBe(400)
  })

  test('a draft is only of who can change it', async () => {
    await createForm(database, newForm('Otra'), await keepPerson(database, ines))
    const others = '/api/manage/forms/otra/members'
    await ask('POST', others, ines, { email: 'marcos@example.org', role: 'viewer' })
    const titles = async () =>
      (await ask('GET', '/api/manage/forms', marcos)).json().forms.map(({ slug }: { slug: string }) => slug)
    expect(await titles()).toEqual([])
    await ask('POST', others, ines, { email: 'marcos@example.org', role: 'editor' })
    expect(await titles()).toEqual(['otra'])
  })
})

describe('with a group', () => {
  const teacher = { ...marcos, groups: ['teachers', 'garden'] }

  test('everybody that is in it can enter, also who enters later', async () => {
    await addGroup('teachers', 'editor')
    expect(await canSee(marcos)).toBe(false)
    expect(await canSee(teacher)).toBe(true)
    expect(await list()).toMatchObject({
      members: [{ email: 'ines@example.org' }, { name: 'teachers', people: 1, role: 'editor', isYou: false }],
      groups: ['form-creators', 'garden'],
    })
    expect((await list(teacher)).members[1]).toMatchObject({ name: 'teachers', isYou: true })
    // From the next time that it signs in, if it is no longer there.
    expect(await canSee(marcos)).toBe(false)
  })

  test('the way with which it can do more is the one that counts', async () => {
    await keepPerson(database, teacher)
    await add('marcos@example.org', 'viewer')
    await addGroup('garden', 'editor')
    const roleOf = async () => (await ask('GET', '/api/manage/forms/trip', teacher)).json().role
    expect(await roleOf()).toBe('editor')
    await add('marcos@example.org', 'editor')
    await addGroup('garden', 'viewer')
    expect(await roleOf()).toBe('editor')
    // It is there once.
    expect((await ask('GET', '/api/manage/forms', teacher)).json().forms).toHaveLength(1)
  })

  test('who is taken out can still enter with it, and it is told', async () => {
    await keepPerson(database, teacher)
    await add('marcos@example.org')
    await addGroup('teachers')
    const [, person, group] = (await list()).members
    expect((await ask('DELETE', `${members}/${person!.id}`)).json()).toEqual({ groups: ['teachers'] })
    expect(await canSee(teacher)).toBe(true)
    expect((await ask('DELETE', `${members}/${group!.id}`)).json()).toEqual({ groups: [] })
    expect(await canSee(teacher)).toBe(false)
  })

  test('it has to have a name', async () => {
    const refused = await addGroup('  ')
    expect([refused.statusCode, refused.json()]).toEqual([422, { error: 'not_a_group' }])
  })
})

describe('the email with which it is told', () => {
  test('says who, which one, what it can do and where', async () => {
    await add('marcos@example.org', 'editor')
    await add('nuria@example.org')
    await sendAll()
    const [first, second] = sent as [Message, Message]
    expect(first).toMatchObject({
      to: 'marcos@example.org',
      subject: 'Inés Robledo te ha añadido a «Salida al jardín botánico»',
      replyTo: { name: 'Inés Robledo', address: 'ines@example.org' },
    })
    expect(first.text).toContain('Puedes cambiarlo, publicarlo y ver sus respuestas.')
    expect(first.text).toContain('https://forms.example.org/manage/trip\n')
    expect(second.text).toContain('Hola:\n')
    expect(second.text).toContain('Puedes ver sus respuestas.')
    await sendAll()
    expect(sent).toHaveLength(2)
  })

  test('once: not when what it can do changes, nor if it is taken out and put back', async () => {
    await add('marcos@example.org')
    await sendAll()
    await add('marcos@example.org', 'editor')
    await ask('DELETE', `${members}/${(await list()).members[1]!.id}`)
    await add('marcos@example.org')
    await addGroup('teachers')
    await sendAll()
    expect(sent).toHaveLength(1)
    // Another day, it is.
    await ask('DELETE', `${members}/${(await list()).members.at(-1)!.id}`)
    await database.query("update access_emails set created_at = created_at - interval '2 days'")
    await forgetTold(database)
    expect((await database.query('select from access_emails')).rowCount).toBe(0)
    await add('marcos@example.org')
    await sendAll()
    expect(sent).toHaveLength(2)
  })

  test('not if it can no longer enter', async () => {
    await add('marcos@example.org')
    await ask('DELETE', `${members}/${(await list()).members[1]!.id}`)
    await sendAll()
    expect(sent).toEqual([])
  })

  test('of a draft that it cannot see yet, it says when', async () => {
    await createForm(database, newForm('Otra'), await keepPerson(database, ines))
    const payload = { email: 'marcos@example.org', role: 'viewer' }
    await ask('POST', '/api/manage/forms/otra/members', ines, payload)
    await sendAll()
    expect(sent[0]!.text).toContain('cuando se publique: todavía es un borrador')
    expect(sent[0]!.text).toContain('https://forms.example.org/manage\n')
  })

  test('if an address does not exist, the rest goes on', async () => {
    await add('nobody@example.org')
    failure = Object.assign(new Error('No'), { command: 'RCPT TO', responseCode: 550 })
    await sendAll()
    failure = undefined
    await add('marcos@example.org')
    await sendAll()
    expect(sent.map(({ to }) => to)).toEqual(['marcos@example.org'])
  })

  test('if the server does not work, it waits', async () => {
    await add('marcos@example.org')
    failure = new Error('It does not answer')
    await expect(sendAll()).rejects.toThrow('It does not answer')
    failure = undefined
    await sendAll()
    expect(sent).toEqual([])
    await database.query("update access_emails set send_at = send_at - interval '1 minute'")
    await sendAll()
    expect(sent).toHaveLength(1)
  })

  test('nobody tells more than a hundred people in a day', async () => {
    const owner = await keepPerson(database, ines)
    await database.query(
      `insert into access_emails (form_id, email, sent_by, send_at)
      select id, 'person-' || number || '@example.org', $1, null from forms, generate_series(1, 100) as number`,
      [owner],
    )
    const refused = await add('marcos@example.org')
    expect([refused.statusCode, refused.json()]).toEqual([409, { error: 'too_many' }])
    expect((await list()).members).toHaveLength(1)
    // To a group nobody writes.
    expect((await addGroup('teachers')).statusCode).toBe(200)
    await database.query("update access_emails set created_at = created_at - interval '2 days'")
    expect((await add('marcos@example.org')).statusCode).toBe(200)
  })

  test('without a server of email, it is shared the same', async () => {
    const without = startApp(database)
    const headers = await headersOf(database, ines)
    const payload = { email: 'marcos@example.org', role: 'viewer' }
    const added = await without.inject({ method: 'POST', url: members, headers, payload })
    expect(added.json().members).toHaveLength(2)
    expect((await database.query('select from access_emails')).rowCount).toBe(0)
    await without.close()
  })
})
