import { type Form, newForm } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { publishForm } from '../src/publishing.ts'
import { keepPerson } from '../src/people.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const page = {
  id: 'page',
  title: '',
  blocks: [{ id: 'block', questions: [{ id: 'name', type: 'text' as const, label: 'Nombre' }] }],
}
const form: Form = { schemaVersion: 1, language: 'es', title: 'Salida al jardín botánico', pages: [page] }

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let log = ''

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { log: { write: (line) => void (log += line) } })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  log = ''
})

type Method = 'GET' | 'POST' | 'PUT'
const ask = async (method: Method, url: string, payload?: object, account = ines, mayCreateForms = true) => {
  const headers = await headersOf(database, account, mayCreateForms)
  const response = await app.inject({ method, url, headers, ...(payload && { payload }) })
  return { status: response.statusCode, body: response.json() }
}
const forms = '/api/manage/forms'
const create = async (title: string) =>
  (await ask('POST', forms, { form: newForm(title) })).body.slug as string
const draftOf = (slug: string) => ask('GET', `${forms}/${slug}/draft`)
const save = (slug: string, revision: number, next: unknown = form) =>
  ask('PUT', `${forms}/${slug}/draft`, { form: next, revision })
const rename = (slug: string, to: string) => ask('PUT', `${forms}/${slug}/address`, { slug: to })
const shorten = (slug: string, account = ines) => ask('PUT', `${forms}/${slug}/short`, undefined, account)
const publish = async (slug: string) => publishForm(database, slug, form, await keepPerson(database, ines))
const isOpen = async (slug: string) => (await app.inject(`/api/forms/${slug}`)).statusCode === 200

describe('to create a form', () => {
  test('it is a draft of who creates it, and nobody can answer it', async () => {
    const blank = newForm('Solicitud de aulas')
    expect(await ask('POST', forms, { form: blank })).toEqual({
      status: 201,
      body: { slug: 'solicitud-de-aulas' },
    })
    expect((await draftOf('solicitud-de-aulas')).body).toEqual({
      id: expect.any(String),
      form: blank,
      revision: 1,
      savedAt: expect.any(String),
      authors: [],
    })
    expect((await ask('GET', forms)).body.forms).toEqual([
      {
        slug: 'solicitud-de-aulas',
        title: 'Solicitud de aulas',
        state: 'draft',
        isListed: false,
        needsAccount: false,
        isDelivered: false,
        isExpecting: false,
        isAnonymous: false,
        isOnce: false,
        isQuiz: false,
        isRequest: false,
        told: 'marks',
        isToldLater: false,
        isPractice: false,
        allowsChanges: false,
        allowsWithdrawal: true,
        takesDoubts: false,
        offersAnother: false,
        sendsCopy: false,
        isLimited: false,
        allowed: 0,
        submissions: 0,
        role: 'owner',
        owner: 'Inés Robledo',
        languages: ['es'],
        closedMessageIn: {},
        finalMessageIn: {},
      },
    ])
    expect(await isOpen('solicitud-de-aulas')).toBe(false)
    expect((await app.inject('/api/forms')).json()).toEqual({ forms: [], sections: [] })
  })

  test('one that nobody is going to answer', async () => {
    const { body } = await ask('POST', forms, { form: newForm('Certificados'), isDelivered: true })
    expect((await ask('GET', `${forms}/${body.slug}`)).body).toMatchObject({
      state: 'draft',
      isDelivered: true,
    })
  })

  test('with the same title, or with one that the application uses, it has another address', async () => {
    expect(await create('Encuesta')).toBe('encuesta')
    expect(await create('¡Encuesta!')).toBe('encuesta-2')
    expect(await create('Encuesta')).toBe('encuesta-3')
    expect(await create('Manage')).toBe('manage-2')
    expect(new Set(await Promise.all([create('A la vez'), create('A la vez')]))).toEqual(
      new Set(['a-la-vez', 'a-la-vez-2']),
    )
  })

  test('only who can create forms', async () => {
    const refused = await ask('POST', forms, { form }, marcos, false)
    expect(refused).toEqual({ status: 403, body: { error: 'may_not_create' } })
    expect((await app.inject({ method: 'POST', url: forms, payload: { form } })).statusCode).toBe(401)
    expect((await database.query('select from forms')).rowCount).toBe(0)
  })

  test('what is not a form is refused', async () => {
    for (const wrong of [undefined, null, {}, { ...form, extra: 1 }, { ...form, pages: [page, page] }])
      expect(await ask('POST', forms, { form: wrong })).toEqual(
        wrong === undefined
          ? { status: 400, body: { error: 'invalid_request' } }
          : { status: 422, body: { error: 'invalid_form' } },
      )
  })
})

