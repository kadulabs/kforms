import type { AnsweredForm, ManagedSubmission, Receipt, Reply, WrittenLetter } from '@kaduforms/api'
import type { Answers, Form, Letter, Question } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, lorena, marcos, startApp } from './start-app.ts'

// What a form writes with what each submission says. Inés and Marcos see what arrives, and Lorena has sent it.

const permit: Letter = {
  id: 'permit',
  title: 'Autorización',
  text: 'Se autoriza a {$person} ({$email}) a ir a {city} el {day}.\nImporte: {amount}\nReferencia {$number}, {$state}',
}
const internal: Letter = { id: 'note', title: 'Para la intervención', text: 'Pagar {amount}', onlyTeam: true }
const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Viajes',
  pages: [
    {
      id: 'trip',
      title: '',
      blocks: [
        {
          id: 'where',
          questions: [
            { id: 'city', type: 'text', label: 'Ciudad' },
            { id: 'day', type: 'date', label: 'Cuándo' },
            { id: 'mail', type: 'email', label: 'Correo' },
          ],
        },
      ],
    },
  ],
  team: {
    id: 'team',
    title: '',
    blocks: [{ id: 'inside', questions: [{ id: 'amount', type: 'number', label: 'Importe', unit: '€' }] }],
  },
  letters: [permit, internal],
  translations: {
    en: {
      offered: true,
      texts: {
        title: { text: 'Trips' },
        'letters.permit.title': { text: 'Permit' },
        'letters.permit.text': { text: 'To {city} on {day}' },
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
  await publishForm(database, 'trips', form, await keepPerson(database, ines))
  await database.query('update forms set needs_account = true')
  await database.query(
    `insert into form_members (form_id, user_id, role) select id, $1, 'viewer' from forms`,
    [await keepPerson(database, marcos)],
  )
})

const ask = async <Body>(
  url: string,
  account?: typeof ines,
  method: 'GET' | 'PUT' | 'POST' = 'GET',
  payload?: object,
) => {
  const headers = account && (await headersOf(database, account))
  const response = await app.inject({
    url,
    method,
    ...(headers && { headers }),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.json<Body>() }
}
const statusOf = async (url: string, account?: typeof ines) => (await ask(url, account)).status
const publish = async (next: Form) => publishForm(database, 'trips', next, await keepPerson(database, ines))
const answers: Answers = { city: 'Lisboa', day: '2027-03-15' }
const send = async (account: typeof ines | undefined = lorena, others: object = {}, version = 1) => {
  const payload = { version, key: randomUUID(), answers, ...(account && { isAnonymous: false }), ...others }
  const { body, status } = await ask<Receipt>('/api/forms/trips/submissions', account, 'POST', payload)
  expect(status).toBe(201)
  return body
}
const manage = '/api/manage/forms/trips/submissions'
const linesOf = ({ parts }: WrittenLetter) =>
  parts.flatMap((part) =>
    'lines' in part ? part.lines.map((runs) => runs.map(({ text }) => text).join('')) : [],
  )
const read = async (number: string, id = 'permit') =>
  (await ask<WrittenLetter>(`/api/submissions/${number}/letters/${id}`, lorena)).body
const fill = (number: string, amount: number, revision = 0) =>
  ask(`${manage}/${number}/team`, marcos, 'PUT', { answers: { amount }, revision })

describe('who has sent it', () => {
  test('reads it with its data, as soon as it is sent', async () => {
    const { number, letters } = await send()
    expect(letters).toEqual([{ id: 'permit', title: 'Autorización' }])
    const { body } = await ask<AnsweredForm>(`/api/submissions/${number}`, lorena)
    expect(body.letters).toEqual([{ id: 'permit', title: 'Autorización' }])
    expect(JSON.stringify(body)).not.toContain('intervención')
    const letter = await read(number)
    expect(letter).toMatchObject({ title: 'Autorización', formTitle: 'Viajes', number, language: 'es' })
    expect(linesOf(letter)).toEqual([
      `Se autoriza a Lorena Pastor (${lorena.email}) a ir a Lisboa el 15 de marzo de 2027.`,
      `Referencia ${number}, `,
    ])
  })

  test('reads what the unit has written in it, whenever it does', async () => {
    const { number } = await send()
    await fill(number, 300)
    expect(linesOf(await read(number))).toContain('Importe: 300\u00a0€')
    await fill(number, 400, 1)
    expect(linesOf(await read(number))).toContain('Importe: 400\u00a0€')
  })

  test('reads it in the language in which it answered', async () => {
    const { number, letters } = await send(lorena, { language: 'en' })
    expect(letters).toEqual([{ id: 'permit', title: 'Permit' }])
    const letter = await read(number)
    expect(letter).toMatchObject({ title: 'Permit', formTitle: 'Trips', language: 'en' })
    expect(linesOf(letter)).toEqual(['To Lisboa on 15 March 2027'])
  })

  test('does not read the one of the unit, nor does anybody else read the other', async () => {
    const { number } = await send()
    expect(await statusOf(`/api/submissions/${number}/letters/note`, lorena)).toBe(404)
    expect(await statusOf(`/api/submissions/${number}/letters/none`, lorena)).toBe(404)
    expect(await statusOf(`/api/submissions/${number}/letters/permit`, marcos)).toBe(404)
    expect(await statusOf(`/api/submissions/${number}/letters/permit`)).toBe(401)
    expect(await statusOf(`${manage}/${number}/letters/permit`, lorena)).toBe(403)
  })

  test('without its account, reads it with its link', async () => {
    await database.query('update forms set needs_account = false')
    const { code, number, letters, isRequest } = await send(undefined, {
      answers: { ...answers, mail: 'alguien@example.org' },
    })
    expect(isRequest).toBeUndefined()
    expect(letters).toHaveLength(1)
    expect((await ask<Reply>(`/api/replies/${code}`)).body).toMatchObject({ number, letters })
    const { body } = await ask<WrittenLetter>(`/api/replies/${code}/letters/permit`)
    expect(linesOf(body)[0]).toBe(
      'Se autoriza a  (alguien@example.org) a ir a Lisboa el 15 de marzo de 2027.',
    )
    await database.query('update forms set trashed_at = now()')
    expect((await ask(`/api/replies/${code}/letters/permit`)).status).toBe(404)
  })

  test('has no link if there is nothing to read', async () => {
    await publish({ ...form, letters: [internal] })
    await database.query('update forms set needs_account = false')
    const receipt = await send(undefined, {}, 2)
    expect(receipt).not.toHaveProperty('code')
    expect(receipt).not.toHaveProperty('letters')
  })

  test('if its name is not kept, it has the link and nothing else says who it is', async () => {
    await database.query('update forms set is_anonymous = true')
    const { code } = await send(lorena, { isAnonymous: true })
    const { body } = await ask<WrittenLetter>(`/api/replies/${code}/letters/permit`)
    expect(JSON.stringify(body)).not.toContain('Lorena')
  })
})

describe('in a request', () => {
  const request: Form = {
    ...form,
    request: true,
    letters: [{ ...permit, forStates: ['accepted'] }, internal],
    team: {
      ...form.team!,
      blocks: [
        {
          id: 'inside',
          questions: [{ id: 'amount', type: 'number', label: 'Importe', unit: '€', forStates: ['accepted'] }],
        },
      ],
    },
  }
  beforeEach(() => publish(request))

  test('it can be read when it is in its state, and not before', async () => {
    const receipt = await send(lorena, {}, 2)
    const { number } = receipt
    expect(receipt).not.toHaveProperty('letters')
    const own = `/api/submissions/${number}`
    expect((await ask(own, lorena)).body).not.toHaveProperty('letters')
    expect((await ask(`${own}/letters/permit`, lorena)).status).toBe(404)
    await fill(number, 300)
    const draft = await ask<WrittenLetter>(`${manage}/${number}/letters/permit`, marcos)
    expect(draft.body.isDraft).toBe(true)
    expect(linesOf(draft.body)).toContain('Importe: 300\u00a0€')

    const move = { state: 'accepted', from: 'received' }
    expect((await ask(`${manage}/${number}/state`, marcos, 'PUT', move)).status).toBe(200)
    expect((await ask<AnsweredForm>(own, lorena)).body.letters).toEqual([
      { id: 'permit', title: 'Autorización' },
    ])
    const letter = await read(number)
    expect(letter).not.toHaveProperty('isDraft')
    expect(linesOf(letter).slice(1)).toEqual(['Importe: 300\u00a0€', `Referencia ${number}, Aceptada`])
  })
})

describe('who sees what arrives', () => {
  test('knows which ones there are, and who reads each one', async () => {
    const { number } = await send()
    const { body } = await ask<ManagedSubmission>(`${manage}/${number}`, marcos)
    expect(body.letters).toEqual([
      { id: 'permit', title: 'Autorización' },
      { id: 'note', title: 'Para la intervención', isOnlyForTeam: true },
    ])
    await fill(number, 300)
    const { body: letter } = await ask<WrittenLetter>(`${manage}/${number}/letters/note`, marcos)
    expect(letter).toMatchObject({ isOnlyForTeam: true })
    expect(linesOf(letter)).toEqual(['Pagar 300\u00a0€'])
  })

  test('with only some of them, does not read the ones of the others', async () => {
    const choice: Question = {
      id: 'kind',
      type: 'choice',
      label: 'Tipo',
      options: [{ id: 'a', label: 'A' }],
    }
    const [page] = form.pages
    await publish({
      ...form,
      pages: [{ ...page!, blocks: [...page!.blocks, { id: 'more', questions: [choice] }] }],
    })
    await database.query(
      `update form_members set role = 'partial', part = '{"question":"kind","options":["a"]}' where role = 'viewer'`,
    )
    const other = await send(lorena, {}, 2)
    const mine = await send(lorena, { answers: { ...answers, kind: { option: 'a' } } }, 2)
    expect(await statusOf(`${manage}/${mine.number}/letters/permit`, marcos)).toBe(200)
    expect(await statusOf(`${manage}/${other.number}/letters/permit`, marcos)).toBe(404)
  })

  test('it says what the form says now, with what was answered then', async () => {
    const { number } = await send()
    await publish({ ...form, letters: [{ ...permit, text: 'Nuevo texto para {city}' }] })
    expect(linesOf(await read(number))).toEqual(['Nuevo texto para Lisboa'])
  })
})
