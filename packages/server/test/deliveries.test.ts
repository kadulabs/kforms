import type {
  AnsweredForm,
  DeliveredSheet,
  DeliverySheet,
  OwnSubmissionList,
  RefusedForm,
  SheetToDeliver,
  SubmissionTable,
} from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { submit } from '../src/submissions.ts'
import { createDatabase } from './database.ts'
import { readSheets } from './read-sheets.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

// A form that nobody answers. It is of Inés, that writes one for each person. Marcos reads his. Lorena can only see the table.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Curso de verano',
  pages: [
    {
      id: 'course',
      title: '',
      blocks: [
        {
          id: 'what',
          questions: [
            { id: 'name', type: 'text', label: 'Nombre', required: true },
            { id: 'hours', type: 'number', label: 'Horas', unit: 'h', max: 100 },
            { id: 'passed', type: 'yes-no', label: 'Apto' },
            {
              id: 'why',
              type: 'text',
              label: 'Por qué no',
              showIf: { question: 'passed', answers: ['no'] },
            },
            { id: 'sent', type: 'text', label: 'Correo' },
            { id: 'rules', type: 'consent', label: 'Las normas', required: true },
          ],
        },
      ],
    },
  ],
  letters: [
    {
      id: 'certificate',
      title: 'Certificado',
      text: '{name} ha hecho el curso de {hours}. Se le ha mandado a {$email}.',
    },
  ],
}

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
  await publishForm(database, 'course', form, await keepPerson(database, ines))
  await database.query(
    `insert into form_members (form_id, user_id, role) select id, $1, 'viewer' from forms`,
    [await keepPerson(database, lorena)],
  )
  await database.query('update forms set is_delivered = true')
})

const ask = async (url: string, account?: typeof ines, payload?: object, method = 'PUT') =>
  app.inject({
    url,
    method: payload ? (method as 'PUT') : 'GET',
    headers: account ? await headersOf(database, account) : {},
    ...(payload && { payload }),
  })
const deliveries = '/api/manage/forms/course/deliveries'
const columns = ['name', 'hours']
const see = async (sheet: SheetToDeliver) => {
  const response = await ask(deliveries, ines, sheet)
  expect(response.statusCode).toBe(200)
  return response.json<DeliveredSheet>()
}
/** As somebody does it: it looks at what is going to be given, and then it says that it is right. */
const give = async (sheet: SheetToDeliver) => see({ ...sheet, seen: (await see(sheet)).seen })
const table = async () => (await ask('/api/manage/forms/course/submissions', lorena)).json<SubmissionTable>()
const ownOf = async (account: typeof ines) =>
  (await ask('/api/submissions', account)).json<OwnSubmissionList>().submissions

test('what can be written, with the titles of the file, where none is like another one', async () => {
  const sheet = (await ask(deliveries, ines)).json<DeliverySheet>()
  expect(sheet).toEqual({
    columns: [
      { id: 'name', heading: 'Nombre', isRequired: true },
      { id: 'hours', heading: 'Horas (h)', isRequired: false },
      { id: 'passed', heading: 'Apto', isRequired: false },
      { id: 'why', heading: 'Por qué no', isRequired: false },
      { id: 'sent', heading: 'Correo (2)', isRequired: false },
    ],
    notInSheet: ['Las normas'],
    form,
  })
  // With nobody yet, it is the one to fill in.
  const file = await ask('/api/manage/forms/course/submissions.xlsx', ines)
  const [[titles] = []] = Object.values(readSheets(file.rawPayload))
  expect(titles!.map((title) => title.replace(/^\w+: /, ''))).toEqual([
    'Número',
    'Correo',
    'Entregada',
    'Nombre',
    'Horas (h)',
    'Apto',
    'Por qué no',
    'Correo (2)',
    'Las normas',
  ])
})

