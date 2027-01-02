import type { Expected, ExpectedOption } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { readSheets } from './read-sheets.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

const degrees = { history: 'Historia', art: 'Arte' }
const option = (id: string, label: string, more: object = {}) => ({ id, label, ...more })
/** Who represents each group, that is of a degree. */
const delegates = (expected: 'any' | 'once' | 'no' = 'any', groups?: object[], more: object = {}) =>
  ({
    ...newForm('Representantes'),
    ...more,
    pages: [
      {
        id: 'page',
        title: '',
        blocks: [
          {
            id: 'block',
            questions: [
              {
                id: 'degree',
                type: 'choice',
                label: 'Grado',
                options: Object.entries(degrees).map(([id, label]) => option(id, label)),
              },
              {
                id: 'group',
                type: 'choices',
                label: '¿De qué grupo?',
                ...(expected !== 'no' && { expected }),
                options: groups ?? [
                  option('a1', 'Arte 1'),
                  option('h1', 'Historia 1'),
                  option('h2', 'Historia 2'),
                  option('other', 'Otro', { asksWhich: true }),
                  option('none', 'Ninguno', { above: 'none' }),
                ],
              },
            ],
          },
        ],
      },
    ],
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
})

type Account = typeof ines
const ask = async (url: string, account?: Account, method = 'GET', payload?: object) => {
  const response = await app.inject({
    url,
    method: method as 'GET',
    ...(account && { headers: await headersOf(database, account) }),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.json() }
}
const manage = '/api/manage/forms/delegates'
const publish = async (form: Form) =>
  publishForm(database, 'delegates', form, await keepPerson(database, ines))
const choose = (chosen: string[], other?: string) => [
  ...chosen.map((each) => ({ option: each })),
  ...(other ? [{ option: 'other', text: other }] : []),
]
const send = async (chosen: string[], { other, version = 1 }: { other?: string; version?: number } = {}) => {
  const { status, body } = await ask('/api/forms/delegates/submissions', undefined, 'POST', {
    version,
    key: randomUUID(),
    answers: { degree: { option: 'history' }, group: choose(chosen, other) },
    isAnonymous: false,
  })
  return { status, number: body.number as string }
}
const read = async () => (await ask(`${manage}/expected`, ines)).body as Expected
/** Such as `a1:0 h1:2`. */
const totals = (options: ExpectedOption[]) => options.map(({ id, total }) => `${id}:${total}`).join(' ')
const leaveOut = (options: string[], reason?: string, question = 'group', account = ines) =>
  ask(`${manage}/expected/${question}/not-needed`, account, 'PUT', { options, ...(reason && { reason }) })
const reasons = async () =>
  (await read()).questions[0]!.options.flatMap(({ id, notNeeded }) =>
    notNeeded ? [`${id}: ${notNeeded.reason} (${notNeeded.by})`] : [],
  )

describe('what has arrived', () => {
  test('of each option, with the last ones', async () => {
    await publish(delegates())
    await send(['h1'])
    await send(['h1', 'h2'])
    const numbers = [await send(['h1']), await send(['h1'])].map(({ number }) => number)
    const [question] = (await read()).questions
    expect(question).toMatchObject({ id: 'group', label: '¿De qué grupo?', isOnce: false })
    expect(totals(question!.options)).toBe('a1:0 h1:4 h2:1')
    const { latest } = question!.options[1]!
    expect(latest).toHaveLength(3)
    expect(latest.slice(0, 2).map(({ number }) => number)).toEqual(numbers.toReversed())
  })

  test('what is denied or withdrawn is as if it had not', async () => {
    await publish(delegates('any', undefined, { request: true }))
    const [denied, withdrawn] = [await send(['h1']), await send(['h1'])]
    await send(['h2'])
    await database.query(`update submissions set state = 'denied' where number = $1`, [denied.number])
    await database.query(`update submissions set state = 'withdrawn' where number = $1`, [withdrawn.number])
    expect(totals((await read()).questions[0]!.options)).toBe('a1:0 h1:0 h2:1')
  })

  test('what is not in the list goes apart, as it was written', async () => {
    await publish(delegates())
    const { number } = await send([], { other: 'Historia 3' })
    await send(['none'])
    await send(['h2'])
    await publish(delegates('any', [option('a1', 'Arte 1'), option('h1', 'Historia 1')]))
    const { others } = (await read()).questions[0]!
    expect(others.total).toBe(3)
    expect(others.latest.map(({ text }) => text)).toEqual(['Historia 2', 'Ninguno', 'Otro: Historia 3'])
    expect(others.latest[2]!.number).toBe(number)
  })

  test('the names of who has sent it, if it is known', async () => {
    await publish(delegates())
    await ask(manage, ines, 'PATCH', { needsAccount: true })
    await ask('/api/forms/delegates/submissions', marcos, 'POST', {
      version: 1,
      key: randomUUID(),
      answers: { group: choose(['a1']) },
      isAnonymous: false,
    })
    expect((await read()).questions[0]!.options[0]!.latest[0]!.person).toBe(marcos.name)
  })

  test('by the answers of the question on which the options depend, in their order', async () => {
    const form = delegates('any', [
      option('a1', 'Arte 1', { onlyWith: ['art'] }),
      option('both', 'Mixto', { onlyWith: ['history', 'art'] }),
      option('any', 'Erasmus'),
      option('h1', 'Historia 1', { onlyWith: ['history'] }),
    ])
    Object.assign(form.pages[0]!.blocks[0]!.questions[1]!, { optionsBy: 'degree' })
    await publish(form)
    const [question] = (await read()).questions
    expect(question!.groupedBy).toBe('Grado')
    expect(question!.options.map(({ label, group }) => [label, group])).toEqual([
      ['Mixto', 'Historia, Arte'],
      ['Historia 1', 'Historia'],
      ['Arte 1', 'Arte'],
      ['Erasmus', undefined],
    ])
  })

  test('nothing is awaited if no question says it', async () => {
    await publish(delegates('no'))
    expect(await read()).toMatchObject({ questions: [] })
    expect((await ask(manage, ines)).body.isExpecting).toBe(false)
    await publish(delegates())
    expect((await ask(manage, ines)).body.isExpecting).toBe(true)
  })
})

describe('only one of each', () => {
  test('what has arrived cannot be sent again', async () => {
    await publish(delegates('once'))
    await send(['h1'])
    expect((await send(['h1'])).status).toBe(409)
    expect((await send(['h2'])).status).toBe(201)
    const { options } = (await ask('/api/forms/delegates')).body.form.pages[0].blocks[0].questions[1]
    expect(options.map(({ places }: { places?: number }) => places)).toEqual([
      undefined,
      0,
      0,
      undefined,
      undefined,
    ])
    expect((await ask(`${manage}/results`, ines)).body.questions[1]).not.toHaveProperty('left')
  })

  test('with all of them, it says that there is nothing else to send', async () => {
    const form = delegates('once', [option('h1', 'Historia 1')])
    Object.assign(form.pages[0]!.blocks[0]!.questions[1]!, { required: true })
    await publish(form)
    await send(['h1'])
    expect((await ask('/api/forms/delegates')).body.reason).toBe('complete')
  })
})

describe('what is not needed', () => {
  test('somebody says why, and can change its mind', async () => {
    await publish(delegates())
    expect((await leaveOut(['h1', 'h2'], '  Se ha unido a otro ')).status).toBe(200)
    expect(await reasons()).toEqual([
      'h1: Se ha unido a otro (Inés Robledo)',
      'h2: Se ha unido a otro (Inés Robledo)',
    ])
    await leaveOut(['h2'], 'Este año no hay')
    await leaveOut(['h1'])
    expect(await reasons()).toEqual(['h2: Este año no hay (Inés Robledo)'])
  })

  test('only of what is awaited', async () => {
    await publish(delegates())
    const changed = { status: 409, body: { error: 'changed' } }
    expect(await leaveOut(['h1', 'nothing'], 'No')).toEqual(changed)
    expect(await leaveOut(['other'], 'No')).toEqual(changed)
    expect(await leaveOut(['history'], 'No', 'degree')).toEqual(changed)
    expect((await leaveOut(['h1'], '   ')).status).toBe(400)
    expect(await reasons()).toEqual([])
  })
})

/** Who has to send each one. */
const put = (people: Record<string, string[]>, question = 'group', account = ines) =>
  ask(`${manage}/expected/${question}/in-charge`, account, 'PUT', {
    options: Object.entries(people).map(([id, emails]) => ({ option: id, emails })),
  })
const inCharge = async () =>
  (await read()).questions[0]!.options.map(({ id, inCharge: emails }) =>
    `${id}: ${emails.map(({ email }) => email).join(' ')}`.trim(),
  )

const since = async () =>
  (await database.query('select added_at from in_charge where email = $1', ['ana@example.org'])).rows

describe('who is in charge of each one', () => {
  test('there can be several, and what is said is instead of what was there', async () => {
    await publish(delegates())
    expect(await inCharge()).toEqual(['a1:', 'h1:', 'h2:'])
    expect(
      (
        await put({
          a1: [' Ana@example.org ', 'ana@example.org', 'bruno@example.org'],
          h1: ['carla@example.org'],
        })
      ).status,
    ).toBe(200)
    expect(await inCharge()).toEqual([
      'a1: ana@example.org bruno@example.org',
      'h1: carla@example.org',
      'h2:',
    ])
    await put({ a1: ['bruno@example.org'], h1: [], h2: ['bruno@example.org'] })
    expect(await inCharge()).toEqual(['a1: bruno@example.org', 'h1:', 'h2: bruno@example.org'])
  })

  test('who stays is there since the same moment', async () => {
    await publish(delegates())
    await put({ a1: ['ana@example.org'] })
    const before = await since()
    await put({ a1: ['ana@example.org', 'bruno@example.org'] })
    expect(await since()).toEqual(before)
  })

  test('nothing is kept if one of them is wrong', async () => {
    await publish(delegates())
    const ana = ['ana@example.org']
    expect(await put({ a1: ana, h1: ['ana'] })).toEqual({ status: 422, body: { error: 'not_an_email' } })
    expect((await put({ a1: ana, nothing: ana })).status).toBe(409)
    expect((await put({ history: ana }, 'degree')).status).toBe(409)
    expect((await put({ a1: Array.from({ length: 6 }, (_, index) => `${index}@example.org`) })).status).toBe(
      400,
    )
    expect(await inCharge()).toEqual(['a1:', 'h1:', 'h2:'])
  })
})

/** To Marcos. */
const give = async (settings: object) =>
  (await ask(`${manage}/members`, ines, 'POST', { email: marcos.email, ...settings })).status

describe('who can see it', () => {
  test('who sees all the submissions', async () => {
    await publish(delegates())
    expect((await ask(`${manage}/expected`, marcos)).status).toBe(403)
    await keepPerson(database, marcos)
    expect(await give({ role: 'viewer' })).toBe(200)
    expect((await ask(`${manage}/expected`, marcos)).status).toBe(200)
    expect((await leaveOut(['h1'], 'No hay', 'group', marcos)).status).toBe(200)
    expect((await ask(`${manage}/expected`, lorena)).status).toBe(403)
  })

  test('not who only sees some of them: it would seem that the others are missing', async () => {
    await publish(delegates())
    await keepPerson(database, marcos)
    expect(await give({ role: 'partial', part: { question: 'degree', options: ['art'] } })).toBe(200)
    expect((await ask(`${manage}/expected`, marcos)).status).toBe(403)
    expect((await leaveOut(['h1'], 'No hay', 'group', marcos)).status).toBe(403)
    expect((await put({ h1: [marcos.email] }, 'group', marcos)).status).toBe(403)
  })
})

const download = async (timeZone: string) =>
  app.inject({
    url: `${manage}/expected.xlsx?timeZone=${timeZone}`,
    headers: await headersOf(database, ines),
  })

test('the list in a spreadsheet', async () => {
  await publish(delegates())
  const { number } = await send(['h1'])
  await leaveOut(['h2'], 'Este año no hay')
  await put({ a1: ['ana@example.org', 'bruno@example.org'] })
  const { headers, rawPayload } = await download('Europe/Madrid')
  expect(headers['content-disposition']).toBe('attachment; filename="delegates-que-falta.xlsx"')
  const { 'De qué grupo': sheet } = readSheets(rawPayload)
  const [headings, ...rows] = sheet!
  expect(headings).toEqual([
    'A: ¿De qué grupo?',
    'B: Responsable',
    'C: Estado',
    'D: Respuestas',
    'E: Última',
    'F: Número',
    'G: Por qué no hace falta',
  ])
  expect(rows.map((row) => row.filter((cell) => !cell.startsWith('E')))).toEqual([
    ['A: Arte 1', 'B: ana@example.org, bruno@example.org', 'C: Falta', 'D: 0'],
    ['A: Historia 1', 'C: Ha llegado', 'D: 1', `F: ${number}`],
    ['A: Historia 2', 'C: No hace falta', 'D: 0', 'G: Este año no hay'],
  ])
  expect((await download('Nowhere')).statusCode).toBe(400)
})
