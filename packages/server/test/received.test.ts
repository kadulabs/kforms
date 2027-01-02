import type { Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { strFromU8, unzipSync } from 'fflate'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { publishForm } from '../src/publishing.ts'
import { keepPerson } from '../src/people.ts'
import { submit } from '../src/submissions.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const formWith = (questions: object[]): Form =>
  ({
    schemaVersion: 1,
    language: 'es',
    title: 'Salida al jardín botánico',
    pages: [{ id: 'page', title: '', blocks: [{ id: 'block', questions }] }],
  }) as unknown as Form

const name = { id: 'name', type: 'text', label: 'Nombre', multiline: true }
const people = { id: 'people', type: 'number', label: '¿Cuántas personas?', decimals: 1 }
const day = { id: 'day', type: 'date', label: 'Día' }
const place = {
  id: 'place',
  type: 'choice',
  label: 'Campus',
  options: [
    { id: 'north', label: 'Campus norte' },
    { id: 'south', label: 'Campus sur' },
  ],
}
const trip = formWith([name, people, day, place])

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
  await database.query('truncate users, forms, form_versions, submissions cascade')
  await publishForm(database, 'trip', trip, await keepPerson(database, ines))
  log = ''
})

let minute = 0
/** One after another, and a minute later than the previous one. It returns its number. */
async function answer(answers: Record<string, unknown>, version = 1): Promise<string> {
  const result = await submit(database, 'trip', { version, key: randomUUID(), answers })
  if ('refused' in result) throw new Error(result.refused)
  const { number } = result.receipt
  minute += 1
  await database.query(
    `update submissions set submitted_at = '2026-12-31T09:00:00Z'::timestamptz + make_interval(mins => $2)
    where number = $1`,
    [number, minute],
  )
  return number
}
const get = async (path: string, account = ines) =>
  app.inject({ url: `/api/manage/forms/trip${path}`, headers: await headersOf(database, account) })
const table = async (query = '') => (await get(`/submissions${query}`)).json()
const names = async (query: string) =>
  (await table(query)).submissions.map(({ texts }: { texts: string[] }) => texts[0])

/** Send one, that was begun some seconds ago. */
function sendAfter(seconds?: number) {
  const payload = { version: 1, key: randomUUID(), answers: { name: 'Ana' }, seconds }
  return app.inject({ method: 'POST', url: '/api/forms/trip/submissions', payload })
}

describe('the table', () => {
  test('a column for each question, and the last ones first', async () => {
    await answer({ name: 'Ana', people: 1200.5, day: '2027-03-15', place: { option: 'south' } })
    const number = await answer({ name: 'Bea' })
    const { columns, submissions, ...rest } = await table()
    expect(columns).toEqual([
      { id: 'name', label: 'Nombre', kind: 'text' },
      { id: 'people', label: '¿Cuántas personas?', kind: 'number' },
      { id: 'day', label: 'Día', kind: 'day' },
      { id: 'place', label: 'Campus', kind: 'text' },
    ])
    expect(submissions).toMatchObject([
      { number, texts: ['Bea', '', '', ''] },
      { texts: ['Ana', '1200,5', '15/03/2027', 'Campus sur'] },
    ])
    expect(rest).toEqual({
      hidden: [],
      hasChanges: false,
      hasPeople: false,
      hasLanguages: false,
      hasScores: false,
      total: 2,
      found: 2,
      page: 1,
      pageSize: 50,
    })
  })

  test('fifty in each page, and after the last one, the last one', async () => {
    for (let count = 1; count <= 51; count += 1) await answer({ name: `${count}` })
    expect(await names('')).toHaveLength(50)
    expect(await names('?page=2')).toEqual(['1'])
    expect(await table('?page=9')).toMatchObject({ page: 2, total: 51 })
    expect((await get('/submissions?page=0')).statusCode).toBe(400)
  })

  test('each submission is read with its version, and no question disappears', async () => {
    await answer({ name: 'Ana', day: '2027-03-15', place: { option: 'north' } })
    const renamed = { ...place, options: [{ id: 'north', label: 'Edificio norte' }] }
    const text = { ...day, type: 'text' }
    await publishForm(
      database,
      'trip',
      formWith([
        { id: 'phone', type: 'text', label: 'Teléfono' },
        { ...name, label: 'Quién' },
        renamed,
        text,
      ]),
    )
    await answer({ phone: '600', name: 'Bea', place: { option: 'north' }, day: 'mañana' }, 2)
    const { columns, submissions } = await table()
    expect(columns.map(({ label, kind }: Record<string, string>) => [label, kind])).toEqual([
      ['Teléfono', 'text'],
      ['Quién', 'text'],
      ['Campus', 'text'],
      // It was a day, and now it is a text.
      ['Día', 'text'],
      ['¿Cuántas personas?', 'number'],
    ])
    expect(submissions.map(({ texts }: { texts: string[] }) => texts)).toEqual([
      ['600', 'Bea', 'Edificio norte', 'mañana', ''],
      ['', 'Ana', 'Campus norte', '15/03/2027', ''],
    ])
  })
})

