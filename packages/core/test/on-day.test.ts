import { describe, expect, test } from 'vitest'
import { workingDaysBetween } from '../src/index.ts'

// In 2027 the 4th of January is a Monday.

describe('the days of work from a day until another one', () => {
  test.each([
    ['the same day', '2027-01-04', '2027-01-04', 0],
    ['from one day to the next one', '2027-01-04', '2027-01-05', 1],
    ['from a Friday to the Monday after it', '2027-01-08', '2027-01-11', 1],
    ['in a weekend there are none', '2027-01-08', '2027-01-10', 0],
    ['what arrives on a Sunday is of the Monday after it', '2027-01-10', '2027-01-11', 1],
    ['from a Saturday to the Friday after it', '2027-01-09', '2027-01-15', 5],
    ['a whole week', '2027-01-04', '2027-01-11', 5],
    ['a whole month', '2027-01-04', '2027-02-04', 23],
    ['before 1970 too', '1969-12-26', '1970-01-02', 5],
    ['backwards there are none', '2027-01-11', '2027-01-04', 0],
  ])('%s', (_what, from, to, days) => {
    expect(workingDaysBetween(from, to)).toBe(days)
  })
})
