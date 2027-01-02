import type { MissingForm, OwnSubmissionList, Session } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const option = (id: string, label: string, more: object = {}) => ({ id, label, ...more })
/** Who represents each group, that is of a degree. */
const delegates = (title = 'Representantes', more: object = {}) =>
  ({
    ...newForm(title),
    pages: [
      {
        id: 'page',
        title: 'El grupo',
        blocks: [
          {
            id: 'block',
            questions: [
              {
                id: 'degree',
                type: 'choice',
                label: 'Grado',
                options: [option('law', 'Derecho'), option('art', 'Arte')],
              },
              {
                id: 'group',
                type: 'choices',
                label: '¿De qué grupo?',
                expected: 'any',
                optionsBy: 'degree',
                options: [
                  option('a1', 'Arte 1', { onlyWith: ['art'] }),
                  option('l1', 'Derecho 1', { onlyWith: ['law'] }),
                  option('l2', 'Derecho 2', { onlyWith: ['law'] }),
                ],
              },
            ],
          },
        ],
      },
    ],
    ...more,
  }) as Form

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>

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
  await keepPerson(database, marcos)
})

const ask = async (
  method: 'GET' | 'PUT' | 'POST' | 'PATCH',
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
  return { status: response.statusCode, body: response.json() }
}
const publish = async (slug: string, form = delegates()) =>
  publishForm(database, slug, form, await keepPerson(database, ines))
/** Marcos is in charge of them. */
const put = (slug: string, options: string[], emails = [marcos.email]) =>
  ask('PUT', `/api/manage/forms/${slug}/expected/group/in-charge`, {
    options: options.map((id) => ({ option: id, emails })),
  })
const answer = async (slug: string, groups: string[]) => {
  const answers = {
    degree: { option: groups[0]!.startsWith('a') ? 'art' : 'law' },
    group: groups.map((group) => ({ option: group })),
  }
  const payload = { version: 1, key: randomUUID(), answers, isAnonymous: false }
  const { status, body } = await ask('POST', `/api/forms/${slug}/submissions`, payload)
  expect(status).toBe(201)
  return (body as { number: string }).number
}
const missingOf = async (account = marcos) =>
  ((await ask('GET', '/api/submissions', undefined, account)).body as OwnSubmissionList).missing
const countOf = async (account = marcos) =>
  ((await ask('GET', '/api/session', undefined, account)).body as Session).missing
const labelsOf = (missing: MissingForm[] = []) =>
  missing.map(({ slug, options }) => `${slug}: ${options.map(({ label }) => label).join(', ')}`)

describe('what somebody is in charge of and has not arrived', () => {
  test('is among what it has sent, with what its link leaves answered', async () => {
    await publish('delegates')
    expect(await missingOf()).toBeUndefined()
    expect(await countOf()).toBeUndefined()
    await put('delegates', ['l2', 'a1'])
    expect(await missingOf()).toEqual([
      {
        slug: 'delegates',
        language: 'es',
        title: 'Representantes',
        options: [
          { label: 'Arte 1', key: 'group.options.a1.label', given: 'degree=art&group=a1' },
          { label: 'Derecho 2', key: 'group.options.l2.label', given: 'degree=law&group=l2' },
        ],
      },
    ])
    expect(await countOf()).toBe(2)
    // It is not of who has written it down.
    expect(await missingOf(ines)).toBeUndefined()
  })

  test('not once it arrives, whoever sends it, or if it is not needed', async () => {
    await publish('delegates', delegates('Representantes', { request: true }))
    await put('delegates', ['l1', 'l2', 'a1'])
    const number = await answer('delegates', ['l1', 'l2'])
    expect(labelsOf(await missingOf())).toEqual(['delegates: Arte 1'])
    await ask('PUT', '/api/manage/forms/delegates/expected/group/not-needed', {
      options: ['a1'],
      reason: 'No hay',
    })
    expect(await missingOf()).toBeUndefined()
    await ask('PUT', `/api/manage/forms/delegates/submissions/${number}/state`, {
      state: 'denied',
      from: 'received',
      message: 'No es de ese grupo',
      isTold: false,
      isEmailed: false,
    })
    expect(labelsOf(await missingOf())).toEqual(['delegates: Derecho 1, Derecho 2'])
  })

  test('not while the form cannot be answered', async () => {
    await publish('delegates')
    await put('delegates', ['l1'])
    await ask('PATCH', '/api/manage/forms/delegates', { state: 'closed' })
    expect(await missingOf()).toBeUndefined()
    await ask('PATCH', '/api/manage/forms/delegates', { state: 'open' })
    expect(await countOf()).toBe(1)
  })

  test('not if its address has not been checked', async () => {
    await publish('delegates')
    await put('delegates', ['l1'])
    expect(await missingOf({ ...marcos, isEmailVerified: false })).toBeUndefined()
  })

  test('not of what the form no longer has', async () => {
    await publish('delegates')
    await put('delegates', ['l1', 'a1'])
    const form = delegates()
    const [, group] = form.pages[0]!.blocks[0]!.questions
    if (group?.type !== 'choices') throw new Error('It is not there')
    group.options = group.options.filter(({ id }) => id !== 'l1')
    await publish('delegates', form)
    expect(labelsOf(await missingOf())).toEqual(['delegates: Arte 1'])
  })

  test('first, of the form that closes before', async () => {
    await publish('one', delegates('Actas'))
    await publish('two', delegates('Horarios'))
    await publish('three', delegates('Becas'))
    for (const slug of ['one', 'two', 'three']) await put(slug, ['l1'])
    const closesAt = '2099-04-09T12:00:00.000Z'
    await ask('PATCH', '/api/manage/forms/two', { closesAt })
    expect(labelsOf(await missingOf())).toEqual(['two: Derecho 1', 'one: Derecho 1', 'three: Derecho 1'])
    expect((await missingOf())![0]).toMatchObject({ closesAt })
  })

  test('in the languages of its form, only with these texts', async () => {
    const texts = {
      title: { text: 'Delegates' },
      'group.options.l1.label': { text: 'Law 1' },
      'group.options.l2.label': { text: 'Law 2' },
      'group.label': { text: 'Which group?' },
    }
    const form = delegates('Representantes', { translations: { en: { offered: true, texts } } })
    await publish('delegates', form)
    await put('delegates', ['l1'])
    const [found] = (await missingOf())!
    expect(found!.translations).toEqual({
      en: {
        offered: true,
        texts: {
          title: { text: 'Delegates' },
          'group.label': { text: 'Which group?' },
          'group.options.l1.label': { text: 'Law 1' },
        },
      },
    })
  })
})
