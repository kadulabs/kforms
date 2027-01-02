import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import {
  addInside,
  change,
  changeForm,
  compareForms,
  type Form,
  findPart,
  move,
  moveInside,
  newForm,
  newOption,
  newQuestion,
  type Question,
  readForm,
  remove,
  writeForm,
} from '../src/index.ts'

const example = JSON.parse(
  readFileSync(new URL('../../../examples/material-audiovisual.json', import.meta.url), 'utf8'),
) as Form
const optionsOf = (form: Form, id: string) => {
  const { part } = findPart(form, id)!
  return 'options' in part ? part.options : []
}

const nothing = { added: [], removed: [], changed: [], different: [] }
const sameOptions = { addedOptions: [], removedOptions: [] }
const compare = (after: Form) => compareForms(example, after)

describe('what changes from a form to another', () => {
  test('nothing, if they say the same thing', () => {
    expect(compare(structuredClone(example))).toEqual(nothing)
  })

  test('a question that was not there, and one that goes away', () => {
    const question: Question = { ...newQuestion('text'), label: 'Aula' }
    const after = remove(addInside(example, 'activity', question), 'people')
    const { removed, ...rest } = compare(after)
    expect(removed.map(({ id }) => id)).toEqual(['people'])
    // To add or to remove one is not another order.
    expect(rest).toEqual({ added: [question], changed: [], different: [] })
  })

  test('what is different in a question', () => {
    const whatOf = (id: string, changes: Parameters<typeof change>[2]) => {
      const { changed, ...rest } = compare(change(example, id, changes))
      expect(rest).toEqual({ added: [], removed: [], different: [] })
      const { before, after, ...what } = changed[0]!
      expect([before.id, after.id]).toEqual([id, id])
      return what
    }
    expect(whatOf('people', { label: '¿Cuántos vais?' })).toEqual({ ...sameOptions, different: ['label'] })
    expect(whatOf('people', { help: undefined })).toEqual({ ...sameOptions, different: ['help'] })
    expect(whatOf('people', { moreHelp: 'Los niños también.' })).toEqual({
      ...sameOptions,
      different: ['help'],
    })
    expect(whatOf('people', { required: undefined })).toEqual({ ...sameOptions, different: ['required'] })
    expect(whatOf('people', { max: 20 })).toEqual({ ...sameOptions, different: ['rest'] })

    const options = optionsOf(example, 'desk')
    const other = newOption('Aulario norte')
    expect(whatOf('desk', { options: [...options.slice(1), other] })).toEqual({
      addedOptions: [other],
      removedOptions: [options[0]],
      different: [],
    })
    expect(whatOf('desk', { options: options.toReversed() })).toEqual({
      ...sameOptions,
      different: ['options'],
    })
    expect(whatOf('desk', { options: options.with(0, { ...options[0]!, label: 'La central' }) })).toEqual({
      ...sameOptions,
      different: ['options'],
    })
  })

  test('what is different outside the questions', () => {
    expect(compare(changeForm(example, { contact: 'medios@example.org' }))).toEqual({
      ...nothing,
      different: ['card'],
    })
    expect(compare(change(example, 'activity', { title: 'El acto' }))).toEqual({
      ...nothing,
      different: ['parts'],
    })
    expect(compare(move(example, 'people', 1))).toEqual({ ...nothing, different: ['order'] })
    expect(compare(moveInside(example, 'people', 'pick-up'))).toEqual({ ...nothing, different: ['order'] })
    expect(compare(move(example, 'equipment', 1))).toEqual({ ...nothing, different: ['parts', 'order'] })
  })
})

describe('a form in a file', () => {
  test('it says the same thing when it is read', () => {
    expect(readForm(JSON.parse(writeForm(example)))).toEqual({ form: example })
  })

  test('always in the same order, wherever it comes from', () => {
    const shuffle = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(shuffle)
      if (typeof value !== 'object' || value === null) return value
      return Object.fromEntries(
        Object.entries(value)
          .toReversed()
          .map(([name, inside]) => [name, shuffle(inside)]),
      )
    }
    expect(writeForm(shuffle(example) as Form)).toBe(writeForm(example))
    expect(writeForm(example)).toMatch(/^\{\n {2}"schemaVersion": 1,\n {2}"language": "es",\n {2}"title": /)
    const [question] = writeForm(example).match(/ {12}\{\n {14}"id": "people",\n(?: {14}.*\n)+/) ?? []
    expect(question).toMatch(/"id".*\n.*"type".*\n.*"label".*\n/)
  })

  test('without a page it is not one', () => {
    const { pages, ...rest } = newForm('Sin páginas')
    expect(pages).toHaveLength(1)
    expect(readForm({ ...rest, pages: [] })).toEqual({ mistakes: [{ path: 'pages', code: 'no-pages' }] })
  })
})
