import { readFileSync } from 'node:fs'
import { checkAnswers, type Form } from '@kforms/core'
import { beforeEach, describe, expect, test } from 'vitest'
import { clearDraft, readDraft, saveDraft } from '../src/fill/draft.ts'
import { furthestStep, stepOf } from '../src/fill/steps.ts'
import { toValues } from '../src/fill/written.ts'

const form = JSON.parse(
  readFileSync(new URL('../../../examples/material-audiovisual.json', import.meta.url), 'utf8'),
) as Form
const first = { name: 'Inés Robledo', email: 'ines@example.org', role: { option: 'student' } }
const second = {
  'activity-name': 'Muestra de cortos',
  people: '25',
  items: [{ option: 'camera' }],
  'off-campus': false,
  day: '2027-03-15',
  time: { option: 'morning' },
  desk: { option: 'central' },
}
const third = { accepted: [{ option: 'yes' }] }

const people = (written: string) => toValues(form, { people: written }).people

describe('from what is written to an answer', () => {
  test.each([
    ['25', 25],
    [' 25 ', 25],
    ['2,5', 2.5],
    ['2.5', 2.5],
    ['-3', -3],
    ['', ''],
    ['25 o 30', '25 o 30'],
    ['1e3', '1e3'],
    ['1.234,5', '1.234,5'],
  ])('a number written as %j is %j', (written, value) => {
    expect(people(written)).toBe(value)
  })

  test('the rest is as it is, and what is not of the form is left out', () => {
    expect(toValues(form, { ...first, 'old-question': 'x' })).toEqual(first)
    expect(checkAnswers(form, toValues(form, { ...first, ...second, ...third })).problems).toEqual([])
  })
})

describe('the steps', () => {
  test('one cannot go further than the first page with something wrong', () => {
    expect(furthestStep(form, {})).toBe(1)
    expect(furthestStep(form, first)).toBe(2)
    expect(furthestStep(form, { ...first, ...third })).toBe(2)
    expect(furthestStep(form, { ...first, ...second })).toBe(3)
    expect(furthestStep(form, { ...first, ...second, ...third })).toBe(4)
  })

  test.each([
    [null, 1],
    ['2', 2],
    ['4', 2],
    ['0', 1],
    ['-1', 1],
    ['1.5', 1],
    ['x', 1],
  ])('the address asks for %j, and the step is %i', (asked, step) => {
    expect(stepOf(asked, furthestStep(form, first))).toBe(step)
  })
})

describe('the draft', () => {
  let store: Map<string, string>
  beforeEach(() => {
    store = new Map()
    globalThis.localStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    } as Storage
  })

  test('it is as it was left, and each form has its own', () => {
    const savedAt = saveDraft('one', { people: '25 o' })
    expect(savedAt).toBeInstanceOf(Date)
    expect(readDraft('one')).toEqual({ written: { people: '25 o' }, savedAt })
    expect(readDraft('two')).toEqual({ written: {}, savedAt: undefined })
    clearDraft('one')
    expect(store.size).toBe(0)
  })

  test.each(['{', 'null', '[]', '{"written":3}', '{"written":{"a":"b"},"savedAt":"yesterday"}'])(
    'something that is not a draft is a blank form: %s',
    (content) => {
      saveDraft('one', {})
      store.set([...store.keys()][0]!, content)
      expect(readDraft('one')).toEqual({ written: {}, savedAt: undefined })
    },
  )

  test('a browser that saves nothing does not break the form, and it is known', () => {
    globalThis.localStorage = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('full')
      },
      removeItem: () => {
        throw new Error('denied')
      },
    } as unknown as Storage
    expect(readDraft('one')).toEqual({ written: {}, savedAt: undefined })
    expect(saveDraft('one', { a: 'b' })).toBeUndefined()
    expect(() => clearDraft('one')).not.toThrow()
  })
})
