import type { Results, SummaryLayout } from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

// The charts that somebody chooses for the summary of a form, and in which order.

const options = [
  { id: 'law', label: 'Derecho' },
  { id: 'arts', label: 'Bellas Artes' },
]
const formWith = (more: Partial<Form> = {}): Form => ({
  schemaVersion: 1,
  language: 'es',
  title: 'El comedor',
  request: true,
  pages: [
    {
      id: 'canteen',
      title: '',
      blocks: [
        {
          id: 'what',
          questions: [
            { id: 'faculty', type: 'choice', label: 'Facultad', options },
            { id: 'people', type: 'number', label: '¿Cuántos sois?' },
            { id: 'why', type: 'text', label: '¿Por qué?' },
          ],
        },
      ],
    },
  ],
  ...more,
})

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
  await publishForm(database, 'canteen', formWith(), await keepPerson(database, ines))
  await keepPerson(database, marcos)
  for (const [faculty, people] of [
    ['law', 2],
    ['law', 4],
    ['law', 6],
    ['arts', 1],
  ])
    // oxlint-disable-next-line no-await-in-loop -- So that they arrive in order.
    await send({ faculty: { option: faculty }, people, why: 'Porque sí' })
})

const send = async (answers: object) => {
  const payload = { version: 1, key: randomUUID(), answers }
  const response = await app.inject({ url: '/api/forms/canteen/submissions', method: 'POST', payload })
  expect(response.statusCode).toBe(201)
}
const manage = '/api/manage/forms/canteen'
const keep = async (layout: object, account = ines) =>
  (
    await app.inject({
      url: `${manage}/summary-layout`,
      method: 'PUT',
      headers: await headersOf(database, account),
      payload: layout,
    })
  ).statusCode
const resultsOf = async (query = '', account = ines) => {
  const headers = await headersOf(database, account)
  const response = await app.inject({ url: `${manage}/results${query}`, headers })
  expect(response.statusCode).toBe(200)
  return response.json<Results>()
}
const layoutWith = (...charts: SummaryLayout['parts'][number]['charts']): SummaryLayout => ({
  parts: [{ title: 'Lo principal', charts }],
})

describe('the charts that are seen first', () => {
  test('are the ones that somebody has chosen, in that order', async () => {
    expect(await resultsOf()).not.toHaveProperty('layout')
    const layout = {
      parts: [
        { title: 'Cómo van', charts: [{ about: 'time' as const }, { question: 'why' }] },
        { title: '', charts: [{ question: 'faculty' }] },
      ],
    }
    expect(await keep(layout)).toBe(204)
    const results = await resultsOf()
    expect(results.layout).toEqual(layout)
    // All the questions are still there, to see them too.
    expect(results.questions).toHaveLength(3)
    expect(await keep({ parts: [] })).toBe(204)
    expect(await resultsOf()).not.toHaveProperty('layout')
  })

  test('can be compared, each one by another question', async () => {
    await keep(
      layoutWith(
        { question: 'people' },
        { question: 'people', by: 'faculty' },
        { about: 'states', by: 'faculty' },
        { about: 'time', by: 'faculty' },
      ),
    )
    const [usual, compared, states, time] = (await resultsOf()).layout!.parts[0]!.charts
    expect(usual).toEqual({ question: 'people' })
    expect(compared).toMatchObject({
      by: 'faculty',
      compared: {
        groups: [
          { id: 'law', count: 3, average: 4, total: 12 },
          { id: 'arts', count: 1, average: 1 },
        ],
      },
    })
    expect(states).toMatchObject({
      compared: { options: [{ id: 'received' }], groups: [{ counts: [3] }, {}] },
    })
    // None is resolved yet.
    expect(time).toEqual({ about: 'time', by: 'faculty' })
    // The questions are as always.
    expect((await resultsOf()).questions[1]).not.toHaveProperty('compared')
    const some = (await resultsOf('?only=faculty.law')).layout!.parts[0]!.charts[1]!
    expect(some.compared!.groups).toHaveLength(1)
  })

  test('leave out what is not in the form, or cannot be told', async () => {
    const layout = {
      parts: [
        { title: 'Las notas', charts: [{ about: 'scores' as const }, { question: 'gone' }] },
        {
          title: 'Lo demás',
          charts: [
            { question: 'why', by: 'faculty' },
            { question: 'people', by: 'why' },
            { question: 'faculty', by: 'faculty' },
            { about: 'arrivals' as const, by: 'faculty' },
            {},
          ],
        },
      ],
    }
    await keep(layout)
    expect((await resultsOf()).layout).toEqual({
      parts: [
        {
          title: 'Lo demás',
          charts: [
            { question: 'why' },
            { question: 'people' },
            { question: 'faculty' },
            { about: 'arrivals' },
          ],
        },
      ],
    })
    await keep(layoutWith({ question: 'gone' }))
    expect(await resultsOf()).not.toHaveProperty('layout')
  })

  test('are chosen by who can change the form, for everybody that sees the summary', async () => {
    const layout = layoutWith({ question: 'people', by: 'faculty' }, { question: 'why' })
    const headers = await headersOf(database, ines)
    const add = (role: string) =>
      app.inject({
        url: `${manage}/members`,
        method: 'POST',
        headers,
        payload: { email: marcos.email, role },
      })
    await add('viewer')
    expect(await keep(layout, marcos)).toBe(403)
    await keep(layout)
    expect((await resultsOf('', marcos)).layout!.parts[0]!.charts).toHaveLength(2)
    await add('summary')
    const [compared] = (await resultsOf('', marcos)).layout!.parts[0]!.charts
    // Of Arts there is only one.
    expect(compared!.compared).toMatchObject({ few: 1, groups: [{ id: 'law' }] })
    expect(await resultsOf('?only=faculty.arts', marcos)).not.toHaveProperty('layout')
    await add('editor')
    expect(await keep({ parts: [] }, marcos)).toBe(204)
  })

  test('are not too many', async () => {
    const charts = Array.from({ length: 21 }, () => ({ question: 'people' }))
    expect(await keep(layoutWith(...charts))).toBe(400)
    expect(await keep({ parts: Array.from({ length: 11 }, () => ({ title: '', charts: [] })) })).toBe(400)
    expect(await keep(layoutWith({ question: 'Con espacios' }))).toBe(400)
  })
})
