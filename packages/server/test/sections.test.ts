import type { FormList, ManagedSection, SectionChoices, SectionList, SectionPage } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { createForm } from '../src/editing.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

const formOf = (title: string, summary?: string): Form => ({
  ...newForm(title),
  ...(summary && { summary }),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'reason', type: 'text', label: 'Motivo', maxLength: 200 }] }],
    },
  ],
})

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let who: Record<'ines' | 'marcos' | 'lorena', Awaited<ReturnType<typeof headersOf>>>
type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database, { administrators: ['lorena@example.org'] })
})
beforeEach(async () => {
  await database.query('truncate form_versions, sections, section_addresses, users cascade')
  who = {
    ines: await headersOf(database, ines, true),
    marcos: await headersOf(database, marcos, true),
    lorena: await headersOf(database, lorena),
  }
  const [owner, other] = [await keepPerson(database, ines), await keepPerson(database, marcos)]
  await publishForm(
    database,
    'room',
    formOf('Reserva de un aula', 'Para un día o para todo el curso.'),
    owner,
  )
  await publishForm(database, 'hall', formOf('Salón de actos'), owner)
  await publishForm(database, 'exchange', formOf('Beca de movilidad'), other)
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})

async function ask(name: keyof typeof who | undefined, method: Method, url: string, payload?: object) {
  const headers = name && who[name]
  const reply = await app.inject({ method, url, ...(headers && { headers }), ...(payload && { payload }) })
  return { status: reply.statusCode, body: reply.body ? reply.json() : undefined }
}
const create = async (name: string): Promise<string> =>
  (await ask('lorena', 'POST', '/api/manage/sections', { name })).body.slug
const change = (slug: string, body: object) => ask('lorena', 'PATCH', `/api/manage/sections/${slug}`, body)
const read = async (slug: string): Promise<ManagedSection> =>
  (await ask('lorena', 'GET', `/api/manage/sections/${slug}`)).body
const home = async (name?: keyof typeof who): Promise<FormList> => (await ask(name, 'GET', '/api/forms')).body
const open = (slug: string, name?: keyof typeof who) => ask(name, 'GET', `/api/sections/${slug}`)
const choices = async (name: keyof typeof who, slug: string): Promise<SectionChoices['sections']> =>
  (await ask(name, 'GET', `/api/manage/forms/${slug}/sections`)).body.sections
const put = (name: keyof typeof who, slug: string, section: string | null) =>
  ask(name, 'PATCH', `/api/manage/forms/${slug}`, { section })
/** The identifier that who puts a form in it chooses. */
async function idOf(slug: string) {
  const { rows } = await database.query<{ id: string }>('select id from sections where slug = $1', [slug])
  return rows[0]!.id
}
async function openTo(slug: string, emails: string[]) {
  await ask('lorena', 'POST', `/api/manage/sections/${slug}/allowlist`, { emails })
  return idOf(slug)
}

