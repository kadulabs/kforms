import type { FormSettings } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { sendCopies } from '../src/copies.ts'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, publicUrl, startApp, pretendEmail } from './start-app.ts'

const form: Form = {
  ...newForm('Salida al jardín botánico'),
  description: 'Vamos en tren.',
  contact: 'salidas@example.org',
}
form.pages[0]!.title = 'Tus datos'
form.pages[0]!.blocks[0]!.questions = [
  { id: 'name', type: 'text', label: '¿Cómo te llamas?' },
  { id: 'born', type: 'date', label: '¿Cuándo naciste?' },
  { id: 'phone', type: 'text', label: 'Teléfono' },
]
const page = form.pages[0]!.id
form.translations = {
  en: {
    offered: true,
    texts: {
      title: { text: 'Trip to the botanical garden', from: 'Salida' },
      description: { text: 'We go by train.' },
      [`${page}.title`]: { text: 'About you' },
      'name.label': { text: 'What is your name?' },
      'born.label': { text: 'When were you born?' },
      'gone.label': { text: 'It is no longer there' },
    },
  },
  de: { offered: true, texts: { title: { text: 'Ausflug in den Botanischen Garten' } } },
  fr: { texts: { title: { text: 'Sortie au jardin botanique' } } },
}

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>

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
})

