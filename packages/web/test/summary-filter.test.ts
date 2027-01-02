import { expect, test } from 'vitest'
import { type Filter, isFiltering, readFilter, toggled, writeFilter } from '../src/results/filter.ts'

const read = (address: string) => readFilter(new URLSearchParams(address))

test('the address says what is counted, and it is read again as it was', () => {
  const filter: Filter = {
    from: '2027-01-04',
    to: '2027-01-31',
    only: [
      { question: 'faculty', answers: ['law', 'fine-arts'] },
      { question: 'again', answers: ['yes'] },
    ],
  }
  const address = '?from=2027-01-04&to=2027-01-31&only=faculty.law.fine-arts&only=again.yes'
  expect(writeFilter(filter)).toBe(address)
  expect(read(address)).toEqual(filter)
  expect(writeFilter({ only: [] })).toBe('')
  expect(writeFilter({ only: [] }, 3)).toBe('?page=3')
  expect(isFiltering(read(''))).toBe(false)
  expect(isFiltering(read('?to=2027-01-31'))).toBe(true)
})

test('what they are compared by is not something that leaves any out', () => {
  const law = { question: 'faculty', answers: ['law'] }
  expect(read('by=faculty&only=faculty.law')).toEqual({ only: [law], by: 'faculty' })
  expect(writeFilter({ only: [law], by: 'again' })).toBe('?by=again&only=faculty.law')
  expect(isFiltering(read('by=faculty'))).toBe(false)
  expect(read('by=La+facultad').by).toBeUndefined()
  expect(toggled({ only: [], by: 'again' }, 'faculty', ['law'])).toEqual({ only: [law], by: 'again' })
})

test.each(['from=ayer', 'from=2027-02-30', 'to=27-01-01', 'only=faculty', 'only=.law', 'only=Facultad.law'])(
  'what is not understood is not there: %s',
  (address) => {
    expect(isFiltering(read(address))).toBe(false)
  },
)

test('to press an answer, another one, and the same again', () => {
  const law = toggled({ from: '2027-01-04', only: [] }, 'faculty', ['law'])
  expect(writeFilter(law)).toBe('?from=2027-01-04&only=faculty.law')
  const both = toggled(law, 'faculty', ['arts'])
  expect(writeFilter(both)).toBe('?from=2027-01-04&only=faculty.law.arts')
  // Each question stays in its place.
  const more = toggled(toggled(both, 'again', ['yes']), 'faculty', ['law'])
  expect(writeFilter(more)).toBe('?from=2027-01-04&only=faculty.arts&only=again.yes')
  expect(writeFilter(toggled(more, 'faculty', ['arts']))).toBe('?from=2027-01-04&only=again.yes')
})

test('to press several that go together', () => {
  const marks = ['9', '10']
  const some = toggled({ only: [{ question: 'nps', answers: ['9'] }] }, 'nps', marks)
  expect(some.only).toEqual([{ question: 'nps', answers: ['9', '10'] }])
  expect(toggled(some, 'nps', marks).only).toEqual([])
})
