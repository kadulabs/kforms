import type {
  AnsweredForm,
  ChangeableForm,
  ManagedSubmission,
  Receipt,
  StateMove,
  SubmissionTable,
  Team,
} from '@kaduforms/api'
import { type Answers, dayIn, type Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

// What the unit fills in of what it has received. Inés and Marcos fill it in, and Lorena has sent it.

const secret = 'Informe de la comisión'
const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Ayuda para un viaje',
  request: true,
  pages: [
    {
      id: 'aid',
      title: '',
      blocks: [
        {
          id: 'what',
          questions: [
            { id: 'why', type: 'text', label: 'Para qué' },
            { id: 'cost', type: 'number', label: 'Cuánto cuesta' },
          ],
        },
      ],
    },
  ],
  team: {
    id: 'team',
    title: `${secret}: lo que falta`,
    blocks: [
      {
        id: 'inside',
        questions: [
          { id: 'report', type: 'text', label: secret, help: 'Sólo para la comisión.' },
          {
            id: 'result',
            type: 'choice',
            label: 'Propuesta',
            told: true,
            options: [
              { id: 'all', label: 'Todo' },
              { id: 'part', label: 'Una parte' },
            ],
          },
          { id: 'amount', type: 'number', label: 'Importe concedido', told: true, decimals: 2 },
          {
            id: 'rest',
            type: 'number',
            label: 'Lo que no se paga',
            calculation: { formula: '{cost} - {amount}' },
          },
          { id: 'paid', type: 'date', label: 'Pagado el' },
        ],
      },
    ],
  },
  translations: {
    en: {
      offered: true,
      texts: {
        'why.label': { text: 'What for', from: 'Para qué' },
        'amount.label': { text: 'What is paid', from: 'Importe concedido' },
        'result.options.part.label': { text: 'A part of it', from: 'Una parte' },
        'report.label': { text: 'Report of the committee', from: secret },
      },
    },
  },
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
  await publishForm(database, 'aid', form, await keepPerson(database, ines))
  await database.query('update forms set needs_account = true')
  await database.query(
    `insert into form_members (form_id, user_id, role) select id, $1, 'viewer' from forms`,
    [await keepPerson(database, marcos)],
  )
})

const ask = async (
  url: string,
  account: typeof ines | undefined,
  method: 'GET' | 'PUT' | 'POST' | 'PATCH' = 'GET',
  payload?: object,
) => {
  const headers = account && (await headersOf(database, account))
  const response = await app.inject({
    url,
    method,
    ...(headers && { headers }),
    ...(payload && { payload }),
  })
  const isJson = `${response.headers['content-type']}`.includes('json')
  return {
    status: response.statusCode,
    body: (isJson ? response.json() : response.body) as unknown,
    written: response.body,
  }
}
const manage = '/api/manage/forms/aid/submissions'
const answers: Answers = { why: 'Un congreso', cost: 300 }
const send = async (
  sent = answers,
  { language, version = 1 }: { language?: string; version?: number } = {},
) => {
  const payload = {
    version,
    key: randomUUID(),
    answers: sent,
    isAnonymous: false,
    ...(language && { language }),
  }
  const { status, body } = await ask('/api/forms/aid/submissions', lorena, 'POST', payload)
  expect(status).toBe(201)
  return (body as Receipt).number
}
const fill = async (number: string, filled: Record<string, unknown>, revision: number, who = ines) =>
  (await ask(`${manage}/${number}/team`, who, 'PUT', { answers: filled, revision })).status
const read = async (number: string) =>
  ((await ask(`${manage}/${number}`, ines)).body as ManagedSubmission).team as Team
const table = async (query = '') => (await ask(`${manage}${query}`, ines)).body as SubmissionTable
const own = async (number: string) => (await ask(`/api/submissions/${number}`, lorena)).body as AnsweredForm
const move = async (number: string, from: string, state: string, moved: Partial<StateMove> = {}) =>
  (await ask(`${manage}/${number}/state`, ines, 'PUT', { from, state, ...moved })).status
