import { createHash } from 'node:crypto'
import { type Form, newForm } from '@kaduforms/core'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { addExamples } from '../src/examples.ts'
import { removeUnused } from '../src/kept.ts'
import { largestImage, readImage } from '../src/images.ts'
import { createLimit } from '../src/limits.ts'
import { keepPerson } from '../src/people.ts'
import { publishForm } from '../src/publishing.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

/** All of them have 5 × 3 pixels. */
const images = {
  png: 'iVBORw0KGgoAAAANSUhEUgAAAAUAAAADCAIAAADUVFKvAAAAFElEQVR4nGM8EWDDgASYGFABOh8APmQBWvTiE2MAAAAASUVORK5CYII=',
  jpeg: '/9j/4AAQSkZJRgABAQAAAQABAAD/4QA4RXhpZgAATU0AKgAAAAgAAQEOAAIAAAAVAAAAGgAAAAB4eHh4eHh4eHh4eHh4eHh4eHh4eAAA/9sAQwCgbniMeGSgjIKMtKqgvvD///Dc3PD//////////////////////////////////////////////////////////8AACwgAAwAFAQERAP/EABQAAQAAAAAAAAAAAAAAAAAAAAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAA/AB//2Q==',
  progressive:
    '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAKBueIx4ZKCMgoy0qqC+8P//8Nzc8P//////////////////////////////////////////////////////////wgALCAADAAUBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAAf/aAAgBAQAAAAE//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oACAEBAAAAEP8A/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxB//9k=',
  'webp that loses something': 'UklGRjAAAABXRUJQVlA4ICQAAABwAQCdASoFAAMACQCsJaACdAFAAAD+lxUhwsg8jt+uiVAAAAA=',
  'webp that loses nothing': 'UklGRh4AAABXRUJQVlA4TBEAAAAvBIAAAAdQqCKXp/+BiOh/AAA=',
  'webp that lets see behind':
    'UklGRlQAAABXRUJQVlA4WAoAAAAQAAAABAAAAgAAQUxQSAoAAAABB1CtiAhERP8DVlA4ICQAAABwAQCdASoFAAMACQCsJaACdAFAAAD+lxUl0t5HdnsRxigAAAA=',
}
const contentOf = (name: keyof typeof images) => Buffer.from(images[name], 'base64')
const hashOf = (content: Buffer) => createHash('sha256').update(content).digest('hex')
const png = contentOf('png')
const size = { width: 5, height: 3 }

const formWith = (sha256: string): Form => ({
  ...newForm('El edificio nuevo'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'where', type: 'text', label: '¿Dónde?', image: { sha256, ...size, alt: 'Un plano' } },
          ],
        },
      ],
    },
  ],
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
  await database.query('truncate users, forms, form_versions, images cascade')
})

const send = async (content: Buffer, account = ines, mayCreateForms = account === ines, to = app) => {
  const response = await to.inject({
    method: 'POST',
    url: '/api/manage/images',
    headers: {
      ...(await headersOf(database, account, mayCreateForms)),
      'content-type': 'application/octet-stream',
    },
    payload: content,
  })
  return { status: response.statusCode, body: response.json() }
}
const ask = async (method: 'POST' | 'PUT', url: string, payload: object) => {
  const response = await app.inject({ method, url, headers: await headersOf(database, ines, true), payload })
  return { status: response.statusCode, body: response.json() }
}
const isHere = async (sha256: string) => (await app.inject(`/api/images/${sha256}`)).statusCode === 200
const daysLater = (days: number) =>
  database.query(`update images set used_at = used_at - $1 * interval '1 day'`, [days])