describe('who runs the installation', () => {
  test('makes a section, with an address that comes from its name, and nobody can put anything in it yet', async () => {
    expect(await create('  Servicio  de Espacios ')).toBe('servicio-de-espacios')
    expect(await read('servicio-de-espacios')).toEqual({
      slug: 'servicio-de-espacios',
      name: 'Servicio de Espacios',
      isLimited: true,
      allowlist: { allowed: [], groups: ['form-creators'] },
      forms: [],
    })
    expect(await choices('ines', 'room')).toEqual([])
  })

  test('is the only one who can', async () => {
    const slug = await create('Movilidad')
    const asked = [
      ['GET', '/api/manage/sections'],
      ['POST', '/api/manage/sections', { name: 'Becas' }],
      ['GET', `/api/manage/sections/${slug}`],
      ['PATCH', `/api/manage/sections/${slug}`, { name: 'Becas' }],
      ['DELETE', `/api/manage/sections/${slug}`],
      ['POST', `/api/manage/sections/${slug}/allowlist`, { group: 'form-creators' }],
      ['DELETE', `/api/manage/sections/${slug}/forms/room`],
    ] as const
    const replies = await Promise.all(asked.map(([method, url, body]) => ask('ines', method, url, body)))
    expect(replies.map(({ status }) => status)).toEqual(asked.map(() => 403))
    const { sections } = (await ask('lorena', 'GET', '/api/manage/sections')).body as SectionList
    expect(sections).toEqual([{ slug, name: 'Movilidad', isLimited: true, allowed: 0, forms: 0 }])
  })

  test('cannot make two with the same name, and two addresses are never the same', async () => {
    await create('Movilidad')
    const again = await ask('lorena', 'POST', '/api/manage/sections', { name: 'MOVILIDÁD' })
    expect(again).toEqual({ status: 409, body: { error: 'name_taken' } })
    expect(await create('¡Movilidad!')).toBe('movilidad-2')
    expect(await create('New')).toBe('new-2')
  })

  test('writes what it is for and where to ask, and what is left without words goes away', async () => {
    const slug = await create('Espacios')
    await change(slug, {
      name: 'Servicio de Espacios',
      summary: ' Aulas y salas. ',
      contact: 'aulas@example.org',
    })
    expect((await open(slug)).body).toEqual({
      section: {
        slug,
        name: 'Servicio de Espacios',
        summary: 'Aulas y salas.',
        contact: 'aulas@example.org',
      },
      forms: [],
    })
    await change(slug, { contact: '  ' })
    expect((await open(slug)).body.section).toEqual({
      slug,
      name: 'Servicio de Espacios',
      summary: 'Aulas y salas.',
    })
  })

  test('changes its address, and the one that it had still arrives', async () => {
    const slug = await create('Espacios')
    await create('Movilidad')
    expect((await change(slug, { slug: 'aulas' })).body.slug).toBe('aulas')
    expect((await open('espacios')).body.section.slug).toBe('aulas')
    expect((await change('aulas', { slug: 'movilidad' })).body).toEqual({ error: 'address_taken' })
    expect((await change('aulas', { slug: 'Con espacios' })).status).toBe(422)
    // It can go back to one of its own.
    expect((await change('aulas', { slug: 'espacios' })).body.slug).toBe('espacios')
    expect((await change('aulas', { name: 'movilidad' })).body).toEqual({ error: 'name_taken' })
  })

  test('takes a form out, and removes the section without touching its forms', async () => {
    const section = await openTo(await create('Espacios'), ['ines@example.org'])
    await put('ines', 'room', section)
    await put('ines', 'hall', section)
    expect((await read('espacios')).forms).toEqual([
      { slug: 'room', title: 'Reserva de un aula', state: 'open', owner: 'Inés Robledo' },
      { slug: 'hall', title: 'Salón de actos', state: 'open', owner: 'Inés Robledo' },
    ])
    const left = await ask('lorena', 'DELETE', '/api/manage/sections/espacios/forms/hall')
    expect((left.body as ManagedSection).forms).toHaveLength(1)
    expect((await ask('lorena', 'DELETE', '/api/manage/sections/espacios/forms/hall')).status).toBe(404)

    expect((await ask('lorena', 'DELETE', '/api/manage/sections/espacios')).status).toBe(204)
    expect((await open('espacios')).status).toBe(404)
    const { forms, sections } = await home()
    expect(sections).toEqual([])
    expect(forms.map(({ slug }) => slug)).toEqual(['exchange', 'room', 'hall'])
  })
})