test('first it is only told, and then each person has its own', async () => {
  await keepPerson(database, marcos)
  const sheet = {
    columns,
    rows: [
      { email: ` ${marcos.email.toUpperCase()} `, cells: ['Marcos', 20] },
      { email: 'nueva@example.org', cells: ['Ana', '15'] },
    ],
  }
  const seen = await see(sheet)
  expect(seen).toMatchObject({
    isSaved: false,
    added: 2,
    changed: 0,
    withoutAccount: 1,
    same: 0,
    wrong: 0,
    deliveries: [
      {
        email: marcos.email,
        changed: [
          { label: 'Nombre', after: ['Marcos'] },
          { label: 'Horas', after: ['20\u00a0h'] },
        ],
      },
      { email: 'nueva@example.org' },
    ],
  })
  expect((await table()).total).toBe(0)
  expect(await see({ ...sheet, seen: seen.seen })).toMatchObject({ isSaved: true, added: 2 })

  // In the order of the sheet, with whose it is although it has no account.
  const { submissions, hasPeople } = await table()
  expect(hasPeople).toBe(true)
  expect(submissions.map(({ deliveredTo, person }) => [deliveredTo, person?.name])).toEqual([
    [marcos.email, marcos.name],
    ['nueva@example.org', undefined],
  ])

  const [own, ...others] = await ownOf(marcos)
  expect(others).toEqual([])
  expect(own).toMatchObject({ title: 'Curso de verano', isReceived: true, changes: 'never' })
  const read = (await ask(`/api/submissions/${own!.number}`, marcos)).json<AnsweredForm>()
  expect(read).toMatchObject({ isReceived: true, answers: { name: 'Marcos', hours: 20 } })
  expect(read).not.toHaveProperty('again')
  const letter = (await ask(`/api/submissions/${own!.number}/letters/certificate`, marcos)).body
  expect(letter).toContain(marcos.email)
  // Nobody else reads it.
  expect((await ask(`/api/submissions/${own!.number}`, lorena)).statusCode).toBe(404)
})

test('who signs in later finds what was waiting for it, if its address has been checked', async () => {
  await give({ columns, rows: [{ email: marcos.email, cells: ['Marcos', 20] }] })
  await keepPerson(database, { ...marcos, isEmailVerified: false })
  expect(await ownOf({ ...marcos, isEmailVerified: false })).toEqual([])
  await keepPerson(database, { ...marcos, email: marcos.email.toUpperCase() })
  expect(await ownOf(marcos)).toHaveLength(1)
})

describe('the same file again', () => {
  const rows = [
    { email: 'a@example.org', cells: ['Ana', 15] },
    { email: 'b@example.org', cells: ['Bea', 15] },
  ]

  test('gives only what is new', async () => {
    await give({ columns, rows })
    expect(await give({ columns, rows })).toMatchObject({ isSaved: false, added: 0, same: 2 })
    const more = [...rows, { email: 'a@example.org', cells: ['Ana', 30] }]
    expect(await give({ columns, rows: more })).toMatchObject({ isSaved: true, added: 1, same: 2 })
    expect((await table()).total).toBe(3)
  })

  test('with its numbers, changes what says another thing and keeps what is blank', async () => {
    await give({ columns, rows })
    const numbers = (await table()).submissions.map(({ number }) => number)
    const changed = {
      columns,
      rows: [
        { email: '', number: numbers[0]!.toLowerCase(), cells: [null, 25] },
        { email: 'b@example.org', number: numbers[1]!, cells: ['Bea', 15] },
      ],
    }
    expect(await give(changed)).toMatchObject({
      isSaved: true,
      added: 0,
      changed: 1,
      same: 1,
      deliveries: [
        {
          email: 'a@example.org',
          number: numbers[0],
          changed: [{ label: 'Horas', before: ['15\u00a0h'], after: ['25\u00a0h'] }],
        },
      ],
    })
    const [first, second] = (await table()).submissions
    expect(first).toMatchObject({ texts: ['Ana', '25\u00a0h', '', '', '', ''] })
    expect(first).toHaveProperty('changedAt')
    expect(second).not.toHaveProperty('changedAt')
  })

  test('if somebody changes one meanwhile, nothing is kept', async () => {
    await give({ columns, rows })
    const { number } = (await table()).submissions[0]!
    const change = { columns, rows: [{ email: '', number, cells: [null, 25] }] }
    const { seen } = await see(change)
    await give({ columns, rows: [{ email: '', number, cells: [null, 30] }] })
    const late = await see({ ...change, seen })
    expect(late).toMatchObject({ isSaved: false, changed: 1 })
    expect(late.seen).not.toBe(seen)
  })
})