describe('to keep the draft', () => {
  test('it is the next revision, and what is published does not change', async () => {
    await publish('trip')
    const { revision, form: before } = (await draftOf('trip')).body
    expect(before).toEqual(form)
    const next = { ...form, title: 'Otro título', contact: 'jardin@example.org' }
    const saved = await save('trip', revision, next)
    expect(saved).toEqual({ status: 200, body: { revision: revision + 1, savedAt: expect.any(String) } })
    expect((await draftOf('trip')).body).toMatchObject({ form: next, revision: revision + 1 })

    expect((await app.inject('/api/forms/trip')).json()).toMatchObject({ version: 1, form })
    expect((await ask('GET', forms)).body.forms).toMatchObject([{ title: form.title, state: 'open' }])
  })

  test('not over another one that has not been seen', async () => {
    await create('Encuesta')
    await save('encuesta', 1, { ...form, title: 'La primera ventana' })
    expect(await save('encuesta', 1, { ...form, title: 'La segunda' })).toEqual({
      status: 409,
      body: { error: 'changed_elsewhere' },
    })
    expect((await draftOf('encuesta')).body.form.title).toBe('La primera ventana')
  })

  test('to send the same thing again is not a conflict: the answer may not have arrived', async () => {
    await create('Encuesta')
    const first = await save('encuesta', 1)
    expect(await save('encuesta', 1)).toEqual(first)
    expect((await draftOf('encuesta')).body.revision).toBe(2)
  })

  test('half done, but it has to be a form', async () => {
    await create('Encuesta')
    const halfDone = { ...form, title: '', pages: [{ ...page, blocks: [] }] }
    expect((await save('encuesta', 1, halfDone)).status).toBe(200)
    const wrong = { ...form, pages: [{ ...page, blocks: [{ id: 'block', questions: [{ id: 'x' }] }] }] }
    expect(await save('encuesta', 2, wrong)).toEqual({ status: 422, body: { error: 'invalid_form' } })
  })

  test('what the database does not accept in a text is taken away', async () => {
    await create('Encuesta')
    expect((await save('encuesta', 1, { ...form, title: 'A\u0000B\ud800' })).status).toBe(200)
    expect((await draftOf('encuesta')).body.form.title).toBe('AB\ufffd')
  })

  test('only who created it, and also to read it', async () => {
    await publish('trip')
    await keepPerson(database, marcos)
    await ask('POST', `${forms}/trip/members`, { email: 'marcos@example.org', role: 'viewer' })
    const refused = { status: 403, body: { error: 'not_shared' } }
    expect((await ask('GET', `${forms}/trip`, undefined, marcos)).status).toBe(200)
    expect(await ask('GET', `${forms}/trip/draft`, undefined, marcos)).toEqual(refused)
    expect(await ask('PUT', `${forms}/trip/draft`, { form, revision: 2 }, marcos)).toEqual(refused)
    expect(await ask('PUT', `${forms}/trip/address`, { slug: 'mine' }, marcos)).toEqual(refused)
  })

  test('nobody knows about a draft until it is published, also if it is shared', async () => {
    await create('Encuesta')
    await keepPerson(database, marcos)
    await ask('POST', `${forms}/encuesta/members`, { email: 'marcos@example.org', role: 'viewer' })
    expect((await ask('GET', forms, undefined, marcos)).body).toEqual({
      forms: [],
      trashed: 0,
      handovers: [],
      collections: [],
    })
    expect((await ask('GET', `${forms}/encuesta`, undefined, marcos)).status).toBe(403)
    await publish('encuesta')
    expect((await ask('GET', forms, undefined, marcos)).body.forms).toMatchObject([{ slug: 'encuesta' }])
  })

  test('what it says is not in the log', async () => {
    await create('Encuesta')
    await save('encuesta', 9, { ...form, title: 'Expediente secreto' })
    await save('encuesta', 1, { ...form, extra: 'Expediente secreto' })
    expect(log).not.toContain('secreto')
  })
})

