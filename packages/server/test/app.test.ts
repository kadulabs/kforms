import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { openDatabase } from '../src/database.ts'
import { startApp } from './start-app.ts'

// Nothing listens there. What needs the database is in the other tests.
const database = openDatabase('postgres://127.0.0.1:1/none', () => undefined)
let log: string
let app: ReturnType<typeof startApp>

function start() {
  const web = mkdtempSync(join(tmpdir(), 'kforms-web-'))
  mkdirSync(join(web, 'assets'))
  writeFileSync(join(web, 'index.html'), '<!doctype html><title>Page</title>')
  writeFileSync(join(web, 'assets', 'app-1a2b.js'), 'export {}')
  log = ''
  return startApp(database, { web, log: { write: (line) => void (log += line) } })
}

beforeEach(() => {
  app = start()
})
afterEach(() => app.close())

test('anybody can know the name of the university', async () => {
  const response = await app.inject('/api/installation')
  expect(response.statusCode).toBe(200)
  expect(response.json()).toEqual({ institution: 'Universidad de Ejemplo' })
})

test('without its database, it says that it does not work', async () => {
  expect((await app.inject('/healthz')).statusCode).toBe(500)
})

test.each(['/api/does-not-exist', '/api', '/api/'])('%s is a 404 in JSON', async (url) => {
  const response = await app.inject(url)
  expect(response.statusCode).toBe(404)
  expect(response.json()).toEqual({ error: 'not_found' })
})

test('a method that a route does not have never receives the page', async () => {
  const response = await app.inject({ method: 'POST', url: '/does/not/exist' })
  expect(response.statusCode).toBe(404)
  expect(response.json()).toEqual({ error: 'not_found' })
})

test('what fails inside is written in the log, and not in the answer', async () => {
  app.get('/api/broken', { config: { access: 'public' } }, () => {
    throw new Error('the password is 1234')
  })
  const response = await app.inject('/api/broken')
  expect(response.statusCode).toBe(500)
  expect(response.json()).toEqual({ error: 'internal' })
  expect(log).toContain('the password is 1234')
})

test('what comes from the API is not kept by anybody on the way', async () => {
  expect((await app.inject('/api/installation')).headers['cache-control']).toBe('no-store')
})

test('a request that cannot be read is an error of who sends it', async () => {
  const response = await app.inject({
    method: 'POST',
    url: '/api/installation',
    headers: { 'content-type': 'application/json' },
    payload: '{',
  })
  expect(response.statusCode).toBeLessThan(500)
})

test('a route of the API that does not say who can use it is refused', () => {
  expect(() => app.get('/api/forgotten', () => ({}))).toThrow('/api/forgotten')
})

test.each(['/', '/does/not/exist'])('%s receives the page, that is asked for each time', async (url) => {
  const response = await app.inject(url)
  expect(response.statusCode).toBe(200)
  expect(response.headers['content-type']).toContain('text/html')
  expect(response.body).toContain('<title>Page</title>')
  expect(response.headers['cache-control']).toBe('no-cache')
})

test('the files with a hash in their name are kept by the browser', async () => {
  const response = await app.inject('/assets/app-1a2b.js')
  expect(response.headers['cache-control']).toContain('immutable')
})

test('a file that is no longer there is a 404, and not the page', async () => {
  expect((await app.inject('/assets/app-old.js')).statusCode).toBe(404)
})

test.each(['/', '/api/installation', '/api/does-not-exist'])(
  '%s only allows what comes from this server',
  async (url) => {
    const { headers } = await app.inject(url)
    expect(headers['content-security-policy']).toContain("default-src 'self'")
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'")
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['referrer-policy']).toBe('no-referrer')
  },
)

test('the log says what was asked, and nothing about who asked', async () => {
  await app.inject({
    url: '/api/installation?email=ana@example.org',
    remoteAddress: '192.0.2.7',
    headers: { 'user-agent': 'a-browser', cookie: 'session=secret' },
  })
  expect(log).toContain('"path":"/api/installation"')
  expect(log).toContain('"status":200')
  for (const personal of ['ana@example.org', '192.0.2.7', 'a-browser', 'secret'])
    expect(log).not.toContain(personal)
})