describe('a scale', () => {
  const options = [
    { id: 'no', label: 'En desacuerdo' },
    { id: 'yes', label: 'De acuerdo' },
  ]
  const scale = { id: 'talk', type: 'matrix', label: 'La charla', options }
  const [clear, long] = [
    { id: 'clear', label: 'Se entendió' },
    { id: 'long', label: '=Fue larga' },
  ]

  test('each row is a column, also the one that is no longer there', async () => {
    await publishForm(database, 'trip', formWith([{ ...scale, rows: [clear, long] }, name]))
    await answer({ talk: { clear: 'yes', long: 'no' }, name: 'Ana' }, 2)
    await publishForm(
      database,
      'trip',
      formWith([{ ...scale, rows: [{ id: 'short', label: 'Fue corta' }, clear] }, name]),
    )
    await answer({ talk: { clear: 'no' }, name: 'Bea' }, 3)
    const { columns, submissions } = await table('?sort=talk.clear&order=asc')
    expect(columns.slice(0, 4).map(({ id, label }: Record<string, string>) => [id, label])).toEqual([
      ['talk.short', 'Fue corta · La charla'],
      ['talk.clear', 'Se entendió · La charla'],
      ['name', 'Nombre'],
      ['talk.long', '=Fue larga · La charla'],
    ])
    expect(submissions.map(({ texts }: { texts: string[] }) => texts.slice(0, 4))).toEqual([
      ['', 'De acuerdo', 'Ana', 'En desacuerdo'],
      ['', 'En desacuerdo', 'Bea', ''],
    ])
  })

  test('it is downloaded in the same way', async () => {
    minute = 0
    await publishForm(database, 'trip', formWith([{ ...scale, rows: [clear, long] }]))
    const number = await answer({ talk: { clear: 'yes' } }, 2)
    const [titles, row] = (await get('/submissions.csv?timeZone=UTC')).body.split('\r\n')
    expect(titles).toContain("Fecha,Se entendió · La charla,'=Fue larga · La charla,Nombre")
    expect(row).toBe(`${number},2026-12-31 09:01:00,De acuerdo,,,,,`)
    const files = unzipSync((await get('/submissions.xlsx?timeZone=UTC')).rawPayload)
    const sheet = strFromU8(files['xl/worksheets/sheet1.xml']!)
    expect(sheet).toMatch(/<c r="C2"[^>]*>.*De acuerdo/)
    expect(sheet).not.toContain('<c r="D2"')
  })
})

describe('to search and to order', () => {
  test('all the words, in any question, without accents nor capital letters', async () => {
    await answer({ name: 'Óscar García', place: { option: 'north' } })
    await answer({ name: 'Lucía García', place: { option: 'south' } })
    const number = await answer({ name: 'Bea' })
    expect(await names('?search=garcia%20NORTE')).toEqual(['Óscar García'])
    expect(await table('?search=GARC%C3%8DA')).toMatchObject({ found: 2, total: 3 })
    expect(await names(`?search=${number.replace('-', '').toLowerCase()}`)).toEqual(['Bea'])
    expect(await names('?search=nobody')).toEqual([])
  })

  test('what is searched is never in the log', async () => {
    await get('/submissions?search=the-secret')
    expect(log).toContain('/api/manage/forms/trip/submissions')
    expect(log).not.toContain('the-secret')
  })

  test('by any column in both directions, and what has no answer at the end', async () => {
    await answer({ name: 'b', people: 100, day: '2027-01-02', place: { option: 'south' } })
    await answer({ name: 'Á', people: 9, day: '2026-12-31', place: { option: 'north' } })
    await answer({ name: 'c' })
    await answer({ name: 'a2', people: 9.5, day: '2027-01-01' })
    expect(await names('')).toEqual(['a2', 'c', 'Á', 'b'])
    expect(await names('?order=asc')).toEqual(['b', 'Á', 'c', 'a2'])
    expect(await names('?sort=name')).toEqual(['Á', 'a2', 'b', 'c'])
    expect(await names('?sort=people')).toEqual(['Á', 'a2', 'b', 'c'])
    expect(await names('?sort=people&order=desc')).toEqual(['b', 'a2', 'Á', 'c'])
    expect(await names('?sort=day')).toEqual(['Á', 'a2', 'b', 'c'])
    expect(await names('?sort=place')).toEqual(['Á', 'b', 'a2', 'c'])
    await database.query(`update submissions set number = '2678-3N8Q' where answers ->> 'name' = 'c'`)
    await database.query(`update submissions set number = '5J8R-GK3R' where answers ->> 'name' = 'b'`)
    const { submissions } = await table('?sort=submissionNumber')
    const numbers = submissions.map(({ number }: { number: string }) => number)
    expect(numbers).toEqual(numbers.toSorted())
    // An address of another day.
    expect(await names('?sort=was-removed')).toEqual(['a2', 'c', 'Á', 'b'])
  })
})

