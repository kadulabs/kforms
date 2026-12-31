import { expect, test } from 'vitest'
import { readView, sortedBy, writeView } from '../src/manage/view.ts'

const read = (address: string) => readView(new URLSearchParams(address))

test('what is seen at the beginning needs nothing in the address', () => {
  expect(writeView({})).toBe('')
  expect(writeView({ search: '', sort: 'submittedAt', order: 'desc', page: 1 })).toBe('')
  expect(read('?sort=submittedAt&page=1&search=+')).toEqual({})
})

test('the address says what is seen, and it is read again as it was', () => {
  const view = { search: 'más café', sort: 'people', order: 'desc', page: 3 } as const
  expect(read(writeView(view))).toEqual(view)
  expect(writeView({ ...view, order: 'asc', page: 1 })).toBe('?search=m%C3%A1s+caf%C3%A9&sort=people')
})

test.each(['page=0', 'page=-1', 'page=1.5', 'page=x', 'page=99999999999', 'order=up'])(
  'what is not understood is not there: %s',
  (address) => {
    expect(read(address)).toEqual({})
  },
)

test('to press the title of a column, and to press it again', () => {
  const byPeople = sortedBy({ search: 'café', page: 3 }, 'people')
  expect(byPeople).toEqual({ search: 'café', sort: 'people' })
  expect(sortedBy(byPeople, 'people')).toEqual({ search: 'café', sort: 'people', order: 'desc' })
  expect(sortedBy(sortedBy(byPeople, 'people'), 'people')).toEqual(byPeople)
  expect(sortedBy(byPeople, 'submittedAt')).toEqual({ search: 'café' })
  expect(sortedBy({}, 'submittedAt')).toEqual({ order: 'asc' })
  // It is also a date: the last ones first.
  expect(sortedBy({}, 'changedAt')).toEqual({ sort: 'changedAt' })
  expect(writeView({ sort: 'changedAt', order: 'desc' })).toBe('?sort=changedAt')
  // And of the scores, the best ones first.
  expect(sortedBy({}, 'quizScore')).toEqual({ sort: 'quizScore' })
})

test('only the ones that are still to be corrected, also in another order', () => {
  expect(read('?pile=pending')).toEqual({ pile: 'pending' })
  expect(read('?pile=other')).toEqual({})
  expect(writeView(sortedBy({ pile: 'pending', page: 2 }, 'people'))).toBe('?sort=people&pile=pending')
})
