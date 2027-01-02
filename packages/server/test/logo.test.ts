import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { keepLogo, readLogo, removeLogo } from '../src/logo.ts'
import { createDatabase } from './database.ts'
import { startApp } from './start-app.ts'

const svg = (attributes: string, inside = '') =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" ${attributes}>${inside}</svg>`)
function png(width: number, height: number) {
  const content = Buffer.alloc(40)
  Buffer.from('\x89PNG\r\n\x1a\n', 'latin1').copy(content)
  content.writeUInt32BE(width, 16)
  content.writeUInt32BE(height, 20)
  return content
}

describe('the shape of a logo', () => {
  test.each([
    ['of a PNG', png(300, 100), 3],
    ['of what an SVG shows', svg('viewBox="0 0 48 16"'), 3],
    ['with commas', svg('viewBox="0,0,48,16"'), 3],
    ['of its size, that wins', svg('width="40mm" height="20mm" viewBox="0 0 48 16"'), 2],
    ['a width that depends on the page is not one', svg("width='100%' height='100%' viewBox='0 0 48 16'"), 3],
    [
      'with what the drawing programs put before',
      Buffer.from(
        `\uFEFF<?xml version="1.0"?>\n<!-- <svg width="1" height="9"> -->\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "x">
        <svg data-name="a > b"\n  xmlns="http://www.w3.org/2000/svg"\n  viewBox="0 0 48 16"></svg>`,
      ),
      3,
    ],
  ])('%s', (_name, content, ratio) => {
    expect(readLogo(content)).toMatchObject({ ratio })
  })
})

test.each([
  ['a photograph', Buffer.from('\xff\xd8\xff\xe0\x00\x10JFIF', 'latin1'), 'other_format'],
  ['nothing', Buffer.alloc(0), 'other_format'],
  ['a page', Buffer.from('<!doctype html><svg xmlns="x" viewBox="0 0 1 1"/>'), 'other_format'],
  ['one that is only drawn inside a page', Buffer.from('<svg viewBox="0 0 1 1"></svg>'), 'other_format'],
  ['one that does not say its size', svg('width="100%"'), 'without_size'],
  ['one without height', png(300, 0), 'without_size'],
  ['a huge one', svg('viewBox="0 0 1 1"', ' '.repeat(500_000)), 'too_big'],
])('%s is not a logo', (_name, content, problem) => {
  expect(readLogo(content)).toBe(problem)
})

describe('in the pages', () => {
  let created: Awaited<ReturnType<typeof createDatabase>>
  let database: Database
  beforeAll(async () => {
    created = await createDatabase()
    database = openDatabase(created.url, () => undefined)
    await migrate(database)
  })
  afterAll(async () => {
    await database.end()
    await created.drop()
  })
  beforeEach(() => removeLogo(database))

  async function keep(content: Buffer, isOnDark = false) {
    const file = readLogo(content)
    if (typeof file === 'string') throw new Error(file)
    await keepLogo(database, file, content, isOnDark)
  }
  const installation = async () => (await startApp(database).inject('/api/installation')).json()
  const style = async (color?: string) =>
    (await startApp(database, { color }).inject('/brand/style.css')).body

  test('without a logo or a colour, there are the ones of Kadu Forms', async () => {
    expect(await installation()).toEqual({
      institution: 'Universidad de Ejemplo',
      keepsSubmissions: false,
      timeZone: 'Europe/Madrid',
      languages: ['es', 'ca', 'en', 'eu', 'gl'],
      takesReports: false,
      takesEmail: false,
      links: {},
    })
    expect(await style()).toBe(':root:root {\n}\n')
  })

  test('the colour goes in a sheet, that the browser asks for each time', async () => {
    const response = await startApp(database, { color: '#7b1e3a' }).inject('/brand/style.css')
    expect(response.headers).toMatchObject({
      'content-type': 'text/css; charset=utf-8',
      'cache-control': 'no-cache',
    })
    expect(response.body).toContain('--brand: #7b1e3a;')
  })

  test('the logo has its own address, that changes with it', async () => {
    const content = svg('viewBox="0 0 48 16"')
    await keep(content)
    const { logo } = await installation()
    expect(logo).toEqual({ address: expect.any(String), ratio: 3, hasName: true, isOnDark: false })
    const response = await startApp(database).inject(logo.address)
    expect(response.rawPayload).toEqual(content)
    expect(response.headers).toMatchObject({
      'content-type': 'image/svg+xml',
      'cache-control': expect.stringContaining('immutable'),
      // Nothing of what is inside can run.
      'content-security-policy': expect.stringMatching(/default-src 'none'.*sandbox/),
    })
    expect(await style()).toContain(`url('${logo.address}')`)

    await keep(png(100, 100), true)
    const other = (await installation()).logo
    expect(other).toMatchObject({ ratio: 1, hasName: false, isOnDark: true })
    expect(other.address).not.toBe(logo.address)
    expect((await startApp(database).inject(logo.address)).statusCode).toBe(404)
  })
})