const publishAnother = (next: Form, number = 2) =>
  database.query(
    `with version as (
      insert into form_versions (form_id, number, definition) select id, $2, $1 from forms returning form_id
    ) update forms set published_version = $2 from version where id = form_id`,
    [JSON.stringify(next), number],
  )
const withQuestions = (
  change: (questions: NonNullable<Form['team']>['blocks'][0]['questions']) => unknown[],
) =>
  ({
    ...form,
    team: { ...form.team, blocks: [{ id: 'inside', questions: change(form.team!.blocks[0]!.questions) }] },
  }) as Form

describe('who sees what is received', () => {
  test('fills it in, and it is kept who has changed what', async () => {
    const number = await send()
    expect(await read(number)).toEqual({ isAsked: true, answers: {}, revision: 0, others: [], changes: [] })
    expect(await fill(number, { report: 'Bien', amount: 200 }, 0)).toBe(200)
    expect(await fill(number, { report: 'Bien', amount: 250, result: { option: 'part' } }, 1, marcos)).toBe(
      200,
    )
    const team = await read(number)
    expect(team).toMatchObject({
      answers: { report: 'Bien', amount: 250, rest: 50, result: { option: 'part' } },
      revision: 2,
    })
    expect(team.changes).toMatchObject([
      {
        by: { name: ines.name, isYou: true },
        changed: [
          { label: secret, after: ['Bien'] },
          { label: 'Importe concedido', after: ['200'] },
          { label: 'Lo que no se paga', after: ['100'] },
        ],
      },
      { by: { name: marcos.name, isYou: false } },
    ])
    expect(team.changes[1]!.changed).toEqual(
      expect.arrayContaining([
        { label: 'Importe concedido', before: ['200'], after: ['250'] },
        { label: 'Propuesta', after: ['Una parte'] },
      ]),
    )
  })

  test('does not write over what somebody else has filled in meanwhile', async () => {
    const number = await send()
    const both = await Promise.all([
      fill(number, { report: 'Uno' }, 0),
      fill(number, { report: 'Otro' }, 0, marcos),
    ])
    expect(both.toSorted()).toEqual([200, 409])
    expect((await read(number)).changes).toHaveLength(1)
  })

  test('to keep the same thing is not to change it', async () => {
    const number = await send()
    await fill(number, { report: 'Uno' }, 0)
    expect(await fill(number, { report: 'Uno' }, 1)).toBe(200)
    expect(await read(number)).toMatchObject({ revision: 1, changes: [{}] })
  })

  test('cannot fill in what is wrong, what is not asked, nor another form', async () => {
    const number = await send()
    expect(await fill(number, { amount: 'mucho' }, 0)).toBe(422)
    expect(await fill(number, { why: 'Otra cosa' }, 0)).toBe(422)
    expect(await fill('0000-0000', { report: 'Uno' }, 0)).toBe(404)
    expect(await fill(number, { report: 'Uno' }, 0, lorena)).toBe(403)
    const { team: _, ...plain } = form
    await publishAnother(plain)
    expect(await fill(number, { report: 'Uno' }, 0)).toBe(404)
    expect(await read(number)).toBeUndefined()
  })

  test('sees it in the table, where it can be searched and put in order, and in what is downloaded', async () => {
    const [cheap, dear, blank] = [await send(), await send(), await send()]
    await fill(cheap, { amount: 9, report: 'Le falta el acta' }, 0)
    await fill(dear, { amount: 100, paid: '2027-03-15' }, 0)
    const { columns, submissions } = await table()
    expect(columns.map(({ label, isOfTeam }) => `${label}${isOfTeam ? ' *' : ''}`)).toEqual([
      'Para qué',
      'Cuánto cuesta',
      `${secret} *`,
      'Propuesta *',
      'Importe concedido *',
      'Lo que no se paga *',
      'Pagado el *',
    ])
    expect(submissions.at(-1)!.texts).toEqual(['Un congreso', '300', 'Le falta el acta', '', '9', '291', ''])
    const numbers = async (query: string) => (await table(query)).submissions.map(({ number }) => number)
    expect(await numbers('?search=acta')).toEqual([cheap])
    expect(await numbers('?sort=amount&order=asc')).toEqual([cheap, dear, blank])
    const csv = (await ask(`${manage}.csv`, ines)).written
    expect(csv).toContain('Importe concedido')
    expect(csv).toContain('2027-03-15')
    const { submissions: kept } = (await ask(`${manage}.json`, ines)).body as { submissions: object[] }
    expect(kept.at(-1)).toMatchObject({
      answers,
      team: { amount: 9, report: 'Le falta el acta', rest: 291 },
    })
    expect(kept[0]).not.toHaveProperty('team')
    expect((await ask(`${manage}.xlsx`, ines)).status).toBe(200)
  })
})