const ask = async (
  url: string,
  {
    account = undefined as typeof ines | undefined,
    method = 'GET',
    payload = undefined as object | undefined,
  } = {},
) => {
  const response = await app.inject({
    url,
    method: method as 'GET',
    ...(account && { headers: await headersOf(database, account) }),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.json() }
}
const set = async (payload: FormSettings) =>
  expect((await ask('/api/manage/forms/trip', { account: ines, method: 'PATCH', payload })).status).toBe(200)
/** It returns the status of the answer. */
const sayInLanguages = async (finalMessageIn: Record<string, string>) =>
  (await ask('/api/manage/forms/trip', { account: ines, method: 'PATCH', payload: { finalMessageIn } }))
    .status
const managed = async (account = ines) => (await ask('/api/manage/forms', { account })).body.forms[0]
const send = async (language?: string, account?: typeof ines) => {
  const payload = {
    version: 1,
    key: randomUUID(),
    answers: { name: 'Marcos', born: '2004-03-05' },
    isAnonymous: false,
    language,
  }
  const { status, body } = await ask('/api/forms/trip/submissions', { account, method: 'POST', payload })
  expect(status).toBe(201)
  return body as { number: string }
}
const table = async (query = '') =>
  (await ask(`/api/manage/forms/trip/submissions${query}`, { account: ines })).body
const languagesOfTable = async (query = '') =>
  (await table(query)).submissions.map(({ language }: { language?: string }) => language)

const read = async (extension: string) =>
  (
    await app.inject({
      url: `/api/manage/forms/trip/submissions.${extension}?timeZone=Europe/Madrid`,
      headers: await headersOf(database, ines),
    })
  ).body
const start = async () =>
  (await ask('/api/forms/trip/attempts', { method: 'POST', payload: { language: 'en' } })).body.id as string
const save = async (id: string, payload: object) =>
  expect((await ask(`/api/attempts/${id}`, { method: 'PUT', payload })).status).toBe(200)
const finish = async (id: string, payload: object) =>
  expect((await ask(`/api/attempts/${id}/finish`, { method: 'POST', payload })).status).toBe(200)
const copyIn = async (language?: string) => {
  const sent: Message[] = []
  await send(language, marcos)
  await sendCopies({
    database,
    email: { send: async (message) => void sent.push(message) },
    institution: 'Universidad de Ejemplo',
    publicUrl,
    timeZone: 'Europe/Madrid',
  })
  return sent[0]!
}

describe('who answers receives', () => {
  const offered = {
    de: { offered: true, texts: { title: { text: 'Ausflug in den Botanischen Garten' } } },
    en: {
      offered: true,
      texts: {
        title: { text: 'Trip to the botanical garden' },
        description: { text: 'We go by train.' },
        [`${page}.title`]: { text: 'About you' },
        'name.label': { text: 'What is your name?' },
        'born.label': { text: 'When were you born?' },
      },
    },
  }

  test('in the home page, only its title and its summary in the languages that are offered', async () => {
    expect((await ask('/api/forms')).body.forms).toEqual([
      {
        slug: 'trip',
        language: 'es',
        title: 'Salida al jardín botánico',
        translations: {
          en: {
            offered: true,
            texts: { title: { text: 'Trip to the botanical garden' } },
          },
          de: { offered: true, texts: { title: { text: 'Ausflug in den Botanischen Garten' } } },
        },
      },
    ])
  })

  test('the languages that are offered, and nothing of the others', async () => {
    const { body } = await ask('/api/forms/trip')
    expect(body.form.translations).toEqual(offered)
  })

  test('without answering, only what can be read then', async () => {
    const { title, description } = offered.en.texts
    await set({ needsAccount: true })
    expect((await ask('/api/forms/trip')).body).toMatchObject({
      reason: 'not_signed_in',
      translations: { de: offered.de, en: { offered: true, texts: { title, description } } },
    })
    await set({ state: 'closed' })
    const { body } = await ask('/api/forms/trip')
    expect(body).toMatchObject({ reason: 'closed' })
    expect(body.translations.en.texts).toEqual({ title })
  })

  test('the same, with a time limit', async () => {
    await set({ timeLimit: 20 })
    const { body } = await ask('/api/forms/trip')
    expect(body).toMatchObject({ minutes: 20 })
    expect(Object.keys(body.translations.en.texts)).toEqual(['title', 'description'])
    const { body: started } = await ask('/api/forms/trip/attempts', { method: 'POST', payload: {} })
    expect(started.form.translations).toEqual(offered)
  })
})

describe('what its owner says in the settings', () => {
  const thanks = { finalMessage: 'Gracias', finalMessageIn: { en: 'Thank you', fr: 'Merci' } }

  test('is received in the languages that are offered', async () => {
    await set({
      ...thanks,
      closedMessage: 'Hasta otra',
      closedMessageIn: { de: 'Bis bald', fr: 'Au revoir' },
    })
    expect(await send('en')).toMatchObject({ message: 'Gracias', messageIn: { en: 'Thank you' } })
    await set({ state: 'closed' })
    const { body } = await ask('/api/forms/trip')
    expect(body).toMatchObject({ message: 'Hasta otra', messageIn: { de: 'Bis bald' } })
  })

  test('changes one language at a time, and without anything written it is not there', async () => {
    await set(thanks)
    await set({ finalMessageIn: { de: ' Danke ' } })
    await set({ finalMessageIn: { fr: '  ' } })
    expect(await managed()).toMatchObject({ finalMessageIn: { en: 'Thank you', de: 'Danke' } })
    // Without the one that is translated there is nothing to say.
    await set({ finalMessage: '' })
    const receipt = await send('en')
    expect(receipt).not.toHaveProperty('message')
    expect(receipt).not.toHaveProperty('messageIn')
  })

  test('is asked in the languages to which the form is translated, only to its owner', async () => {
    expect((await managed()).languages.toSorted()).toEqual(['de', 'en', 'es', 'fr'])
    expect((await managed()).languages[0]).toBe('es')
    await keepPerson(database, marcos)
    await database.query(
      `insert into form_members select forms.id, users.id, 'viewer' from forms, users where subject = 'marcos'`,
    )
    expect(await managed(marcos)).not.toHaveProperty('languages')
  })

  test('is not kept in something that is not a language, nor if it is too long', async () => {
    expect(await sayInLanguages({ Inglés: 'Thanks', en: 'Thanks' })).toBe(200)
    expect(await sayInLanguages({ en: 'a'.repeat(1001) })).toBe(400)
    expect(await managed()).toMatchObject({ finalMessageIn: { en: 'Thanks' } })
    expect(Object.keys((await managed()).finalMessageIn)).toEqual(['en'])
  })
})

describe('the language of each submission', () => {
  test('is seen in the table and in the files, if some of them has one', async () => {
    await send('en')
    await send('es')
    expect(await languagesOfTable()).toEqual(['es', 'en'])
    expect(await languagesOfTable('?sort=answerLanguage')).toEqual(['es', 'en'])
    expect(await languagesOfTable('?sort=answerLanguage&order=desc')).toEqual(['en', 'es'])
    expect(await table()).toMatchObject({ hasLanguages: true })

    const [headings, ...rows] = (await read('csv')).trim().split('\r\n')
    expect(headings).toContain('Número,Fecha,Idioma,¿Cómo te llamas?')
    expect(rows.map((row) => row.split(',')[2])).toEqual(['castellano', 'inglés'])
    expect(JSON.parse(await read('json')).submissions).toMatchObject([{ language: 'es' }, { language: 'en' }])
  })

  test('is none if it has not been said, or if it is not offered', async () => {
    const { number } = await send()
    await send('fr')
    await send('nothing')
    expect(await languagesOfTable()).toEqual([undefined, undefined, undefined])
    expect(await table()).toMatchObject({ hasLanguages: false })
    const { body } = await ask(`/api/manage/forms/trip/submissions/${number}`, { account: ines })
    expect(body).not.toHaveProperty('language')
  })

  test('is not kept if the form only has one', async () => {
    const { translations: _translations, ...only } = form
    await publishForm(database, 'only', only, await keepPerson(database, ines))
    const payload = { version: 1, key: randomUUID(), answers: {}, language: 'es' }
    expect((await ask('/api/forms/only/submissions', { method: 'POST', payload })).status).toBe(201)
    const { rows } = await database.query('select language from submissions')
    expect(rows).toEqual([{ language: null }])
  })

  test('with a time limit, it is the last one in which it was read', async () => {
    await set({ timeLimit: 20 })

    const [first, second, third] = [await start(), await start(), await start()]
    await save(first, { answers: {} })
    await finish(first, { answers: {} })
    await save(second, { answers: {}, language: 'de' })
    await finish(second, { answers: {} })
    await finish(third, { answers: {}, language: 'es' })
    expect(await languagesOfTable()).toEqual(['es', 'de', 'en'])
  })
})

describe('who has answered with its account', () => {
  beforeEach(() => set({ needsAccount: true, sendsCopy: true, allowsChanges: true }))

  test('reads it in the language in which it answered', async () => {
    const { number } = await send('en', marcos)
    const { body } = await ask(`/api/submissions/${number}`, { account: marcos })
    expect(body).toMatchObject({ language: 'en', form: { title: 'Salida al jardín botánico' } })
    expect(Object.keys(body.form.translations)).toEqual(['de', 'en'])
  })

  test('finds it in its list with the title in that one, or as it was written if there is no other', async () => {
    for (const language of ['en', 'es', undefined]) {
      // oxlint-disable-next-line no-await-in-loop -- They are in this order in the list.
      await send(language, marcos)
    }
    const { submissions } = (await ask('/api/submissions', { account: marcos })).body
    const inSpanish = { title: 'Salida al jardín botánico', language: 'es' }
    expect(submissions).toMatchObject([
      inSpanish,
      inSpanish,
      { title: 'Trip to the botanical garden', language: 'en' },
    ])
  })

  test('changes it in that one, or in another one', async () => {
    const { number } = await send('en', marcos)
    const { body } = await ask(`/api/submissions/${number}/change`, { account: marcos })
    expect(body).toMatchObject({ language: 'en' })
    const payload = { version: 1, answers: { name: 'Marcos R.' }, language: 'de' }
    expect(
      (await ask(`/api/submissions/${number}`, { account: marcos, method: 'PUT', payload })).status,
    ).toBe(200)
    expect(await languagesOfTable()).toEqual(['de'])
  })

  test('receives the copy in its language', async () => {
    const { subject, text } = await copyIn('en')
    expect(subject).toBe('Your answers to “Trip to the botanical garden”')
    expect(text).toMatch(/^Hello, Marcos/)
    expect(text).toContain('We have received your answers to “Trip to the botanical garden”.')
    expect(text).toMatch(
      /Number: .{9}\nDate and time: \d+ \w+ \d{4} at \d\d:\d\d\nContact: salidas@example.org/,
    )
    expect(text).toContain(
      '— About you —\n\nWhat is your name?\n  Marcos\n\nWhen were you born?\n  5 March 2004\n\nTeléfono\n  Not answered',
    )
  })

  test('is told in its language what the owner says', async () => {
    await set({ finalMessage: 'Trae agua', finalMessageIn: { en: 'Bring some water' } })
    const { text } = await copyIn('en')
    expect(text).toContain('Bring some water')
    expect(text).not.toContain('Trae agua')
    expect((await copyIn('de')).text).toContain('Trae agua')
  })

  test('is told the rest in the one of the form if there are no words in its own', async () => {
    const { subject, text } = await copyIn('de')
    expect(subject).toBe('Tu respuesta a «Ausflug in den Botanischen Garten»')
    expect(text).toContain('Teléfono\n  Sin responder')
  })

  test('without choosing, in the one of the form', async () => {
    expect((await copyIn()).subject).toBe('Tu respuesta a «Salida al jardín botánico»')
  })
})
