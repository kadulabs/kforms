import type {
  AnsweredForm,
  ManagedSubmission,
  OwnSubmissionList,
  Receipt,
  Reply,
  StateMove,
  SubmissionTable,
} from '@kaduforms/api'
import { dayIn, type Form } from '@kaduforms/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import type { Message } from '../src/email.ts'
import { sendNotices } from '../src/notices.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, pretendEmail, publicUrl, startApp } from './start-app.ts'

// Who has sent a request no longer wants it. It sends it Marcos, and Inés reviews it.

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Reserva de una sala',
  request: true,
  pages: [
    {
      id: 'room',
      title: '',
      blocks: [{ id: 'what', questions: [{ id: 'why', type: 'text', label: 'Para qué' }] }],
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
  app = startApp(database, { email: pretendEmail })
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions cascade')
  await publishForm(database, 'room', form, await keepPerson(database, ines))
  await database.query('update forms set needs_account = true')
})

type Method = 'GET' | 'PUT' | 'POST' | 'PATCH' | 'DELETE'
const ask = async (
  url: string,
  { account, method = 'GET', payload }: { account?: typeof marcos; method?: Method; payload?: object } = {},
) => {
  const headers = account && (await headersOf(database, account))
  const response = await app.inject({
    url,
    method,
    ...(headers && { headers }),
    ...(payload && { payload }),
  })
  return { status: response.statusCode, body: response.json() as unknown }
}
const manage = '/api/manage/forms/room'
const trySending = (account: typeof marcos | undefined = marcos, isAnonymous = false) =>
  ask('/api/forms/room/submissions', {
    ...(account && { account }),
    method: 'POST',
    payload: { version: 1, key: randomUUID(), answers: { why: 'Una reunión' }, isAnonymous },
  })
const send = async (...as: Parameters<typeof trySending>) => {
  const { status, body } = await trySending(...as)
  expect(status).toBe(201)
  return body as Receipt
}
const set = async (payload: object) =>
  expect((await ask(manage, { account: ines, method: 'PATCH', payload })).status).toBe(200)
const move = async (number: string, moved: Partial<StateMove>) => {
  const payload = { from: 'received', ...moved }
  const path = `${manage}/submissions/${number}/state`
  return (await ask(path, { account: ines, method: 'PUT', payload })).status
}
const withdraw = (number: string, message?: string, account = marcos) =>
  ask(`/api/submissions/${number}/withdrawal`, { account, method: 'PUT', payload: { message } })
const read = async (number: string) =>
  (await ask(`${manage}/submissions/${number}`, { account: ines })).body as ManagedSubmission
const table = async () => (await ask(`${manage}/submissions`, { account: ines })).body as SubmissionTable
const own = async (number: string) =>
  (await ask(`/api/submissions/${number}`, { account: marcos })).body as AnsweredForm
const correcting = {
  state: 'correcting',
  asked: { why: '¿Cuál?' },
  until: dayIn('Europe/Madrid', new Date(Date.now() + 86_400_000)),
} as const

const withdrawn = { id: 'withdrawn', kind: 'withdrawn', phase: 'withdrawn' }

describe('to withdraw it', () => {
  test('is told to who reviews it, with what its person says', async () => {
    const { number } = await send()
    expect((await own(number)).canWithdraw).toBe(true)
    expect(await withdraw(number, ' Ya no hace falta. ')).toEqual({ status: 200, body: {} })
    const { request, answers } = await read(number)
    expect(request).toMatchObject({ state: { id: 'withdrawn', phase: 'withdrawn' } })
    expect(request!.next.map(({ id }) => id)).toEqual(['reviewing'])
    expect(request!.changes).toEqual([
      {
        state: withdrawn,
        at: expect.any(String),
        message: 'Ya no hace falta.',
        isTold: true,
        isEmailed: false,
      },
    ])
    expect(answers).toEqual({ why: 'Una reunión' })
    expect((await table()).states).toContainEqual({ ...withdrawn, total: 1 })
  })

  test('is seen by who has done it, and it cannot be done again', async () => {
    const { number } = await send()
    await withdraw(number)
    const found = await own(number)
    expect(found).toMatchObject({ state: { id: 'withdrawn' }, changes: 'never' })
    expect(found).not.toHaveProperty('canWithdraw')
    expect(found.stateChanges).toEqual([
      { ...withdrawn, at: expect.any(String), isYours: true },
      { id: 'received', kind: 'received', phase: 'open', at: expect.any(String) },
    ])
    const { submissions } = (await ask('/api/submissions', { account: marcos })).body as OwnSubmissionList
    expect(submissions).toMatchObject([{ state: { id: 'withdrawn' } }])
    expect(await withdraw(number)).toEqual({ status: 410, body: { error: 'closed' } })
    expect((await read(number)).request!.changes).toHaveLength(1)
  })

  test('can be while it is reviewed, or while it has to be corrected', async () => {
    const [reviewed, toCorrect] = [(await send()).number, (await send()).number]
    await move(reviewed, { state: 'reviewing' })
    await move(toCorrect, { ...correcting, isEmailed: true })
    await withdraw(reviewed)
    await withdraw(toCorrect)
    expect((await read(reviewed)).request).toMatchObject({ state: { id: 'withdrawn' } })
    expect((await read(toCorrect)).request).toMatchObject({ state: { id: 'withdrawn' } })
    const { rows } = await database.query(
      'select correct_until from submissions where correct_until is not null',
    )
    expect(rows).toEqual([])
    // The email that asked for it had not been sent.
    expect((await database.query('select from reply_emails')).rowCount).toBe(0)
    const change = await ask(`/api/submissions/${toCorrect}/change`, { account: marcos })
    expect(change.status).toBe(409)
  })

  test.each(['accepted', 'denied'] as const)('cannot be when it is %s', async (state) => {
    const { number } = await send()
    await move(number, { state, message: 'Está libre.' })
    expect(await own(number)).not.toHaveProperty('canWithdraw')
    expect((await withdraw(number)).status).toBe(410)
    expect((await read(number)).request).toMatchObject({ state: { id: state } })
  })

  test('cannot be if its form does not let it, or if it is not a request', async () => {
    const { number } = await send()
    await set({ allowsWithdrawal: false })
    expect(await own(number)).not.toHaveProperty('canWithdraw')
    expect((await withdraw(number)).status).toBe(410)
    await set({ allowsWithdrawal: true })
    await database.query(`update form_versions set definition = definition - 'request'`)
    expect(await own(number)).not.toHaveProperty('canWithdraw')
    expect((await withdraw(number)).status).toBe(410)
  })

  test('can be when the form is closed, and not when it has been suspended or removed', async () => {
    const { number } = await send()
    await database.query('update forms set trashed_at = now()')
    expect((await withdraw(number)).status).toBe(410)
    await database.query('update forms set trashed_at = null, stopped_at = now()')
    expect((await withdraw(number)).status).toBe(410)
    await database.query('update forms set stopped_at = null')
    await set({ state: 'closed' })
    expect((await withdraw(number)).status).toBe(200)
  })

  test('is only of who has sent it', async () => {
    const { number } = await send()
    expect(await withdraw(number, '', ines)).toEqual({ status: 404, body: { error: 'not_found' } })
    expect((await read(number)).request).toMatchObject({ state: { id: 'received' } })
  })

  test('can be with the link of who sent it without its account', async () => {
    await database.query('update forms set needs_account = false')
    const { code } = await send(undefined)
    expect((await ask(`/api/replies/${code}`)).body as Reply).toMatchObject({ canWithdraw: true })
    const payload = { message: 'Me he equivocado de día.' }
    const path = `/api/replies/${code}/withdrawal`
    expect((await ask(path, { method: 'PUT', payload })).status).toBe(200)
    const reply = (await ask(`/api/replies/${code}`)).body as Reply
    expect(reply).not.toHaveProperty('canWithdraw')
    expect(reply.stateChanges![0]).toMatchObject({ id: 'withdrawn', message: 'Me he equivocado de día.' })
    expect((await ask('/api/replies/8KQ4-TM2P-XW3D/withdrawal', { method: 'PUT', payload })).status).toBe(404)
  })
})