describe('when something changes', () => {
  test('the one of the last version is filled in, also of what was sent before', async () => {
    const { team: _, ...plain } = form
    await publishAnother(plain)
    const number = await send(answers, { version: 2 })
    expect(await read(number)).toBeUndefined()
    await publishAnother(form, 3)
    const team = await read(number)
    expect(team.form?.team).toEqual(form.team)
    expect(await fill(number, { amount: 100 }, 0)).toBe(200)
    expect((await read(number)).answers).toEqual({ amount: 100, rest: 200 })
  })

  test('what is no longer asked is not lost', async () => {
    const number = await send()
    await fill(number, { report: 'Bien', amount: 200, result: { option: 'part' } }, 0)
    await publishAnother(
      withQuestions((questions) => [
        { id: 'amount', type: 'text', label: 'Importe' },
        ...questions.filter(({ id }) => id === 'paid'),
      ]),
    )
    const team = await read(number)
    expect(team.answers).toEqual({})
    expect(team.others).toEqual([
      { label: secret, lines: ['Bien'] },
      { label: 'Propuesta', lines: ['Una parte'] },
      { label: 'Importe concedido', lines: ['200'] },
      { label: 'Lo que no se paga', lines: ['100'] },
    ])
    expect(await fill(number, { paid: '2027-03-15' }, 1)).toBe(200)
    const { columns, submissions } = await table()
    const cellOf = (id: string) => submissions[0]!.texts[columns.findIndex((column) => column.id === id)]
    expect([cellOf('report'), cellOf('result'), cellOf('paid')]).toEqual(['Bien', 'Una parte', '15/03/2027'])
  })

  test('what was right when it was written can stay when its limits are others', async () => {
    const number = await send()
    await fill(number, { amount: 500 }, 0)
    await publishAnother(
      withQuestions((questions) =>
        questions.map((each) => (each.id === 'amount' ? { ...each, max: 100 } : each)),
      ),
    )
    expect(await fill(number, { amount: 600 }, 1)).toBe(422)
    expect(await fill(number, { amount: 500, report: 'Bien' }, 1)).toBe(200)
    const filled = await database.query('select team_answers from submissions')
    expect(filled.rows).toMatchObject([{ team_answers: { amount: 500, report: 'Bien' } }])
  })

  test('what is calculated with what was sent is another thing when it is corrected', async () => {
    const number = await send()
    await fill(number, { amount: 200, report: 'Bien' }, 0)
    const until = dayIn('Europe/Madrid', new Date(Date.now() + 3 * 86_400_000))
    await move(number, 'received', 'correcting', { asked: { cost: 'No es eso.' }, until })
    const corrected = { version: 1, answers: { ...answers, cost: 250 } }
    expect((await ask(`/api/submissions/${number}`, lorena, 'PUT', corrected)).status).toBe(200)
    expect(await read(number)).toMatchObject({
      answers: { amount: 200, report: 'Bien', rest: 50 },
      revision: 2,
    })
  })
})