test('with one thing wrong nothing is given, and it is said in which row it is', async () => {
  await give({ columns, rows: [{ email: 'a@example.org', cells: ['Ana', 15] }] })
  const { number } = (await table()).submissions[0]!
  await database.query('update forms set is_delivered = false')
  const answers = { name: 'Eva', rules: true }
  const sent = await submit(database, 'course', { version: 1, key: randomUUID(), answers })
  if ('refused' in sent) throw new Error(sent.refused)
  await database.query('update forms set is_delivered = true')
  const all = ['name', 'hours', 'passed', 'why']
  const found = await give({
    columns: all,
    rows: [
      { email: '', cells: ['Ana', null, null, null] },
      { email: 'ana', cells: ['Ana', null, null, null] },
      { email: 'c@example.org', cells: [null, 400, null, null] },
      { email: 'c@example.org', cells: ['Carla', null, 'sí', 'No vino'] },
      { email: 'd@example.org', cells: ['Dani', null, null, null] },
      { email: 'd@example.org', cells: ['Dani', null, null, null] },
      { email: '', number: '2222-2222', cells: ['Ana', null, null, null] },
      { email: 'c@example.org', number, cells: ['Ana', null, null, null] },
      { email: '', number, cells: ['Ana B.', null, null, null] },
      { email: '', number, cells: ['Ana C.', null, null, null] },
      { email: '', number: sent.receipt.number, cells: ['Eva B.', null, null, null] },
    ],
  })
  expect(found.isSaved).toBe(false)
  expect(found.wrong).toBe(found.problems.length)
  expect(
    found.problems.map(({ row, label, problem }) =>
      [row, label, problem].filter((each) => each !== undefined).join(' · '),
    ),
  ).toMatchInlineSnapshot(`
    [
      "0 · Falta el correo de la persona.",
      "1 · El correo no está bien escrito.",
      "2 · Nombre · Falta responder esta pregunta.",
      "2 · Horas · El máximo es 100 h.",
      "3 · Por qué no · Con lo demás que dice la fila, aquí no se pregunta. Déjala en blanco.",
      "5 · Hay otra fila igual para la misma persona. Deja sólo una.",
      "6 · Ninguna respuesta tiene ese número. Si es para alguien nuevo, deja el número en blanco.",
      "7 · Ese número es de otro correo. Para dárselo a otra persona, deja el número en blanco.",
      "9 · Ese número está en dos filas. Deja sólo una.",
      "10 · La envió la propia persona: desde aquí no se puede cambiar.",
    ]
  `)
  // By the address or, without it, by the number.
  expect(found.problems.map(({ of }) => of).slice(0, 3)).toEqual(['', 'ana', 'c@example.org'])
  expect(found.problems.at(-1)!.of).toBe(sent.receipt.number)
  expect((await table()).total).toBe(2)
})

const open = async (account?: typeof ines) => (await ask('/api/forms/course', account)).json<RefusedForm>()

const write = async (given: object, number?: string, account = ines) => {
  const response = await ask(
    number ? `${deliveries}/${number}` : deliveries,
    account,
    { email: marcos.email, answers: { name: 'Marcos', hours: 20 }, isTold: false, ...given },
    number ? 'PUT' : 'POST',
  )
  return { status: response.statusCode, ...response.json<{ number?: string; error?: string }>() }
}

const changedAtOf = async (number: string) => {
  const response = await ask(`/api/manage/forms/course/submissions/${number}`, ines)
  const { changedAt } = response.json<{ changedAt?: string }>()
  return changedAt ? { changedAt } : {}
}

describe('one by hand', () => {
  test('its person reads it, and what it cannot accept for it stays blank', async () => {
    await keepPerson(database, marcos)
    const { status, number } = await write({ answers: { name: ' Marcos ', hours: 20, rules: true } })
    expect(status).toBe(201)
    expect(await ownOf(marcos)).toMatchObject([{ number, isReceived: true }])
    const { submissions } = await table()
    expect(submissions).toMatchObject([{ number, deliveredTo: marcos.email }])
    expect(submissions[0]!.texts).toEqual(['Marcos', '20\u00a0h', '', '', '', ''])
    // Without having seen that it was already there.
    expect(await write({})).toMatchObject({ status: 409, error: 'already' })
  })

  test('with something wrong it is not kept', async () => {
    expect(await write({ email: 'marcos' })).toMatchObject({ status: 422, error: 'invalid_email' })
    expect(await write({ answers: { hours: 20 } })).toMatchObject({ status: 422, error: 'invalid_answers' })
    expect(await write({ answers: { name: 'Marcos', hours: 200 } })).toMatchObject({ status: 422 })
    expect((await table()).total).toBe(0)
  })

  test('it is changed if nobody has changed it meanwhile', async () => {
    const { number } = await write({})
    expect(await write({ answers: { name: 'Marcos Vidal' } }, number)).toMatchObject({ status: 200, number })
    expect(await write({}, number)).toMatchObject({ status: 409, error: 'changed' })
    const seen = await changedAtOf(number!)
    expect(await write({ ...seen }, number)).toMatchObject({ status: 200 })
    expect((await table()).submissions[0]!.texts.slice(0, 2)).toEqual(['Marcos', '20\u00a0h'])
  })

  test('a wrong address can be changed until somebody signs in with it', async () => {
    const { number } = await write({ email: 'marcso@example.org' })
    await keepPerson(database, marcos)
    expect(await write({}, number)).toMatchObject({ status: 200 })
    expect(await ownOf(marcos)).toMatchObject([{ number }])
    expect(await write({ email: 'ana@example.org', ...(await changedAtOf(number!)) }, number)).toMatchObject({
      status: 409,
      error: 'has_reader',
    })
    expect(await ownOf(marcos)).toHaveLength(1)
  })

  test('not one that its person sent, nor one that there is not, nor if the form is answered again', async () => {
    await database.query('update forms set is_delivered = false')
    const sent = { version: 1, key: randomUUID(), answers: { name: 'Ana', rules: true }, isAnonymous: false }
    const arrived = await ask('/api/forms/course/submissions', undefined, sent, 'POST')
    expect(arrived.statusCode).toBe(201)
    expect(await write({})).toMatchObject({ status: 409, error: 'not_delivered' })
    await database.query('update forms set is_delivered = true')
    const { number } = arrived.json<{ number: string }>()
    expect(await write({}, number)).toMatchObject({ status: 404 })
    expect(await write({}, 'AAAA-AAAA')).toMatchObject({ status: 404 })
  })

  test('only who can edit the form does it', async () => {
    expect(await write({}, undefined, lorena)).toMatchObject({ status: 403 })
    const { number } = await write({})
    expect(await write({}, number, lorena)).toMatchObject({ status: 403 })
    expect(await write({}, number, marcos)).toMatchObject({ status: 403 })
  })
})

