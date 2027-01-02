import type { ExpectedOption } from '@kaduforms/api'
import { describe, expect, test } from 'vitest'
import { readInChargeList } from '../src/manage/in-charge-list.ts'

const option = (id: string, label: string, more: Partial<ExpectedOption> = {}): ExpectedOption => ({
  id,
  label,
  total: 0,
  latest: [],
  inCharge: [],
  ...more,
})
const options = [
  option('l1', 'Derecho, primer curso'),
  option('l2', 'Derecho, segundo curso', { inCharge: [{ email: 'ana@example.org', canBeReminded: true }] }),
  option('f1', 'Física, primer curso'),
]
const read = (pasted: string, all = options) => {
  const { changes, ...rest } = readInChargeList(pasted, all)
  return { changes: changes.map(({ option: { id }, emails }) => `${id}: ${emails.join(' ')}`), ...rest }
}
const nothing = { changes: [], same: 0, wrong: [], withoutEmail: 0 }
const whyNot = (pasted: string, all = options) =>
  read(pasted, all).wrong.map(({ line, why }) => `${line} ${why}`)

describe('the columns of a spreadsheet', () => {
  test('in any order, with more columns and with its titles', () => {
    expect(
      read(
        [
          'Titulación\t¿De qué grupo?\tResponsable\tEstado',
          'Derecho\tDerecho, primer curso\tBruno@example.org\tFalta',
          'Física\tfisica,  primer curso\tcarla@example.org; dani@example.org\tFalta',
          '',
        ].join('\r\n'),
      ),
    ).toEqual({
      ...nothing,
      changes: ['l1: bruno@example.org', 'f1: carla@example.org dani@example.org'],
    })
  })

  test('the ones with nobody stay as they are', () => {
    expect(read('Derecho, primer curso\t\nDerecho, segundo curso\t')).toEqual({ ...nothing, withoutEmail: 2 })
  })

  test('with the same name in several groups, by the cell that says the group', () => {
    const years = [
      option('l', 'Primero', { group: 'Derecho' }),
      option('f', 'Primero', { group: 'Física' }),
      option('m', 'Medicina'),
    ]
    expect(read('Física\tPrimero\tana@example.org', years).changes).toEqual(['f: ana@example.org'])
    expect(whyNot('Primero\tana@example.org', years)).toEqual(['1 several'])
    expect(whyNot('Arte\tPrimero\tana@example.org', years)).toEqual(['1 several'])
  })
})

describe('written by hand', () => {
  test.each([
    'Derecho, primer curso bruno@example.org',
    'Derecho, primer curso: bruno@example.org',
    'Derecho, primer curso; bruno@example.org',
    '"Derecho, primer curso", <bruno@example.org>',
    '  derecho, primer curso - bruno@example.org ',
  ])('%s', (line) => {
    expect(read(line)).toEqual({ ...nothing, changes: ['l1: bruno@example.org'] })
  })

  test('with several people, in one line or in several', () => {
    expect(
      read(
        'Física, primer curso: ana@example.org, bruno@example.org\nFísica, primer curso: carla@example.org',
      ).changes,
    ).toEqual(['f1: ana@example.org bruno@example.org carla@example.org'])
  })
})

test('what is already like that does not change', () => {
  expect(read('Derecho, segundo curso\tANA@example.org')).toEqual({ ...nothing, same: 1 })
  expect(read('Derecho, segundo curso\tbruno@example.org').changes).toEqual(['l2: bruno@example.org'])
})

test('what is not understood, and in which line it is', () => {
  const many = Array.from({ length: 6 }, (_, index) => `p${index}@example.org`).join(', ')
  expect(
    whyNot(
      [
        'Derecho, primer curso\tana@example.org',
        'Derecho, quinto curso\tana@example.org',
        'Derecho, primer curso\tana@example',
        `Física, primer curso\t${many}`,
        'Una línea cualquiera',
      ].join('\n'),
    ),
  ).toEqual(['2 unknown', '3 not-an-email', '4 too-many'])
  expect(read('Medicina\tana@example.org').wrong).toEqual([
    { line: 1, written: 'Medicina ana@example.org', why: 'unknown' },
  ])
  expect(read('')).toEqual(nothing)
})