describe('what is needed for a state', () => {
  const asking = withQuestions((questions) =>
    questions.map((question) =>
      question.id === 'amount' ? { ...question, forStates: ['accepted'] } : question,
    ),
  )

  test('has to be filled in before, and is not read until then', async () => {
    const number = await send()
    await publishAnother(asking)
    const refused = await ask(`${manage}/${number}/state`, ines, 'PUT', {
      from: 'received',
      state: 'accepted',
    })
    expect(refused).toMatchObject({ status: 422, body: { error: 'missing_answers' } })
    await fill(number, { amount: 200, result: { option: 'all' } }, 0)
    expect((await own(number)).told).toEqual([{ label: 'Propuesta', lines: ['Todo'] }])
    expect(await move(number, 'received', 'accepted')).toBe(200)
    expect((await own(number)).told).toContainEqual({ label: 'Importe concedido', lines: ['200'] })
    // To review it again, it is as before.
    expect(await move(number, 'accepted', 'reviewing')).toBe(200)
    expect((await own(number)).told).toHaveLength(1)
  })

  test('the others do not need it', async () => {
    const number = await send()
    await publishAnother(asking)
    expect(await move(number, 'received', 'reviewing')).toBe(200)
    expect(await move(number, 'reviewing', 'denied', { message: 'No hay dinero.' })).toBe(200)
  })

  test('who sends it does not know what it is, nor for what', async () => {
    await publishAnother(asking)
    const { written } = await ask('/api/forms/aid', undefined)
    expect(written).not.toMatch(/forStates|Importe/)
  })
})

describe('who has sent it', () => {
  test('reads only what is for them, in the language in which it answered', async () => {
    const [inSpanish, inEnglish] = [await send(), await send(answers, { language: 'en' })]
    const filled = { report: 'Le falta el acta', amount: 1250.5, result: { option: 'part' } }
    for (const number of [inSpanish, inEnglish]) await fill(number, filled, 0)
    expect((await own(inSpanish)).told).toEqual([
      { label: 'Propuesta', lines: ['Una parte'] },
      { label: 'Importe concedido', lines: ['1250,5'] },
    ])
    expect((await own(inEnglish)).told).toEqual([
      { label: 'Propuesta', lines: ['A part of it'] },
      { label: 'What is paid', lines: ['1,250.5'] },
    ])
  })

  test('reads nothing if there is nothing for them', async () => {
    const number = await send()
    expect(await own(number)).not.toHaveProperty('told')
    await fill(number, { report: 'Le falta el acta' }, 0)
    expect(await own(number)).not.toHaveProperty('told')
  })

  test('never knows what else is filled in, nor what is asked, whatever it opens', async () => {
    await database.query('update forms set allows_changes = true, needs_account = false')
    const payload = { version: 1, key: randomUUID(), answers, isAnonymous: false }
    const sent = await ask('/api/forms/aid/submissions', undefined, 'POST', payload)
    const { number, code } = sent.body as Receipt
    await database.query('update forms set needs_account = true')
    const named = await send()
    for (const each of [number, named])
      expect(await fill(each, { report: 'Le falta el acta', rest: 1 }, 0)).toBe(200)
    await publishAnother({ ...form, title: 'Ayuda' })
    const seen = [
      sent,
      await ask('/api/forms', undefined),
      await ask('/api/forms/aid', undefined),
      await ask('/api/forms/aid?language=en', undefined),
      await ask('/api/submissions', lorena),
      await ask(`/api/submissions/${named}`, lorena),
      await ask(`/api/submissions/${named}/change`, lorena),
      await ask(`/api/replies/${code}`, undefined),
    ]
    const until = dayIn('Europe/Madrid', new Date(Date.now() + 3 * 86_400_000))
    for (const each of [number, named])
      expect(await move(each, 'received', 'correcting', { asked: { cost: 'No es eso.' }, until })).toBe(200)
    const toCorrect = await ask(`/api/replies/${code}/change`, undefined)
    expect((toCorrect.body as ChangeableForm).form.title).toBe('Ayuda para un viaje')
    seen.push(toCorrect, await ask(`/api/submissions/${named}/change`, lorena))
    expect(seen.map(({ status }) => status)).toEqual([201, 200, 200, 200, 200, 200, 200, 200, 200, 200])
    for (const { written } of seen)
      expect(written).not.toMatch(/comisi|committee|Le falta|"team"|Propuesta|"report/)
  })
})