describe('at the address of the form', () => {
  test('each person finds its own, and there is nothing to answer', async () => {
    await keepPerson(database, marcos)
    await give({ columns, rows: [{ email: marcos.email, cells: ['Marcos', 20] }] })
    expect(await open()).toMatchObject({ reason: 'delivered', title: 'Curso de verano' })
    expect(await open()).not.toHaveProperty('received')
    expect(await open(marcos)).toMatchObject({
      reason: 'delivered',
      account: marcos.email,
      received: [{ number: (await ownOf(marcos))[0]!.number }],
    })
    expect((await open(ines)).received).toEqual([])
    expect((await ask('/api/forms')).json()).toEqual({ forms: [], sections: [] })
  })

  test('nobody can send anything', async () => {
    const answers = { name: 'Eva', rules: true }
    const sent = await ask(
      '/api/forms/course/submissions',
      undefined,
      { version: 1, key: randomUUID(), answers, isAnonymous: false },
      'POST',
    )
    expect(sent.statusCode).toBe(410)
  })
})

describe('who can do it', () => {
  const sheet = { columns, rows: [{ email: 'a@example.org', cells: ['Ana', 15] }] }

  test('only who can change the form', async () => {
    expect((await ask(deliveries, lorena)).statusCode).toBe(403)
    expect((await ask(deliveries, lorena, sheet)).statusCode).toBe(403)
  })

  test('not if the form is one that people answer, or if it is stopped', async () => {
    await database.query('update forms set is_delivered = false')
    expect((await ask(deliveries, ines, sheet)).json()).toEqual({ error: 'not_delivered' })
    await database.query('update forms set is_delivered = true, stopped_at = now()')
    expect((await ask(deliveries, ines, sheet)).json()).toEqual({ error: 'not_delivered' })
  })

  test('nor with a column that the form does not have', async () => {
    const response = await ask(deliveries, ines, { ...sheet, columns: ['name', 'rules'] })
    expect([response.statusCode, response.json()]).toEqual([409, { error: 'other_columns' }])
  })
})

test('its owner decides it in the settings, and nobody else answers since then', async () => {
  await database.query('update forms set is_delivered = false')
  const settings = '/api/manage/forms/course'
  const changed = await ask(settings, ines, { isDelivered: true }, 'PATCH')
  expect(changed.json()).toMatchObject({ isDelivered: true, state: 'delivered' })
  expect((await ask(settings, ines, { isDelivered: false }, 'PATCH')).json()).toMatchObject({ state: 'open' })
})

test('with many people, each one has its own', async () => {
  const rows = Array.from({ length: 1000 }, (_, index) => ({
    email: `persona${index}@example.org`,
    cells: [`Persona ${index}`, index % 100],
  }))
  expect(await give({ columns, rows })).toMatchObject({ isSaved: true, added: 1000, withoutAccount: 1000 })
  const { total, submissions } = await table()
  expect([total, submissions[0]!.deliveredTo]).toEqual([1000, 'persona0@example.org'])
})
