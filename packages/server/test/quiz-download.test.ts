import { randomUUID } from 'node:crypto'
import { strFromU8, unzipSync } from 'fflate'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { sheetOf } from '../src/downloads/sheet.ts'
import { keepPerson } from '../src/people.ts'
import { changeSettings, publishForm } from '../src/publishing.ts'
import { readTable } from '../src/received.ts'
import { createDatabase } from './database.ts'
import { answers, quiz } from './lab.ts'
import { headersOf, ines, startApp } from './start-app.ts'

// What each answer is worth, and what has been said of it, in what is downloaded.

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>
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
  await publishForm(database, 'lab', quiz, await keepPerson(database, ines))
  formId = (await database.query<{ id: string }>('select id from forms')).rows[0]!.id
})

const send = async (changes: Record<string, unknown> = {}, version = 1) => {
  const response = await app.inject({
    url: '/api/forms/lab/submissions',
    method: 'POST',
    payload: { version, key: randomUUID(), answers: { ...answers, ...changes } },
  })
  expect(response.statusCode).toBe(201)
  return response.json<{ number: string }>().number
}
const change = async (path: string, method: 'PATCH' | 'PUT', payload: object) => {
  const headers = await headersOf(database, ines)
  const response = await app.inject({ url: `/api/manage/forms/lab${path}`, method, headers, payload })
  expect(response.statusCode).toBeLessThan(300)
}
const get = async (extension: string) =>
  app.inject({
    url: `/api/manage/forms/lab/submissions.${extension}?order=asc`,
    headers: await headersOf(database, ines),
  })

/** Each submission by the names of the columns, the last one first. */
async function read() {
  const table = await readTable(database, formId)
  const columns = sheetOf(table, 'Europe/Madrid')
  return {
    headings: columns.map(({ heading }) => heading),
    rows: table.submissions.map((submission) =>
      Object.fromEntries(columns.map(({ heading, valueOf }) => [heading, valueOf(submission)])),
    ),
  }
}

const burn = 'Alguien se quema con un producto. Cuenta qué harías.'
const bins = '¿Dónde se tira cada cosa?'

test('the points go after each question, and the score before all of them', async () => {
  const number = await send()
  await send({ drink: false })
  await change(`/submissions/${number}/marks/burn`, 'PATCH', { points: 0.5, comment: 'Falta avisar' })
  const { headings, rows } = await read()
  expect(headings.slice(0, 6)).toEqual([
    'Número',
    'Fecha',
    'Nota',
    'Nota máxima',
    'Estado',
    '¿En qué grupo de prácticas estás?',
  ])
  expect(headings.slice(-3)).toEqual([burn, `Puntos: ${burn}`, `Comentario: ${burn}`])
  // Of a scale, only once, after all its rows. Without points, there is nothing to say.
  expect(headings.filter((heading) => heading.includes(bins)).at(-1)).toBe(`Puntos: ${bins}`)
  expect(headings.filter((heading) => heading === `Puntos: ${bins}`)).toHaveLength(1)
  expect(headings).not.toContain('Puntos: ¿En qué grupo de prácticas estás?')
  expect(rows[1]).toMatchObject({
    Nota: 2.5,
    'Nota máxima': 9,
    Estado: 'Sin publicar',
    [burn]: 'Llamar',
    [`Puntos: ${burn}`]: 0.5,
    [`Comentario: ${burn}`]: 'Falta avisar',
  })
  // Without what is still to be corrected, it would be a score that is not the one that it has.
  expect(rows[0]).toMatchObject({ Nota: undefined, 'Nota máxima': 9, Estado: 'Por corregir' })
  expect(rows[0]![`Puntos: ${burn}`]).toBeUndefined()
  expect(rows[0]!['Puntos: ¿Puedes beber agua si la mesa está limpia?']).toBe(0.5)
})

test('whether each one is published, and what has been said of all of it', async () => {
  const number = await send()
  await change(`/submissions/${number}/marks/burn`, 'PATCH', { points: 1 })
  await change(`/submissions/${number}`, 'PATCH', { comment: 'Muy bien' })
  await change('/scores', 'PUT', { isReleased: true, numbers: [number] })
  const { headings, rows } = await read()
  expect(headings.slice(2, 6)).toEqual(['Nota', 'Nota máxima', 'Estado', 'Comentario'])
  expect(rows[0]).toMatchObject({ Estado: 'Publicada', Comentario: 'Muy bien' })
  // If nobody is told its score, there is nothing to publish.
  await changeSettings(database, formId, { told: 'nothing' })
  expect((await read()).rows[0]).toMatchObject({ Estado: 'Corregida' })
})

test('a questionnaire that nobody corrects only has its points', async () => {
  const alone = structuredClone(quiz)
  for (const { questions } of alone.pages.flatMap(({ blocks }) => blocks))
    for (const question of questions)
      if (question.id === 'burn' && 'points' in question) delete question.points
  await publishForm(database, 'lab', alone)
  await send({}, 2)
  const { headings, rows } = await read()
  // The first version still has it, and nobody answered that one.
  expect(headings).toContain('Estado')
  expect(rows[0]).toMatchObject({ Nota: 2, 'Nota máxima': 8 })
  await database.query('delete from form_versions where number = 1')
  expect((await read()).headings).not.toContain('Estado')
})

test('nothing of it in a form without points', async () => {
  const { quiz: _, ...form } = quiz
  await publishForm(database, 'lab', form)
  await send({}, 2)
  expect((await read()).headings.filter((heading) => /^(Nota|Puntos|Estado)/.test(heading))).toEqual([])
  expect((await get('json')).json().submissions[0]).not.toHaveProperty('score')
})

test('in each kind of file', async () => {
  const number = await send()
  await change(`/submissions/${number}/marks/burn`, 'PATCH', { points: 0.5, comment: '=1+1' })
  await change(`/submissions/${number}`, 'PATCH', { comment: 'Bien' })
  const csv = (await get('csv')).body
  expect(csv).toContain(`,Nota,Nota máxima,Estado,Comentario,`)
  expect(csv).toContain(',2.5,9,Sin publicar,Bien,')
  // What a person says can also be a formula.
  expect(csv).toContain(",Llamar,0.5,'=1+1\r\n")
  const files = unzipSync((await get('xlsx')).rawPayload)
  expect(strFromU8(files['xl/worksheets/sheet1.xml']!)).toContain('<c r="C2" s="0"><v>2.5</v></c>')
  const [submission] = (await get('json')).json().submissions
  expect(submission).toMatchObject({
    score: { points: 2.5, of: 9 },
    comments: { burn: '=1+1' },
    comment: 'Bien',
    isReleased: false,
  })
  expect(submission.score.questions).toContainEqual({ id: 'burn', verdict: 'partly', points: 0.5, of: 1 })
  // It is not needed to know who has corrected it.
  expect(JSON.stringify(submission)).not.toContain(ines.name)
})