describe('the address of a form', () => {
  test('a draft leaves the previous one free', async () => {
    await create('Encuesta')
    expect(await rename('encuesta', 'comedor')).toEqual({ status: 200, body: { slug: 'comedor' } })
    expect((await draftOf('comedor')).status).toBe(200)
    expect((await draftOf('encuesta')).status).toBe(403)
    expect(await create('Encuesta')).toBe('encuesta')
  })

  test('the ones of a published form still arrive to it, and nobody else can have them', async () => {
    await publish('trip')
    await rename('trip', 'excursion')
    await rename('excursion', 'jardin')
    for (const slug of ['trip', 'excursion', 'jardin'])
      expect((await app.inject(`/api/forms/${slug}`)).json()).toMatchObject({ slug: 'jardin', form })
    expect((await ask('GET', `${forms}/trip`)).body.slug).toBe('jardin')
    await create('Encuesta')
    expect(await rename('encuesta', 'trip')).toEqual({ status: 409, body: { error: 'address_taken' } })
    expect(await create('Trip')).toBe('trip-2')
    expect(await rename('jardin', 'trip')).toEqual({ status: 200, body: { slug: 'trip' } })
    expect((await app.inject('/api/forms/jardin')).json().slug).toBe('trip')
  })

  test('to an old address answers still arrive', async () => {
    await publish('trip')
    await rename('trip', 'jardin')
    const payload = { version: 1, key: crypto.randomUUID(), answers: { name: 'Nuria' } }
    const response = await app.inject({ method: 'POST', url: '/api/forms/trip/submissions', payload })
    expect(response.statusCode).toBe(201)
  })

  test.each(['', 'Mayúsculas', 'dos palabras', 'api', 'new', '-a', 'a'.repeat(65)])(
    '«%s» cannot be one',
    async (slug) => {
      await create('Encuesta')
      expect(await rename('encuesta', slug)).toEqual({ status: 422, body: { error: 'not_an_address' } })
    },
  )

  test('a short one, that does not change', async () => {
    await publish('trip')
    expect((await ask('GET', `${forms}/trip`)).body).not.toHaveProperty('short')
    const both = await Promise.all([shorten('trip'), shorten('trip')])
    const { short } = both[0].body
    expect(both).toEqual([
      { status: 200, body: { short } },
      { status: 200, body: { short } },
    ])
    expect(short).toMatch(/^[2-9b-df-hjkmnp-tv-xz]{5}$/)
    await rename('trip', 'jardin')
    expect(await shorten('jardin')).toEqual({ status: 200, body: { short } })
    expect((await ask('GET', `${forms}/jardin`)).body).toMatchObject({ slug: 'jardin', short })
    expect((await app.inject(`/api/forms/${short}`)).json()).toMatchObject({ slug: 'jardin', form })
    await create('Encuesta')
    expect((await rename('encuesta', short)).status).toBe(409)
  })

  test('a draft has no short one yet, and only its owner asks for it', async () => {
    await create('Encuesta')
    expect(await shorten('encuesta')).toEqual({ status: 409, body: { error: 'not_published' } })
    await publish('trip')
    expect((await shorten('trip', marcos)).status).toBe(403)
  })

  test('the same one, or two at the same time', async () => {
    await create('Uno')
    await create('Dos')
    expect((await rename('uno', 'uno')).status).toBe(200)
    const both = await Promise.all([rename('uno', 'tres'), rename('dos', 'tres')])
    expect(both.map(({ status }) => status).toSorted()).toEqual([200, 409])
  })
})

test('the last ones that have changed are first', async () => {
  await create('Uno')
  await create('Dos')
  await save('uno', 1)
  const { body } = await ask('GET', forms)
  expect(body.forms.map(({ slug }: { slug: string }) => slug)).toEqual(['uno', 'dos'])
})
