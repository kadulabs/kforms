import { expect, test } from 'vitest'
import { shortDate } from '../src/manage/when.ts'

const now = new Date(2027, 0, 1, 9, 30)

test.each([
  [new Date(2027, 0, 1, 8, 5), 'hoy, 8:05'],
  [new Date(2026, 11, 31, 23, 59), 'ayer, 23:59'],
  [new Date(2027, 0, 1, 0, 0), 'hoy, 0:00'],
  [new Date(2026, 11, 30, 12, 0), '30 dic 2026'],
])('%s is read as %s', (date, expected) => {
  expect(shortDate(date, now)).toBe(expected)
})

test('in the same year, the hour is there and the year is not', () => {
  expect(shortDate(new Date(2027, 1, 3, 20, 14), new Date(2027, 5, 1))).toBe('3 feb, 20:14')
})