describe('what an image is', () => {
  test.each(Object.entries(images))('%s', (name, content) => {
    expect(readImage(Buffer.from(content, 'base64'))).toEqual({
      type: `image/${name === 'progressive' ? 'jpeg' : name.split(' ')[0]}`,
      ...size,
    })
  })

  test.each([
    ['nothing', Buffer.alloc(0)],
    ['a drawing, that can have programs inside', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')],
    ['the start of a photo', contentOf('jpeg').subarray(0, 40)],
    [
      'a photo that says another thing in the middle',
      Buffer.concat([contentOf('jpeg').subarray(0, 20), png]),
    ],
    ['one of WebP of a kind that does not exist', Buffer.from('RIFF\0\0\0\0WEBPABCD'.padEnd(40))],
    ['one without width', Buffer.concat([png.subarray(0, 16), Buffer.alloc(20)])],
  ])('%s is not one', (_, content) => {
    expect(readImage(content)).toBeUndefined()
  })
})

describe('to send one', () => {
  test('anybody can see it, and its address never says another thing', async () => {
    const sent = await send(png)
    expect(sent).toEqual({ status: 201, body: { sha256: hashOf(png), ...size } })
    const response = await app.inject(`/api/images/${hashOf(png)}`)
    expect(response.rawPayload).toEqual(png)
    expect(response.headers).toMatchObject({
      'content-type': 'image/png',
      'cache-control': 'public, max-age=31536000, immutable',
      'content-security-policy': "default-src 'none'; sandbox",
      'x-content-type-options': 'nosniff',
      // Also in an invitation, that is read in the page of the email of each person.
      'cross-origin-resource-policy': 'cross-origin',
    })
    expect(await isHere(hashOf(contentOf('jpeg')))).toBe(false)
  })

  test('the same one twice is only kept once', async () => {
    expect(await send(png)).toEqual(await send(png))
    expect((await database.query('select from images')).rowCount).toBe(1)
  })

  test('only who writes forms can do it', async () => {
    expect(await send(png, marcos)).toEqual({ status: 403, body: { error: 'may_not_create' } })
    // It cannot create another one, but this one is still its own.
    await publishForm(database, 'survey', formWith(hashOf(png)), await keepPerson(database, marcos))
    expect((await send(png, marcos)).status).toBe(201)
    const nobody = await app.inject({
      method: 'POST',
      url: '/api/manage/images',
      headers: { 'content-type': 'application/octet-stream' },
      payload: png,
    })
    expect(nobody.statusCode).toBe(401)
  })

  test('what is not an image, or is too big, is refused', async () => {
    expect(await send(Buffer.from('<svg/>'))).toEqual({ status: 422, body: { error: 'other_format' } })
    expect(await send(Buffer.alloc(0))).toEqual({ status: 422, body: { error: 'other_format' } })
    expect((await send(Buffer.concat([png, Buffer.alloc(largestImage)]))).status).toBe(413)
    const small = startApp(database, { limits: { files: createLimit(1, 600) } })
    expect((await send(png, ines, true, small)).status).toBe(201)
    expect(await send(png, ines, true, small)).toEqual({ status: 429, body: { error: 'too_many_requests' } })
    await small.close()
  })
})

const file = (sha256: string) => ({
  form: formWith(sha256),
  images: { [sha256]: `data:image/png;base64,${images.png}` },
  documents: {},
})

describe('the ones that a form has', () => {
  test('without them it is neither created nor saved', async () => {
    const [form, forms] = [formWith(hashOf(png)), '/api/manage/forms']
    expect(await ask('POST', forms, { form })).toEqual({ status: 422, body: { error: 'missing_image' } })
    await ask('POST', forms, { form: newForm('El edificio nuevo') })
    const save = () => ask('PUT', `${forms}/el-edificio-nuevo/draft`, { form, revision: 1 })
    expect(await save()).toEqual({ status: 422, body: { error: 'missing_image' } })
    await send(png)
    expect((await save()).status).toBe(200)
    expect((await ask('POST', forms, { form })).status).toBe(201)
  })

  test('one that no form has goes in a week', async () => {
    const [jpeg, webp] = [contentOf('jpeg'), contentOf('webp that loses nothing')]
    for (const content of [png, jpeg, webp]) await send(content)
    await publishForm(database, 'survey', formWith(hashOf(png)))
    await publishForm(database, 'survey', formWith(hashOf(jpeg)))
    await daysLater(6)
    await removeUnused(database)
    expect(await isHere(hashOf(webp))).toBe(true)
    await daysLater(2)
    await removeUnused(database)
    expect(await isHere(hashOf(webp))).toBe(false)
    // Also what it said before: somebody has answered it.
    expect(await isHere(hashOf(png))).toBe(true)
    expect(await isHere(hashOf(jpeg))).toBe(true)
    const { rows } = await database.query(`select from images where used_at < now() - interval '1 minute'`)
    expect(rows).toEqual([])
  })

  test('the ones of how it looks are also of the form', async () => {
    const [jpeg, webp] = [contentOf('jpeg'), contentOf('webp that loses nothing')]
    const [banner, background] = [jpeg, webp].map((content) => ({ sha256: hashOf(content), ...size }))
    const form = { ...newForm('El edificio nuevo'), look: { banner: banner!, background: background! } }
    const create = () => ask('POST', '/api/manage/forms', { form })
    expect(await create()).toEqual({ status: 422, body: { error: 'missing_image' } })
    for (const content of [jpeg, webp]) await send(content)
    expect((await create()).status).toBe(201)
    await daysLater(8)
    await removeUnused(database)
    expect([await isHere(banner!.sha256), await isHere(background!.sha256)]).toEqual([true, true])
  })

  test('one that somebody puts back stays', async () => {
    await send(png)
    await daysLater(8)
    expect((await ask('POST', '/api/manage/forms', { form: formWith(hashOf(png)) })).status).toBe(201)
    await database.query('truncate forms cascade')
    await removeUnused(database)
    expect(await isHere(hashOf(png))).toBe(true)
  })

  test('an example brings its own', async () => {
    await addExamples(database, new Map([['building', file(hashOf(png))]]))
    expect(await isHere(hashOf(png))).toBe(true)
    await expect(addExamples(database, new Map([['other', file('0'.repeat(64))]]))).rejects.toThrow('other')
  })
})
