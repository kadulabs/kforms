import { describe, expect, it } from 'vitest'
import {
  canBePublished,
  formOfResults,
  newQuestion,
  type QuestionTypeName,
  questionTypes,
  readForm,
  safeSummaryOf,
  type Summary,
} from '../src/index.ts'
import { type Amount, hideFew } from '../src/safe-summary.ts'

type SummaryOf<Kind extends Summary['kind']> = Extract<Summary, { kind: Kind }>
const total = (counts: number[]) => counts.reduce((sum, count) => sum + count, 0)
const options = (counts: number[], isSeveral = false): SummaryOf<'options'> => ({
  kind: 'options',
  isSeveral,
  options: counts.map((count, index) => ({ id: `${index}`, label: `${index}`, count })),
})
const levels = (counts: number[], first = 1) =>
  counts.map((count, index) => ({ level: first + index, count }))
const rating = (counts: number[]): SummaryOf<'levels'> => ({
  kind: 'levels',
  average: total(counts.map((count, index) => count * (index + 1))) / total(counts),
  levels: levels(counts),
})

/** Whether what is seen could be this one, for who knows what the words mean and how many people there are. */
const couldBe = (counts: number[], seen: Amount[]) => {
  const smallest = Math.min(...seen.filter((amount) => typeof amount === 'number'))
  return seen.every((amount, index) => {
    const count = counts[index]!
    return amount === 'few'
      ? count < 3
      : amount === 'kept'
        ? count >= 3 && count <= smallest
        : count === amount
  })
}

describe('hiding the amounts of a few people', () => {
  it.each<[string, number[], Amount[]]>([
    ['says all of them if they are enough', [3, 9, 4], [3, 9, 4]],
    ['hides one and two, and another one, that could not be there otherwise', [1, 9, 4], ['few', 9, 'kept']],
    ['hides nobody in the same way as one or two', [0, 1, 9, 4], ['few', 'few', 9, 4]],
    ['hides another one if all of them were two', [2, 2, 9, 4], ['few', 'few', 9, 'kept']],
    ['does not hide another one because nobody has chosen some of them', [0, 0, 9, 4], ['few', 'few', 9, 4]],
    ['does not say that all have chosen the same one', [0, 0, 9], ['few', 'few', 'kept']],
    ['nor that almost all', [1, 0, 8], ['few', 'few', 'kept']],
    ['hides two more if one is not enough', [2, 3, 3], ['few', 'kept', 'kept']],
    ['hides all if there is nothing else', [1, 8], ['few', 'kept']],
    ['says nothing if there are two in each one', [2, 2, 2], ['kept', 'kept', 'kept']],
  ])('%s', (_name, counts, safe) => expect(hideFew(counts)).toEqual(safe))

  // All the ways in which some people can be divided.
  const ways = (people: number, size: number): number[][] =>
    size === 1
      ? [[people]]
      : Array.from({ length: people + 1 }, (_, count) => count).flatMap((count) =>
          ways(people - count, size - 1).map((rest) => [count, ...rest]),
        )
  it.each([2, 3, 4])(
    'lets nobody find out what one or two people have given, or all of them, of %i',
    (size) => {
      for (let people = 5; people <= 14; people++) {
        const all = ways(people, size)
        const allSeen = new Set(all.map((counts) => JSON.stringify(hideFew(counts))))
        for (const seen of allSeen) {
          const possible = all.filter((counts) => couldBe(counts, JSON.parse(seen) as Amount[]))
          // With two in each one, what is seen is not what it is.
          expect(possible.length > 0 || people === 2 * size, `${people}: ${seen}`).toBe(true)
          for (let index = 0; index < size; index++) {
            const [only, ...others] = new Set(possible.map((counts) => counts[index]!))
            const isFound = others.length === 0 && [1, 2, people].includes(only!)
            expect(isFound, `${people}: ${seen}`).toBe(false)
          }
        }
      }
    },
  )
})

const optionsTold = (summary: SummaryOf<'options'>) => {
  const safe = safeSummaryOf(summary, 14)
  return safe?.kind === 'options' && safe.options.map(({ count }) => count)
}
const recommendation = (all: number[], [detractors, passives, promoters]: [number, number, number]) =>
  safeSummaryOf(
    { kind: 'recommendation', score: 10, detractors, passives, promoters, levels: levels(all, 0) },
    total(all),
  )
const order = (...averages: number[]): Summary => ({
  kind: 'order',
  last: 3,
  options: averages.map((average) => ({ id: `${average}`, label: '', count: 6, average })),
})
const numbers = (...counts: number[]): Summary => ({
  kind: 'numbers',
  average: 7.25,
  median: 7,
  min: 1,
  max: 98,
  groups: counts.map((count, index) => ({ from: index * 5, to: index * 5 + 4, count })),
})