describe('when it has been withdrawn', () => {
  test('nobody has to review it, but it can be reviewed again', async () => {
    const [gone, other] = [(await send()).number, (await send()).number]
    await withdraw(gone)
    expect(await read(other)).not.toHaveProperty('nextPending')
    expect(await move(gone, { from: 'withdrawn', state: 'accepted' })).toBe(422)
    expect(await move(gone, { from: 'withdrawn', state: 'reviewing' })).toBe(200)
    expect((await read(other)).nextPending).toBe(gone)
    expect((await own(gone)).canWithdraw).toBe(true)
  })

  test('who was going to decide it finds out', async () => {
    const { number } = await send()
    await withdraw(number)
    expect(await move(number, { state: 'accepted' })).toBe(409)
    expect(await move(number, { from: 'reviewing', state: 'withdrawn' })).toBe(422)
    expect((await read(number)).request).toMatchObject({ state: { id: 'withdrawn' } })
  })

  test('its person can send another one, if it only could send one', async () => {
    await set({ isOnce: true })
    const { number } = await send()
    expect((await trySending()).status).toBe(409)
    await withdraw(number)
    const again = await send()
    expect((await trySending()).status).toBe(409)
    // Also if only the one that it withdrew is left.
    await ask(`${manage}/submissions/${again.number}`, { account: ines, method: 'DELETE' })
    await set({ isOnce: false })
    await set({ isOnce: true })
    await send()
  })

  test('if it was anonymous it cannot, because nobody knows who it was', async () => {
    await set({ isOnce: true, isAnonymous: true })
    const { code } = await send(marcos, true)
    const path = `/api/replies/${code}/withdrawal`
    expect((await ask(path, { method: 'PUT', payload: {} })).status).toBe(200)
    expect((await trySending(marcos, true)).status).toBe(409)
  })

  test('who receives an email with each submission is told', async () => {
    const [first, second] = [(await send()).number, (await send()).number]
    await database.query(
      `insert into notices (form_id, user_id) select forms.id, users.id from forms, users where users.email = $1`,
      [ines.email],
    )
    const sent: Message[] = []
    const sender = {
      database,
      publicUrl,
      institution: 'Universidad de Ejemplo',
      email: { ...pretendEmail, send: async (message: Message) => void sent.push(message) },
    }
    const sendThem = async () => {
      await database.query('update notices set send_at = now()')
      await sendNotices(sender as unknown as Parameters<typeof sendNotices>[0])
    }
    await withdraw(first, 'Es un secreto.')
    await sendThem()
    await sendThem()
    await withdraw(second)
    await send()
    await sendThem()
    expect(sent.map(({ subject }) => subject)).toEqual([
      'Solicitud retirada en «Reserva de una sala»',
      'Respuesta nueva en «Reserva de una sala»',
    ])
    expect(sent[0]!.text).toContain(
      `Alguien ha retirado su solicitud de «Reserva de una sala».\n\nPara verla, entra en:\n${publicUrl}/manage/room?state=withdrawn`,
    )
    expect(sent[0]!.text).not.toContain('secreto')
    expect(sent[1]!.text).toContain('Además, alguien ha retirado su solicitud')
  })
})
