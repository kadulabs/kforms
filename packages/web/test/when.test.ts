import { expect, test } from 'vitest'
import {
  afterWorkingDays,
  atTime,
  dayAndTime,
  daysSince,
  daysUntil,
  deadline,
  duration,
  fromField,
  shortDate,
  shortDeadline,
  sinceTime,
  toField,
} from '../src/when.ts'
import { es } from '../src/words/es.ts'

const now = new Date(2027, 0, 1, 9, 30)

test.each([
  [new Date(2027, 0, 1, 8, 5), 'hoy, 8:05'],
  [new Date(2026, 11, 31, 23, 59), 'ayer, 23:59'],
  [new Date(2027, 0, 1, 0, 0), 'hoy, 0:00'],
  [new Date(2026, 11, 30, 12, 0), '30 dic 2026'],
])('%s is read as %s', (date, expected) => {
  expect(shortDate(date, es, now)).toBe(expected)
})

test.each([
  [new Date(2027, 0, 1, 14, 0), 'hasta hoy, 14:00'],
  [new Date(2027, 0, 2, 0, 5), 'hasta mañana, 0:05'],
  [new Date(2027, 0, 29, 14, 0), 'hasta el 29 ene, 14:00'],
  [new Date(2028, 0, 2, 14, 0), 'hasta el 2 ene 2028, 14:00'],
])('%s is still to come: %s', (date, expected) => {
  expect(shortDeadline(date, es, now)).toBe(expected)
})

test('something goes on since then', () => {
  expect(sinceTime(new Date(2027, 0, 1, 8, 5), now)).toBe('las 8:05')
  expect(sinceTime(new Date(2027, 0, 1, 1, 5), now)).toBe('la 1:05')
  expect(sinceTime(new Date(2026, 11, 31, 8, 5), now)).toMatch(/^el 31 de diciembre/)
})

test('something that is read some other day says its day', () => {
  expect(dayAndTime(new Date(2027, 0, 1, 8, 5), now)).toBe('hoy a las 8:05')
  expect(dayAndTime(new Date(2027, 0, 1, 1, 5), now)).toBe('hoy a la 1:05')
  expect(dayAndTime(new Date(2026, 11, 31, 8, 5), now)).toMatch(/^el 31 de diciembre/)
})

test('in the same year, the hour is there and the year is not', () => {
  expect(shortDate(new Date(2027, 1, 3, 20, 14), es, new Date(2027, 5, 1))).toBe('3 feb, 20:14')
})

test.each([
  [new Date(2027, 0, 1, 14, 0), 'a las 14:00', 'viernes 1 de enero a las 14:00'],
  [new Date(2027, 0, 29, 1, 5), 'el 29 de enero a la 1:05', 'viernes 29 de enero a la 1:05'],
  [new Date(2028, 0, 29, 0, 0), 'el 29 de enero de 2028 a las 0:00', 'sábado 29 de enero de 2028 a las 0:00'],
])('%s is said %s, and as a deadline %s', (date, said, deadlineSaid) => {
  expect(atTime(date, es, now)).toBe(said)
  expect(deadline(date, es, now)).toBe(deadlineSaid)
})

test.each([
  [0, '1 s'],
  [45.4, '45 s'],
  [61, '1 min'],
  [3570, '1 h'],
  [4800, '1 h 20 min'],
  [86_400, '1 día'],
  [260_000, '3 días'],
])('%s seconds are read as %s', (seconds, expected) => {
  expect(duration(seconds)).toBe(expected)
})

test('a field of date and time writes the time of the browser', () => {
  expect(toField(new Date(2027, 0, 9, 4, 5).toISOString())).toBe('2027-01-09T04:05')
  expect(fromField('2027-01-09T04:05')).toBe(new Date(2027, 0, 9, 4, 5).toISOString())
})

test('a field without a date', () => {
  expect(toField(undefined)).toBe('')
  expect(fromField('')).toBeNull()
})

test('the days that are left are the ones of the calendar, and not the ones that fit', () => {
  const until = new Date(2027, 0, 30, 9, 0)
  expect(daysUntil(until, new Date(2026, 11, 31, 23, 0))).toBe(30)
  expect(daysUntil(until, new Date(2027, 0, 29, 23, 59))).toBe(1)
  expect(daysUntil(until, new Date(2027, 0, 30, 0, 1))).toBe(0)
  expect(daysUntil(until, new Date(2027, 1, 2))).toBe(0)
  // One of them has 23 hours.
  expect(daysUntil(new Date(2027, 3, 1), new Date(2027, 2, 27))).toBe(5)
})

test('the days that something has waited are also the ones of the calendar', () => {
  expect(daysSince(new Date(2026, 11, 30, 23, 50), now)).toBe(2)
  expect(daysSince(new Date(2027, 0, 1, 0, 5), now)).toBe(0)
})

test.each([
  ['a Friday', '2027-01-01', 10, '2027-01-15'],
  ['a Saturday', '2027-01-02', 1, '2027-01-04'],
  ['the end of a year', '2026-12-30', 3, '2027-01-04'],
])('the days of work after %s leave out the weekends', (_when, from, days, last) => {
  expect(afterWorkingDays(from, days)).toBe(last)
})
