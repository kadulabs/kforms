import { expect, test } from 'vitest'
import { isAccepted } from '../scripts/check_licenses.ts'

test.each([
  ['MIT', true],
  ['GPL-3.0-only', false],
  ['(MIT OR GPL-2.0-only)', true],
  ['MIT AND ISC', true],
  ['MIT AND GPL-2.0-only', false],
  ['Unknown', false],
])('%s → %s', (license, expected) => {
  expect(isAccepted(license, ['MIT', 'ISC'])).toBe(expected)
})