describe('who puts a form in a section', () => {
  test('has to be in its list, and what was there stays when somebody leaves it', async () => {
    const section = await openTo(await create('Espacios'), ['INES@example.org'])
    expect(await choices('ines', 'room')).toEqual([{ id: section, name: 'Espacios' }])
    expect((await put('ines', 'room', section)).body).toMatchObject({ isListed: true, section })
    expect(await choices('marcos', 'exchange')).toEqual([])
    expect(await put('marcos', 'exchange', section)).toEqual({
      status: 409,
      body: { error: 'not_that_section' },
    })

    const [one] = (await read('espacios')).allowlist.allowed
    await ask('lorena', 'DELETE', `/api/manage/sections/espacios/allowlist/${one!.id}`)
    expect(await choices('ines', 'room')).toEqual([{ id: section, name: 'Espacios' }])
    expect(await choices('ines', 'hall')).toEqual([])
    expect((await put('ines', 'hall', section)).status).toBe(409)
  })

  test('can be somebody of a group, or anybody, if it is said so', async () => {
    const slug = await create('Espacios')
    await ask('lorena', 'POST', `/api/manage/sections/${slug}/allowlist`, { group: 'form-creators' })
    expect(await choices('ines', 'room')).toHaveLength(1)
    expect(await choices('marcos', 'exchange')).toHaveLength(0)
    await change(slug, { isLimited: false })
    expect(await choices('marcos', 'exchange')).toHaveLength(1)
  })

  test('takes it out of the section by taking it out of the home page', async () => {
    const section = await openTo(await create('Espacios'), ['ines@example.org'])
    await put('ines', 'room', section)
    const hidden = await ask('ines', 'PATCH', '/api/manage/forms/room', { isListed: false })
    expect(hidden.body).not.toHaveProperty('section')
    const shown = await ask('ines', 'PATCH', '/api/manage/forms/room', { isListed: true })
    expect(shown.body).not.toHaveProperty('section')
    expect((await put('ines', 'room', section)).body).toMatchObject({ section })
    expect((await put('ines', 'room', null)).body).not.toHaveProperty('section')
  })

  test('puts only the original there, and not its copies', async () => {
    const section = await openTo(await create('Espacios'), ['ines@example.org'])
    await put('ines', 'room', section)
    const { slug } = (await ask('ines', 'POST', '/api/manage/forms', { from: 'room' })).body
    expect((await ask('ines', 'GET', `/api/manage/forms/${slug}`)).body).not.toHaveProperty('section')
  })
})

describe('the home page', () => {
  test('says in which section each form is, and only the sections with something to open', async () => {
    const section = await openTo(await create('Espacios'), ['ines@example.org'])
    await change('espacios', { summary: 'Aulas y salas.' })
    await create('Movilidad')
    await put('ines', 'room', section)
    const { forms, sections } = await home()
    expect(sections).toEqual([{ slug: 'espacios', name: 'Espacios', summary: 'Aulas y salas.' }])
    expect(forms.map(({ slug, section: inside }) => [slug, inside])).toEqual([
      ['exchange', undefined],
      ['room', 'espacios'],
      ['hall', undefined],
    ])
  })

  test('does not say to who cannot answer it that there is a form', async () => {
    const section = await openTo(await create('Espacios'), ['ines@example.org'])
    await put('ines', 'room', section)
    await ask('ines', 'PATCH', '/api/manage/forms/room', { needsAccount: true, isLimited: true })
    await ask('ines', 'POST', '/api/manage/forms/room/allowlist', { emails: ['marcos@example.org'] })
    expect((await home()).sections).toEqual([])
    expect(((await open('espacios')).body as SectionPage).forms).toEqual([])
    expect((await home('marcos')).sections).toHaveLength(1)
    expect(((await open('espacios', 'marcos')).body as SectionPage).forms).toEqual([
      expect.objectContaining({ slug: 'room', title: 'Reserva de un aula' }),
    ])
  })

  test('has only the ones that are open, and who runs it sees the ones that are not and have been published', async () => {
    const section = await openTo(await create('Espacios'), ['ines@example.org'])
    await put('ines', 'room', section)
    await ask('ines', 'PATCH', '/api/manage/forms/room', { state: 'closed' })
    const draft = await createForm(database, formOf('Sin publicar'), await keepPerson(database, ines))
    await ask('ines', 'PATCH', `/api/manage/forms/${draft}`, { isListed: true, section })
    expect(((await open('espacios')).body as SectionPage).forms).toEqual([])
    expect((await read('espacios')).forms.map(({ title, state }) => [title, state])).toEqual([
      ['Reserva de un aula', 'closed'],
    ])
  })
})
