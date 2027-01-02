import type { ExpectedAnswers, ExpectedOption, PersonInCharge } from '@kaduforms/api'
import { describe, expect, test } from 'vitest'
import {
  countStates,
  findExpected,
  isOfNobody,
  pageSize,
  questionIn,
  readExpectedView,
  whoToRemind,
  writeExpectedView,
} from '../src/manage/expected-view.ts'

const at = '2027-01-12T10:00:00.000Z'
const option = (id: string, more: Partial<ExpectedOption> = {}): ExpectedOption => ({
  id,
  label: `Grupo ${id}`,
  total: 0,
  latest: [],
  inCharge: [],
  ...more,
})
const person = (name: string, more: Partial<PersonInCharge> = {}): PersonInCharge => ({
  email: `${name}@example.org`,
  canBeReminded: true,
  ...more,
})
const arrived = (id: string, sender: string, more: Partial<ExpectedOption> = {}) =>
  option(id, { total: 1, latest: [{ number: `N-${id}`, submittedAt: at, person: sender }], ...more })
const notNeeded = { reason: 'Se ha unido a otro', at }

const question = (options: ExpectedOption[], groupedBy?: string): ExpectedAnswers => ({
  id: 'group',
  label: 'Grupo',
  isOnce: false,
  ...(groupedBy && { groupedBy }),
  options,
  others: { total: 0, latest: [] },
})
const few = question([
  option('1A', { inCharge: [person('ana')] }),
  arrived('1B', 'Inés Robledo'),
  option('2A', { notNeeded }),
  // It has arrived, whatever somebody had said.
  arrived('2B', 'Marcos Peña', { notNeeded }),
])
const idsIn = (found: ReturnType<typeof findExpected>) =>
  found.groups.flatMap(({ options }) => options.map(({ id }) => id)).join(' ')

test('how many there are of each one', () => {
  expect(countStates(few.options)).toEqual({ missing: 1, arrived: 2, 'not-needed': 1 })
})

const search = (written: string) => idsIn(findExpected(few, { show: 'all', search: written }))

describe('what is seen', () => {
  test('at first, what is missing', () => {
    expect(idsIn(findExpected(few, {}))).toBe('1A')
    expect(idsIn(findExpected(few, { show: 'arrived' }))).toBe('1B 2B')
    expect(idsIn(findExpected(few, { show: 'not-needed' }))).toBe('2A')
    expect(idsIn(findExpected(few, { show: 'all' }))).toBe('1A 1B 2A 2B')
  })

  test('what is missing and nobody has to send', () => {
    const some = question([...few.options, option('3A')])
    expect(idsIn(findExpected(some, { show: 'nobody' }))).toBe('3A')
    expect(some.options.filter(isOfNobody).map(({ id }) => id)).toEqual(['3A'])
  })

  test('what is looked for can be of the option, of who has sent it or has to, or its number', () => {
    expect(search('grupo 2')).toBe('2A 2B')
    expect(search('ines')).toBe('1B')
    expect(search('n-2b')).toBe('2B')
    expect(search('ana@')).toBe('1A')
    expect(search('medicina')).toBe('')
  })

  test('by groups, each one with how many have arrived of all of it', () => {
    const grouped = question(
      [
        option('1A', { group: 'Historia' }),
        arrived('1B', 'Inés', { group: 'Historia' }),
        option('1C', { group: 'Historia', notNeeded }),
        option('2A', { group: 'Arte' }),
        option('3A'),
      ],
      'Grado',
    )
    const { groups } = findExpected(grouped, {})
    expect(groups.map(({ name, arrived: some, needed }) => [name, some, needed])).toEqual([
      ['Historia', 1, 2],
      ['Arte', 0, 1],
      [undefined, 0, 1],
    ])
    expect(groups[0]!.options.map(({ id }) => id)).toEqual(['1A'])
  })

  test('in pages, and the last one if there are not so many', () => {
    const many = question(Array.from({ length: pageSize + 5 }, (_, index) => option(`${index}`)))
    expect(findExpected(many, {})).toMatchObject({ found: pageSize + 5, page: 1 })
    expect(idsIn(findExpected(many, { page: 2 }))).toBe('100 101 102 103 104')
    expect(findExpected(many, { page: 9 }).page).toBe(2)
  })
})

describe('the address', () => {
  test('it has what is seen', () => {
    for (const view of [
      {},
      { show: 'all', search: 'grupo 1', page: 3 },
      { question: 'group', show: 'not-needed' },
    ] as const)
      expect(readExpectedView(new URLSearchParams(writeExpectedView(view)))).toEqual(view)
  })

  test('what is not understood is as if it was not there', () => {
    expect(readExpectedView(new URLSearchParams('show=missing&page=-1&search=%20'))).toEqual({})
  })
})

test('the question that is being seen, or the first one', () => {
  const [first, second] = [question([]), { ...question([]), id: 'room' }]
  expect(questionIn([first, second], { question: 'room' })).toBe(second)
  expect(questionIn([first, second], {})).toBe(first)
  expect(questionIn([first, second], { question: 'gone' })).toBe(first)
})

describe('who receives a reminder', () => {
  const asked = question([
    arrived('1A', 'Inés Robledo', { inCharge: [person('ana')] }),
    option('1B', { inCharge: [person('carla', { canBeReminded: false, remindedAt: at })] }),
    option('2A', {
      inCharge: [person('bruno'), person('dani', { canBeReminded: false, hasOptedOut: true })],
    }),
    option('2B', { inCharge: [person('ana'), person('bruno')] }),
    option('3A'),
    option('3B', { notNeeded, inCharge: [person('eva')] }),
  ])
  test('each one only once, and not of what has arrived or is not needed', () => {
    expect(whoToRemind(asked)).toEqual({
      emails: ['bruno@example.org', 'ana@example.org'],
      first: '2A',
      options: ['Grupo 1B', 'Grupo 2A', 'Grupo 2B', 'Grupo 3A'],
      optedOut: 1,
      notYet: 1,
      ofNobody: 1,
    })
  })

  test('only of the ones that have been chosen', () => {
    expect(whoToRemind(asked, ['2B', '1A'])).toEqual({
      emails: ['ana@example.org', 'bruno@example.org'],
      first: '2B',
      options: ['Grupo 2B'],
      optedOut: 0,
      notYet: 0,
      ofNobody: 0,
    })
    expect(whoToRemind(asked, ['1B'])).toMatchObject({ emails: [], first: undefined, notYet: 1 })
  })
})
