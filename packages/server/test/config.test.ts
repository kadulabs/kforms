import { expect, test } from 'vitest'
import { readConfig } from '../src/config.ts'

const valid = { INSTITUTION_NAME: 'Universidad de Ejemplo' }

test('only the name of the university is needed', () => {
  expect(readConfig(valid)).toEqual({
    institution: 'Universidad de Ejemplo',
    isTrial: false,
    host: '127.0.0.1',
    port: 3000,
  })
  expect(readConfig({ ...valid, DEPLOYMENT: 'trial' }).isTrial).toBe(true)
})

test.each([
  ['INSTITUTION_NAME', undefined],
  ['INSTITUTION_NAME', '   '],
  ['DEPLOYMENT', 'demo'],
  ['PORT', 'http'],
  ['PORT', '70000'],
  ['PORT', '1e3'],
])('%s=%s is refused, and the message names it', (name, value) => {
  expect(() => readConfig({ ...valid, [name]: value })).toThrow(name)
})

test('all that is wrong is said at once', () => {
  expect(() => readConfig({ PORT: 'http' })).toThrow(/INSTITUTION_NAME[^]*PORT/)
})