describe('what can be told of the answers to a question', () => {
  it('is nothing if they are fewer than five', () => {
    expect(safeSummaryOf(options([4]), 4)).toBeUndefined()
    expect(safeSummaryOf(options([3, 3]), 6)).toEqual(options([3, 3]))
  })

  it('hides less where each person can choose several', () => {
    expect(optionsTold(options([9, 4, 1]))).toEqual([9, 'kept', 'few'])
    expect(optionsTold(options([9, 4, 1], true))).toEqual([9, 4, 'few'])
  })

  it('does not say either which ones almost everybody has chosen, if each person can choose several', () =>
    expect(optionsTold(options([14, 13, 12, 11, 2], true))).toEqual(['kept', 'kept', 'kept', 11, 'few']))

  it('only has the average of a rating if nothing can be calculated with it', () => {
    expect(safeSummaryOf(rating([3, 3, 4]), 10)).toMatchObject({ average: 2.1 })
    expect(safeSummaryOf(rating([1, 6, 9]), 16)).not.toHaveProperty('average')
    expect(safeSummaryOf(rating([1, 60, 90]), 151)).toMatchObject({ average: 2.6 })
    // All have given the same one.
    expect(safeSummaryOf(rating([0, 0, 200]), 200)).not.toHaveProperty('average')
  })

  it('has the mark of a recommendation if all of its groups can be told', () => {
    expect(recommendation([0, 0, 0, 0, 0, 3, 3, 4, 4, 5, 5], [6, 8, 10])).toMatchObject({
      score: 10,
      detractors: 6,
      levels: [{ count: 'few' }, {}, {}, {}, {}, { count: 3 }, { count: 3 }, { count: 4 }, {}, {}, {}],
    })
    const hidden = recommendation([0, 0, 0, 0, 0, 0, 1, 4, 4, 5, 5], [1, 8, 10])
    expect(hidden).toMatchObject({
      detractors: 'few',
      passives: 'kept',
      promoters: 10,
      levels: [
        {},
        {},
        {},
        {},
        {},
        {},
        { count: 'few' },
        { count: 'kept' },
        { count: 'kept' },
        { count: 5 },
        {},
      ],
    })
    expect(hidden).not.toHaveProperty('score')
  })

  it('has the place of each option, unless all have put one in the same place', () => {
    expect(safeSummaryOf(order(1.3333, 2, 2.6667), 6)).toEqual({
      kind: 'order',
      last: 3,
      options: [
        { id: '1.3333', label: '', average: 1.3 },
        { id: '2', label: '', average: 2 },
        { id: '2.6667', label: '', average: 2.7 },
      ],
    })
    expect(safeSummaryOf(order(1, 2.5), 6)).toMatchObject({
      options: [{ id: '1', label: '' }, { label: '' }],
    })
    expect(JSON.stringify(safeSummaryOf(order(1, 2.5), 6))).not.toContain('average')
  })

  it('hides in each row what could be found out in it', () => {
    const rows: Summary = {
      kind: 'rows',
      options: [
        { id: 'a', label: 'A', count: 7 },
        { id: 'b', label: 'B', count: 6 },
      ],
      rows: [
        { id: '1', label: 'One', count: 6, counts: [3, 3] },
        { id: '2', label: 'Two', count: 5, counts: [4, 1] },
        { id: '3', label: 'Three', count: 2, counts: [0, 2] },
      ],
    }
    expect(safeSummaryOf(rows, 6)).toEqual({
      kind: 'rows',
      // How many times each one has been chosen, in all the rows, would say what is hidden in one.
      options: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      rows: [
        { id: '1', label: 'One', count: 6, counts: [3, 3] },
        { id: '2', label: 'Two', count: 5, counts: ['kept', 'few'] },
        { id: '3', label: 'Three', count: 'few', counts: ['few', 'few'] },
      ],
    })
  })

  it('never says the smallest number nor the biggest one, if they are of only a few people', () => {
    expect(safeSummaryOf(numbers(1, 2, 6, 0, 4, 1), 14)).toEqual({
      kind: 'numbers',
      median: 7,
      groups: [
        { to: 9, count: 3 },
        { from: 10, to: 14, count: 6 },
        { from: 15, to: 19, count: 'few' },
        { from: 20, count: 5 },
      ],
    })
    expect(safeSummaryOf(numbers(3, 4, 3), 10)).toMatchObject({ average: 7.25, groups: { length: 3 } })
    expect(safeSummaryOf(numbers(1, 1, 5), 7)).toEqual({ kind: 'numbers', median: 7, groups: [] })
    expect(safeSummaryOf(numbers(2, 1, 1, 1), 5)).toEqual({ kind: 'numbers', median: 7, groups: [] })
  })

  it('does not say the first day nor the last one', () => {
    const days: Summary = {
      kind: 'days',
      min: '2026-11-04',
      max: '2026-11-25',
      unit: 'week',
      groups: [
        { from: '2026-11-02', to: '2026-11-08', count: 1 },
        { from: '2026-11-09', to: '2026-11-15', count: 4 },
        { from: '2026-11-16', to: '2026-11-22', count: 4 },
        { from: '2026-11-23', to: '2026-11-29', count: 2 },
      ],
    }
    expect(safeSummaryOf(days, 11)).toEqual({
      kind: 'days',
      unit: 'week',
      groups: [
        { to: '2026-11-15', count: 5 },
        { from: '2026-11-16', count: 6 },
      ],
    })
  })

  it('does not say the first time nor the last one', () => {
    const times: Summary = {
      kind: 'times',
      min: '09:00',
      max: '12:00',
      groups: [
        { from: '09:00', to: '09:00', count: 1 },
        { from: '10:00', to: '10:00', count: 5 },
        { from: '11:00', to: '11:00', count: 2 },
        { from: '12:00', to: '12:00', count: 2 },
      ],
    }
    expect(safeSummaryOf(times, 10)).toEqual({
      kind: 'times',
      groups: [
        { to: '10:00', count: 6 },
        { from: '11:00', count: 4 },
      ],
    })
  })

  it('is nothing if it is what people have written, or files', () => {
    expect(safeSummaryOf({ kind: 'texts' }, 50)).toBeUndefined()
    expect(safeSummaryOf({ kind: 'files', files: 60, size: 1 }, 50)).toBeUndefined()
    const names = Object.keys(questionTypes) as QuestionTypeName[]
    expect(names.filter((name) => !canBePublished(newQuestion(name)))).toEqual([
      'text',
      'email',
      'phone',
      'web',
      'identity',
      'postcode',
      'iban',
      'file',
      'consent',
      'schedule',
      'table',
    ])
  })
})

