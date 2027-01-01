import { describe, expect, test } from 'vitest'
import {
  directionsOf,
  type Form,
  type Condition,
  type Needed,
  neededFor,
  newForm,
  type Page,
  type Question,
  reviewForm,
  type Stop,
  stopAfter,
} from '../src/index.ts'

const text = (id: string, more: object = {}) => ({ id, type: 'text', label: id, ...more }) as Question
const choice = (id: string, options: string, more: object = {}) =>
  ({
    id,
    type: 'choice',
    label: id,
    options: options.split(' ').map((each) => ({ id: each, label: each.toUpperCase() })),
    ...more,
  }) as Question
const page = (id: string, questions: Question[], more: Partial<Page> = {}): Page => ({
  id,
  title: id,
  blocks: [{ id: `${id}-block`, questions }],
  ...more,
})
/** Only one that can be published goes to paper. */
function formOf(...pages: Page[]): Form {
  const form = { ...newForm('Prueba'), pages }
  expect(reviewForm(form)).toEqual([])
  return form
}

const said = (marked: Needed | undefined) =>
  marked && `${marked.number}: ${marked.answers?.map(({ label }) => label).join(', ')}`
const needed = (pages: Page[], showIf: Condition | undefined) => neededFor(pages, showIf)?.needed.map(said)
const place = (to: Stop) => (to.kind === 'question' ? to.number : to.kind === 'page' ? to.page.title : 'end')
const directions = ({ pages }: Form) =>
  pages.map((each) =>
    directionsOf(pages, each).map(({ marked, to }) => `${said(marked) ?? 'others'} → ${place(to)}`),
  )

/** With an answer for each way, in the second page. */
const twoWays = (more: object, ofPage: Partial<Page> = {}) => [
  page('zero', [choice('zero-1', 'a b')]),
  page('one', [choice('role', 'a b', { goTo: { a: 'two', b: 'three' }, ...more })], {
    goTo: '#end',
    ...ofPage,
  }),
  page('two', [text('two-1')]),
  page('three', [text('three-1')]),
]

describe('what is only for some people', () => {
  test('says the number of the question, and the answers with their words', () => {
    const showIf = { question: 'role', answers: ['c', 'a'] }
    const { pages } = formOf(
      page('one', [text('name'), choice('role', 'a b c')]),
      page('two', [text('more', { showIf })]),
    )
    // In the order in which they are in the question.
    expect(needed(pages, showIf)).toEqual(['2: A, C'])
  })

  test('without a condition, or with one that says nothing, it is for everybody', () => {
    const { pages } = formOf(page('one', [choice('role', 'a b')]))
    expect(neededFor(pages, undefined)).toBeUndefined()
    expect(neededFor(pages, { question: 'other', answers: ['a'] })).toBeUndefined()
    expect(neededFor(pages, { question: 'role', answers: ['z'] })).toBeUndefined()
  })

  test('several things, each one with its question', () => {
    const { pages } = formOf(
      page('one', [choice('role', 'a b'), { ...text('cost'), type: 'number' } as Question, text('why')]),
    )
    const checks = [
      { question: 'role', answers: ['a'] },
      { question: 'cost', min: 20 },
      { question: 'why', answered: false },
    ]
    expect(neededFor(pages, { any: checks })).toMatchObject({
      isAnyEnough: true,
      needed: [
        { number: 1, answers: [{ id: 'a', label: 'A' }] },
        { number: 2, min: 20 },
        { number: 3, answered: false },
      ],
    })
  })
})

describe('where to go on when a page ends', () => {
  test('nothing is said to go to the next one', () => {
    const form = formOf(
      page('one', [choice('role', 'a b', { goTo: { a: 'two' } })], { goTo: 'two' }),
      page('two', [text('name')], { goTo: '#end' }),
    )
    expect(directions(form)).toEqual([[], []])
  })

  test('the answers that go to the same place are said together', () => {
    const form = formOf(
      page('one', [text('name'), choice('role', 'a b c d', { goTo: { a: 'three', b: '#end', d: 'three' } })]),
      page('two', [text('two-1'), text('two-2')]),
      page('three', [text('three-1')]),
    )
    expect(directions(form)[0]).toEqual(['2: A, D → 5', '2: B → end'])
  })

  test('and the page can have its own place, for the others', () => {
    const form = formOf(
      page('one', [choice('role', 'a b c', { goTo: { a: 'two', b: 'three' } })], { goTo: '#end' }),
      page('two', [text('two-1')], { goTo: '#end' }),
      page('three', [text('three-1')]),
    )
    expect(directions(form)).toEqual([['1: A → 2', '1: B → 3', 'others → end'], ['others → end'], []])
  })

  test('without others, they are not told anything', () => {
    const showIf = { question: 'zero-1', answers: ['a'] }
    const all = ['2: A → 3', '2: B → 4']
    expect(directions(formOf(...twoWays({ required: true })))[1]).toEqual(all)
    // Who does not have to answer the page does not arrive at its end.
    expect(directions(formOf(...twoWays({ required: true }, { showIf })))[1]).toEqual(all)
    expect(directions(formOf(...twoWays({ required: true, showIf })))[1]).toEqual([...all, 'others → end'])
    expect(directions(formOf(...twoWays({})))[1]).toEqual([...all, 'others → end'])
  })

  test('a page without questions is called by its title', () => {
    const { pages } = formOf(
      page('one', [text('name')]),
      page('two', [], { blocks: [{ id: 'note', description: 'Only to read it', questions: [] }] }),
      page('three', [text('bye')]),
    )
    expect(pages.map((each) => place(stopAfter(pages, each)))).toEqual(['two', 2, 'end'])
  })
})