describe('one submission', () => {
  test('with its version, and what goes before and after among the ones that were found', async () => {
    const first = await answer({ name: 'Ana 1' })
    const second = await answer({ name: 'Bea' })
    const third = await answer({ name: 'Ana 2' })
    await publishForm(database, 'trip', formWith([name]))
    expect((await get(`/submissions/${first}?search=ana`)).json()).toMatchObject({
      number: first,
      form: trip,
      answers: { name: 'Ana 1' },
      place: { position: 2, found: 2, page: 1, previous: third },
    })
    expect((await get(`/submissions/${third}`)).json().place).toEqual({
      position: 1,
      found: 3,
      page: 1,
      next: second,
    })
    expect((await get(`/submissions/${second}?search=ana`)).json()).not.toHaveProperty('place')
    expect((await get('/submissions/2222-2222')).statusCode).toBe(404)
  })
})

describe('who can see them', () => {
  const paths = ['', '/submissions', '/submissions/2222-2222', '/submissions.xlsx', '/submissions.json']

  test.each(paths)('%s is only for who has created it and who it is shared with', async (path) => {
    const url = `/api/manage/forms/trip${path}`
    expect((await app.inject(url)).statusCode).toBe(401)
    expect((await get(path, marcos)).json()).toEqual({ error: 'not_shared' })
    const headers = await headersOf(database, ines)
    const other = await app.inject({ url: url.replace('trip', 'other'), headers })
    expect([other.statusCode, other.json()]).toEqual([403, { error: 'not_shared' }])

    await database.query(
      `insert into form_members select forms.id, users.id, 'viewer' from forms, users where subject = 'marcos'`,
    )
    expect((await get(path, marcos)).statusCode).toBe(path.includes('2222') ? 404 : 200)
  })

  test('the form says whose it is', async () => {
    expect((await get('')).json()).toEqual({
      slug: 'trip',
      title: trip.title,
      state: 'open',
      isListed: true,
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
    })
  })
})

