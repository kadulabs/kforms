import { describe, expect, test } from 'vitest'
import {
  type Answers,
  type Compared,
  compareGroups,
  compareKinds,
  compareNumbers,
  type Form,
  gatherAnswers,
  groupsBy,
  makesGroups,
  newForm,
  type Question,
} from '../src/index.ts'

const formOf = (...questions: Question[]): Form => {
  const form = newForm('Encuesta')
  form.pages[0]!.blocks[0]!.questions = questions
  return form
}
const named = (...ids: string[]) => ids.map((id) => ({ id, label: id.toUpperCase() }))
const faculty: Question = { id: 'faculty', type: 'choice', label: 'Facultad', options: named('law', 'arts') }
const law = { faculty: { option: 'law' } }
const arts = { faculty: { option: 'arts' } }

/** What is said of a question by each group of another one, that is the first one of the form. */
function compare(by: Question, question: Question, ...all: Answers[]): Compared | undefined {
  const given = all.map((answers) => ({ version: 1, answers }))
  const [making, asked] = gatherAnswers(new Map([[1, formOf(by, question)]]), given)
  return compareGroups(asked!, groupsBy(making!, given))
}

describe('what each group says', () => {
  test('the options that it has chosen, in the order of the form', () => {
    const shift: Question = { id: 'shift', type: 'choice', label: 'Turno', options: named('am', 'pm') }
    expect(
      compare(
        faculty,
        shift,
        { ...arts, shift: { option: 'pm' } },
        { ...law, shift: { option: 'am' } },
        { ...law, shift: { option: 'pm' } },
        law,
      ),
    ).toEqual({
      options: named('am', 'pm'),
      groups: [
        { id: 'law', label: 'LAW', count: 2, counts: [1, 1] },
        { id: 'arts', label: 'ARTS', count: 1, counts: [0, 1] },
      ],
    })
  })

  test('the average of a rating, the index of a recommendation, and the sum of some numbers', () => {
    const rating: Question = { id: 'mark', type: 'rating', label: 'Nota', levels: 3 }
    expect(compare(faculty, rating, { ...law, mark: 3 }, { ...law, mark: 2 }, { ...arts, mark: 1 })).toEqual({
      options: ['1', '2', '3'].map((id) => ({ id, label: id })),
      groups: [
        { id: 'law', label: 'LAW', count: 2, counts: [0, 1, 1], average: 2.5 },
        { id: 'arts', label: 'ARTS', count: 1, counts: [1, 0, 0], average: 1 },
      ],
    })
    const nps: Question = { id: 'nps', type: 'nps', label: '¿Lo recomiendas?' }
    expect(compare(faculty, nps, { ...law, nps: 10 }, { ...law, nps: 9 }, { ...law, nps: 3 })).toMatchObject({
      groups: [{ counts: [1, 0, 2], score: 33 }],
    })
    const cost: Question = { id: 'cost', type: 'number', label: 'Importe', decimals: 2, unit: '€' }
    expect(
      compare(faculty, cost, { ...law, cost: 0.1 }, { ...law, cost: 0.2 }, { ...arts, cost: 7 }),
    ).toEqual({
      options: [],
      groups: [
        { id: 'law', label: 'LAW', count: 2, counts: [], average: 0.15, total: 0.3 },
        { id: 'arts', label: 'ARTS', count: 1, counts: [], average: 7, total: 7 },
      ],
    })
  })

  test('a scale with many levels goes two by two, without leaving any out', () => {
    const rating: Question = { id: 'mark', type: 'rating', label: 'Nota', levels: 9 }
    const compared = compare(faculty, rating, { ...law, mark: 9 }, { ...law, mark: 2 }, { ...law, mark: 1 })!
    expect(compared.options.map(({ label }) => label)).toEqual(['1–2', '3–4', '5–6', '7–8', '9'])
    expect(compared.groups[0]!.counts).toEqual([2, 0, 0, 0, 1])
  })

  test('who has not answered what makes the groups is another one, at the end', () => {
    const more: Question = { id: 'more', type: 'yes-no', label: '¿Más?' }
    expect(compare(faculty, more, { more: true }, { ...arts, more: false })!.groups).toEqual([
      { id: 'arts', label: 'ARTS', count: 1, counts: [0, 1] },
      { id: '', label: '', isSilent: true, count: 1, counts: [1, 0] },
    ])
  })

  test('who has chosen several options is in the group of each one', () => {
    const days: Question = { id: 'days', type: 'choices', label: 'Días', options: named('mon', 'tue') }
    const more: Question = { id: 'more', type: 'yes-no', label: '¿Más?' }
    const both = { days: [{ option: 'mon' }, { option: 'tue' }], more: true }
    expect(compare(days, more, both, { days: [{ option: 'tue' }], more: false })!.groups).toEqual([
      { id: 'mon', label: 'MON', count: 1, counts: [1, 0] },
      { id: 'tue', label: 'TUE', count: 2, counts: [1, 1] },
    ])
  })

  test('of too many options, the ones that are chosen the most, and the rest together if it can be', () => {
    const ids = Array.from({ length: 10 }, (_, index) => `o${index}`)
    const city: Question = { id: 'city', type: 'choice', label: 'Ciudad', options: named(...ids) }
    // The first two are chosen once, and the others twice.
    const chosen = ids.flatMap((id, index) => (index < 2 ? [id] : [id, id]))
    const one = compare(faculty, city, ...chosen.map((option) => ({ ...law, city: { option } })))!
    expect(one.options.map(({ id }) => id)).toEqual([...ids.slice(2, 9), ''])
    expect(one.groups[0]).toMatchObject({ count: 18, counts: [2, 2, 2, 2, 2, 2, 2, 4] })
    expect(one.hidden).toBeUndefined()

    const several = { ...city, type: 'choices' } as Question
    const many = compare(faculty, several, ...chosen.map((option) => ({ ...law, city: [{ option }] })))!
    expect(many).toMatchObject({ isSeveral: true, hidden: 2 })
    expect(many.options.map(({ id }) => id)).toEqual(ids.slice(2))
  })

  test('of too many groups, the ones with fewer people go together', () => {
    const ids = Array.from({ length: 40 }, (_, index) => `g${index}`)
    const degree: Question = { id: 'degree', type: 'choice', label: 'Grado', options: named(...ids) }
    const more: Question = { id: 'more', type: 'yes-no', label: '¿Más?' }
    const all = ids.map((option) => ({ degree: { option }, more: true }))
    const { groups } = compare(degree, more, ...all, { degree: { option: 'g39' }, more: true })!
    expect(groups).toHaveLength(30)
    expect(groups.at(-2)).toMatchObject({ id: 'g39', count: 2 })
    expect(groups.at(-1)).toEqual({ id: '.', label: '', count: 11, counts: [11, 0] })
  })

  test('nothing of what is only read one by one, nor if nobody has answered', () => {
    expect(compare(faculty, { id: 'why', type: 'text', label: '¿Por qué?' }, { ...law, why: 'Sí' })).toBe(
      undefined,
    )
    const accept: Question = { id: 'ok', type: 'consent', label: 'Acepto', text: 'Lo acepto' }
    expect(compare(faculty, accept, { ...law, ok: true })).toBe(undefined)
    expect(compare(faculty, { id: 'more', type: 'yes-no', label: '¿Más?' }, law)).toBe(undefined)
  })
})

