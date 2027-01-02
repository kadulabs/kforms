import { type Form, type HelpText, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { draftAuthors, readDraft, saveDraft } from '../src/editing.ts'
import { keepPerson } from '../src/people.ts'
import { changeSettings, publishDraft, publishForm, readPublished } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const withCentre = (centre: object, rest: Partial<Form> = {}): Form => ({
  ...newForm('Ayudas de viaje'),
  translations: { en: { offered: true, texts: { 'centre.label': { text: 'Centre', from: 'Centro' } } } },
  pages: [
    {
      id: 'stay',
      title: 'La estancia',
      blocks: [
        {
          id: 'where',
          questions: [
            { id: 'centre', type: 'text', label: 'Centro', help: 'El nombre oficial.', ...centre },
            { id: 'country', type: 'text', label: 'País' },
          ],
        },
      ],
    },
  ],
  ...rest,
})
const form = withCentre({})

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
let owner: string
let formId: string

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database)
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  owner = await keepPerson(database, ines)
  await publishForm(database, 'viajes', form, owner)
  const { rows } = await database.query<{ id: string }>('select id from forms')
  formId = rows[0]!.id
})

const publish = async (texts: HelpText[], version = 1, who = ines) => {
  const response = await app.inject({
    method: 'POST',
    url: '/api/manage/forms/viajes/help',
    headers: await headersOf(database, who, true),
    payload: { version, texts },
  })
  return { status: response.statusCode, body: response.json() }
}
const open = async () => (await app.inject('/api/forms/viajes')).json()
const clarified = { place: 'centre.moreHelp', text: 'Vale un hospital.' }

test('the help changes for who opens the form, and it is the same form for who was already answering it', async () => {
  expect(await open()).not.toHaveProperty('helpOf')
  const marks = [{ from: 0, to: 4, bold: true as const }]
  expect(await publish([{ ...clarified, marks }])).toEqual({
    status: 200,
    body: { version: 2, isInDraft: true },
  })
  const found = await open()
  expect(found).toMatchObject({ version: 2, helpOf: 1 })
  expect(found.form.pages[0].blocks[0].questions[0]).toMatchObject({
    help: 'El nombre oficial.',
    moreHelp: 'Vale un hospital.',
    format: { moreHelp: marks },
  })
  // And again: it is still the first one.
  await publish([{ place: 'centre.help', text: '' }], 2)
  expect(await open()).toMatchObject({ version: 3, helpOf: 1 })
  // To say the same again is not another one.
  expect((await publish([{ place: 'centre.help', text: ' ' }], 3)).body).toEqual({
    version: 3,
    isInDraft: true,
  })
})

test('what is still being written is not published, and it also has the new help', async () => {
  const { revision } = await readDraft(database, formId)
  const other = withCentre({ label: 'Universidad' })
  await saveDraft(database, formId, other, revision, owner)
  await publish([clarified])
  expect((await open()).form.pages[0].blocks[0].questions[0]).toMatchObject({
    label: 'Centro',
    moreHelp: 'Vale un hospital.',
  })
  const draft = await readDraft(database, formId)
  expect(draft.form.pages[0]!.blocks[0]!.questions[0]).toMatchObject({
    label: 'Universidad',
    moreHelp: 'Vale un hospital.',
  })
  // Nobody has to publish the help again: who is said to have changed something is only who has changed the rest.
  expect(await draftAuthors(database, formId, owner)).toMatchObject([{ part: 'centre' }])
  await publishDraft(database, formId, draft.revision, { personId: owner })
  const found = await open()
  expect(found).toMatchObject({ version: 3 })
  expect(found).not.toHaveProperty('helpOf')
})

test('what somebody was writing in the same place stays as it was', async () => {
  const { revision } = await readDraft(database, formId)
  await saveDraft(database, formId, withCentre({ moreHelp: 'Otra cosa' }), revision, owner)
  expect((await publish([clarified])).body).toEqual({ version: 2, isInDraft: false })
  expect((await readDraft(database, formId)).form.pages[0]!.blocks[0]!.questions[0]!.moreHelp).toBe(
    'Otra cosa',
  )
  expect((await readPublished(database, formId))!.form.pages[0]!.blocks[0]!.questions[0]!.moreHelp).toBe(
    'Vale un hospital.',
  )
})

test('two people change different things at the same time, and not the same one', async () => {
  await publish([clarified])
  expect((await publish([{ place: 'where.description', text: 'Uno solo' }])).body.version).toBe(3)
  expect(await publish([{ ...clarified, text: 'No vale' }])).toEqual({
    status: 409,
    body: { error: 'changed_elsewhere' },
  })
  expect((await publish([{ ...clarified, text: 'No vale' }], 3)).status).toBe(200)
})

test('it is also in the other languages of the form, and it is known of what it is a translation', async () => {
  await publish([clarified, { place: 'en/centre.moreHelp', text: 'A hospital is fine.' }])
  const { translations } = (await readPublished(database, formId))!.form
  expect(translations!['en']!.texts['centre.moreHelp']).toEqual({
    text: 'A hospital is fine.',
    from: 'Vale un hospital.',
  })
})

test('only the help can be changed, and only by who can edit the form', async () => {
  for (const place of ['centre.label', 'title', 'fr/centre.help', 'nothing.help'])
    expect((await publish([{ place, text: 'Otra cosa' }])).status).toBe(409)
  expect((await publish([])).status).toBe(400)
  expect(
    (await publish([{ ...clarified, marks: [{ from: 0, to: 4, link: 'javascript:alert(1)' }] }])).status,
  ).toBe(400)
  await keepPerson(database, marcos)
  expect((await publish([clarified], 1, marcos)).status).toBe(403)
  expect(await open()).toMatchObject({ version: 1 })
})

test('who changes what it sent is not told to go through all of it again', async () => {
  await changeSettings(database, formId, { needsAccount: true, allowsChanges: true })
  const headers = { ...(await headersOf(database, marcos, true)), 'x-forwarded-for': '198.51.100.7' }
  const sent = await app.inject({
    method: 'POST',
    url: '/api/forms/viajes/submissions',
    headers,
    payload: {
      version: 1,
      key: randomUUID(),
      answers: { centre: 'Uno' },
      isAnonymous: false,
    },
  })
  expect(sent.statusCode).toBe(201)
  const change = async () =>
    (await app.inject({ url: `/api/submissions/${sent.json().number}/change`, headers })).json()
  expect(await change()).toMatchObject({ version: 1, isNewVersion: false })
  await publish([clarified])
  expect(await change()).toMatchObject({ version: 2, helpOf: 1, isNewVersion: false })
  const { form: draft, revision } = await readDraft(database, formId)
  const asksMore = structuredClone(draft)
  asksMore.pages[0]!.blocks[0]!.questions[1]!.label = 'País de destino'
  const saved = await saveDraft(database, formId, asksMore, revision, owner)
  await publishDraft(database, formId, saved!.revision, { personId: owner })
  expect(await change()).toMatchObject({ version: 3, isNewVersion: true })
})