describe('to download them', () => {
  const nasty = '=1+1 & <b>"hola", _x0041_\ny adiós'

  test('CSV: with commas, without formulas, and in the time of who asks', async () => {
    minute = 0
    const number = await answer({
      name: nasty,
      people: 1200.5,
      day: '2027-03-15',
      place: { option: 'south' },
    })
    const other = await answer({ name: '+34 600' })
    // With the semicolons of a spreadsheet that has the decimals with a comma.
    const last = await answer({ name: 'Ana; =1+1;@a;- b\n-1+1\n- c' })
    const response = await get('/submissions.csv?timeZone=Europe/Madrid&order=asc')
    expect(response.headers).toMatchObject({
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="trip.csv"',
      'cache-control': 'no-store',
    })
    expect(response.body).toBe(
      '\uFEFFNúmero,Fecha,Nombre,¿Cuántas personas?,Día,Campus\r\n' +
        `${number},2026-12-31 10:01:00,"'=1+1 & <b>""hola"", _x0041_\ny adiós",1200.5,2027-03-15,Campus sur\r\n` +
        `${other},2026-12-31 10:02:00,'+34 600,,,\r\n` +
        `${last},2026-12-31 10:03:00,"Ana; '=1+1;'@a;- b\n'-1+1\n- c",,,\r\n`,
    )
    expect((await get('/submissions.csv?timeZone=Nowhere/City')).statusCode).toBe(400)
  })

  test('only what is searched', async () => {
    await answer({ name: 'Ana' })
    await answer({ name: 'Bea' })
    const { submissions } = (await get('/submissions.json?search=ana')).json()
    expect(submissions).toMatchObject([{ version: 1, answers: { name: 'Ana' } }])
  })

  test('JSON: as it is kept, with the definition of each version', async () => {
    await answer({ name: 'Ana', place: { option: 'south' } })
    await publishForm(database, 'trip', formWith([name]))
    expect((await get('/submissions.json')).json()).toMatchObject({
      slug: 'trip',
      versions: [{ version: 2 }, { version: 1, form: trip }],
      submissions: [{ version: 1, answers: { name: 'Ana', place: { option: 'south' } } }],
    })
  })

  test('when each one was begun, if it is known of some of them', async () => {
    const responses = [await sendAfter(90), await sendAfter(), await sendAfter(-1)]
    expect(responses.map(({ statusCode }) => statusCode)).toEqual([201, 201, 400])
    await database.query(
      `update submissions set started_at = started_at - submitted_at + '2026-12-31T09:01:30Z'::timestamptz,
        submitted_at = '2026-12-31T09:01:30Z'`,
    )
    const [first, second] = (await get('/submissions.json?order=asc')).json().submissions
    expect(first).toMatchObject({
      submittedAt: '2026-12-31T09:01:30.000Z',
      startedAt: '2026-12-31T09:00:00.000Z',
    })
    expect(second).not.toHaveProperty('startedAt')
    expect((await get(`/submissions/${first.number}`)).json().startedAt).toBe(first.startedAt)
    const { body } = await get('/submissions.csv?timeZone=Europe/Madrid&order=asc')
    expect(body).toContain('Número,Fecha,Empezada,Nombre')
    expect(body).toContain(`${first.number},2026-12-31 10:01:30,2026-12-31 10:00:00,Ana`)
    expect(body).toContain(`${second.number},2026-12-31 10:01:30,,Ana`)
    const sheet = strFromU8(
      unzipSync((await get('/submissions.xlsx')).rawPayload)['xl/worksheets/sheet1.xml']!,
    )
    expect(sheet).toMatch(/<c r="C3" s="3"><v>46387\.375/)
  })

  test('an amount says its unit in the heading, and a time is a time', async () => {
    const cost = { id: 'cost', type: 'number', label: 'El viaje', decimals: 2, unit: '€' }
    const hour = { id: 'hour', type: 'time', label: 'La hora' }
    await publishForm(database, 'trip', formWith([name, cost, hour]))
    minute = 0
    await answer({ name: 'Ana', cost: 1200.5, hour: '18:00' }, 2)
    expect((await table()).submissions[0].texts.slice(0, 3)).toEqual(['Ana', '1200,50\u00a0€', '18:00'])
    const { body } = await get('/submissions.csv?timeZone=UTC')
    expect(body).toContain('Nombre,El viaje (€),La hora')
    expect(body).toContain('Ana,1200.5,18:00')
    const { rawPayload } = await get('/submissions.xlsx')
    const sheet = strFromU8(unzipSync(rawPayload)['xl/worksheets/sheet1.xml']!)
    expect(sheet).toContain('<c r="D2" s="0"><v>1200.5</v></c><c r="E2" s="4"><v>0.75</v></c>')
  })

  test('spreadsheet: the numbers are numbers, the dates are dates, and a formula is a text', async () => {
    minute = 0
    await answer({ name: nasty, people: 1200.5, day: '2027-03-15', place: { option: 'south' } })
    await answer({ name: 'Bea' })
    const response = await get('/submissions.xlsx?timeZone=Europe/Madrid')
    const files = unzipSync(response.rawPayload)
    const sheet = strFromU8(files['xl/worksheets/sheet1.xml']!)
    expect(sheet).toContain('=1+1 &amp; &lt;b&gt;"hola", _x005F_x0041_\ny adiós</t>')
    expect(sheet).not.toContain('<f>')
    expect(sheet).toContain('<c r="D3" s="0"><v>1200.5</v></c>')
    // The days since 1899: https://support.microsoft.com/office/datevalue-function-df8b07d4-7761-4a93-bc33-b7471bbff252
    expect(sheet).toContain('<c r="E3" s="2"><v>46461</v></c>')
    expect(sheet).toMatch(/<c r="B3" s="3"><v>46387\.417/)
  })
})