describe('the form with which some results are seen', () => {
  const read = readForm({
    schemaVersion: 1,
    language: 'es',
    title: 'El comedor',
    description: 'Para el comité, que se reúne el lunes.',
    audience: 'Quien come allí',
    responsible: 'Servicio de Alumnado',
    contact: 'comedor@example.org',
    look: { theme: 'forest' },
    pages: [
      {
        id: 'p-food',
        title: 'La comida',
        description: 'Sin rodeos.',
        blocks: [
          {
            id: 'b-food',
            title: 'De siempre',
            questions: [
              { id: 'secret', type: 'text', label: '¿Quién cocina mal?' },
              {
                id: 'fruit',
                type: 'choice',
                label: '¿Más fruta?',
                help: 'La del postre',
                required: true,
                format: { label: [{ from: 1, to: 4, bold: true }], help: [{ from: 0, to: 2, bold: true }] },
                options: [
                  { id: 'yes', label: 'Sí', description: 'Cada día' },
                  { id: 'other', label: 'Otra cosa', asksWhich: true },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'p-why',
        title: 'Quejas',
        showIf: { question: 'fruit', answers: ['yes'] },
        blocks: [{ id: 'b-why', questions: [{ id: 'mark', type: 'rating', label: 'La sala', levels: 4 }] }],
      },
    ],
    translations: {},
  })

  it('has only what is published, and nothing of what is asked in the rest', () => {
    if (!('form' in read)) throw new Error(JSON.stringify(read))
    expect(formOfResults(read.form, ['fruit', 'gone'])).toEqual({
      schemaVersion: 1,
      language: 'es',
      title: 'El comedor',
      responsible: 'Servicio de Alumnado',
      contact: 'comedor@example.org',
      look: { theme: 'forest' },
      pages: [
        {
          id: 'p-food',
          title: 'La comida',
          blocks: [
            {
              id: 'b-food',
              questions: [
                {
                  id: 'fruit',
                  type: 'choice',
                  label: '¿Más fruta?',
                  format: { label: [{ from: 1, to: 4, bold: true }] },
                  options: [
                    { id: 'yes', label: 'Sí' },
                    { id: 'other', label: 'Otra cosa', asksWhich: true },
                  ],
                },
              ],
            },
          ],
        },
      ],
    })
  })
})