describe('what makes the groups', () => {
  test('a question with a few answers', () => {
    const all = ['choice', 'nps', 'choices', 'consent', 'yes-no', 'text', 'rating', 'number', 'date']
    const some = all.filter((type) => makesGroups({ id: 'a', type, label: 'A', options: [] } as never))
    expect(some).toEqual(['choice', 'choices', 'yes-no', 'rating'])
  })

  test('an option that is gone still is one, if somebody chose it', () => {
    const before = { ...faculty, options: named('law', 'arts', 'sea') }
    const given = [
      { version: 2, answers: law },
      { version: 1, answers: { faculty: { option: 'sea' } } },
    ]
    const versions = new Map([
      [2, formOf(faculty)],
      [1, formOf(before)],
    ])
    const [making] = gatherAnswers(versions, given)
    expect(groupsBy(making!, given)).toEqual([
      { id: 'law', label: 'LAW', has: new Set([given[0]]) },
      { id: 'sea', label: 'SEA', isGone: true, has: new Set([given[1]]) },
    ])
  })
})

describe('what is not answered', () => {
  const groups = [
    { id: 'law', label: 'LAW', has: new Set(['a', 'b']) },
    { id: 'arts', label: 'ARTS', has: new Set(['c']) },
  ]

  test('in which state some requests are', () => {
    const states = [
      { id: 'sent', label: 'Recibida', count: 2 },
      { id: 'accepted', label: 'Aceptada', count: 1 },
    ]
    const given = [
      { from: 'a', option: 'sent' },
      { from: 'b', option: 'accepted' },
      { from: 'c', option: 'sent' },
    ]
    expect(compareKinds(given, groups, states).groups.map(({ counts }) => counts)).toEqual([
      [1, 1],
      [1, 0],
    ])
  })

  test('the average of something, only of the groups that have it', () => {
    const given = [
      { from: 'a', value: 2 },
      { from: 'b', value: 5 },
    ]
    expect(compareNumbers(given, groups)).toEqual({
      options: [],
      groups: [{ id: 'law', label: 'LAW', count: 2, counts: [], average: 3.5 }],
    })
  })
})
