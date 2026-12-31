import { expect, test } from 'vitest'
import { readConfig } from '../src/config.ts'

const databaseUrl = 'postgres://kforms:1234@database/kforms'
const valid = {
  INSTITUTION_NAME: 'Universidad de Ejemplo',
  DATABASE_URL: databaseUrl,
  PUBLIC_URL: 'https://forms.example.org',
  IDENTITY_SECRET: '5678',
}

test('the rest has a usual value', () => {
  expect(readConfig(valid)).toEqual({
    institution: 'Universidad de Ejemplo',
    isTrial: false,
    databaseUrl,
    publicUrl: 'https://forms.example.org',
    identity: { issuer: 'https://forms.example.org/auth/realms/kforms', url: undefined, secret: '5678' },
    creatorsGroup: undefined,
    host: '127.0.0.1',
    port: 3000,
  })
  expect(readConfig({ ...valid, DEPLOYMENT: 'trial' }).isTrial).toBe(true)
})

test.each([
  ['INSTITUTION_NAME', undefined],
  ['INSTITUTION_NAME', '   '],
  ['DEPLOYMENT', 'demo'],
  ['DATABASE_URL', undefined],
  ['DATABASE_URL', 'mysql://database/kforms'],
  ['PUBLIC_URL', undefined],
  ['PUBLIC_URL', 'forms.example.org'],
  ['PUBLIC_URL', 'https://forms.example.org/'],
  ['IDENTITY_SECRET', undefined],
  ['PORT', 'http'],
  ['PORT', '70000'],
  ['PORT', '1e3'],
])('%s=%s is refused, and the message names it', (name, value) => {
  expect(() => readConfig({ ...valid, [name]: value })).toThrow(name)
})

test('all that is wrong is said at once', () => {
  expect(() => readConfig({ PORT: 'http' })).toThrow(/INSTITUTION_NAME[^]*PORT/)
})

test('the password of the database is never in a message', () => {
  const wrong = { ...valid, DATABASE_URL: 'postgre://kforms:1234@database/kforms' }
  expect(() => readConfig(wrong)).toThrow(/^(?!.*1234)/s)
})
