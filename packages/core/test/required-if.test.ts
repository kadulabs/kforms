import { describe, expect, test } from 'vitest'
import {
  change,
  checkAnswers,
  compareForms,
  type Condition,
  duplicate,
  type Form,
  newForm,
  newQuestion,
  type Question,
  type QuestionTypeName,
  questionsOf,
  readForm,
  reviewForm,
  seenWith,
} from '../src/index.ts'

const ask = (type: QuestionTypeName, id: string, more: object = {}) =>
  ({ ...newQuestion(type), id, label: id, ...more }) as Question

/** Who flies has to say why, and who does not leave a mail, a phone. */
function trip(more: object = {}): Form {
  const form = newForm('Un viaje')
  const [page] = form.pages
  page!.title = 'El viaje'
  page!.blocks[0]!.questions = [
    ask('yes-no', 'flies'),
    ask('number', 'cost'),
    ask('text', 'why', { requiredIf: { question: 'flies', answers: ['yes'] }, ...more }),
  ]
  return form
}
const problemsOf = (form: Form, values: Record<string, unknown>) => {
  const checked = checkAnswers(form, values)
  return 'problems' in checked ? checked.problems.map(({ question, code }) => `${question} ${code}`) : []
}
const mistakesOf = (form: Form) => reviewForm(form).map(({ path, code }) => `${path} ${code}`)
const place = 'pages[0].blocks[0].questions[2].requiredIf'
const withCondition = (requiredIf: unknown) => trip({ requiredIf })

const isRequired = (values: Record<string, unknown>) =>
  questionsOf(seenWith(trip(), values).pages).at(-1)!.required === true

const read = (value: object) => {
  const result = readForm(value)
  return 'mistakes' in result ? result.mistakes.map(({ path, code }) => `${path} ${code}`) : []
}

const ofOptions = (): Form => {
  const form = trip({ requiredIf: { question: 'how', answers: ['bus', 'car'] } })
  form.pages[0]!.blocks[0]!.questions[1] = ask('choice', 'how', {
    options: ['bus', 'car', 'train'].map((id) => ({ id, label: id })),
  })
  return form
}

const last = (form: Form, page = 0) => questionsOf([form.pages[page]!]).at(-1)!

const differences = (one: object, other: object) =>
  compareForms(trip(one), trip(other)).changed.flatMap(({ different }) => different)

describe('a question that has to be answered with some answers', () => {
  test('only with them', () => {
    expect(mistakesOf(trip())).toEqual([])
    const form = trip()
    expect(readForm(form)).toEqual({ form })
    expect(problemsOf(trip(), { flies: true })).toEqual(['why missing'])
    expect(problemsOf(trip(), { flies: true, why: 'Es una isla' })).toEqual([])
    expect(problemsOf(trip(), { flies: false })).toEqual([])
    expect(problemsOf(trip(), {})).toEqual([])
    // It can always be answered.
    expect(problemsOf(trip(), { flies: false, why: 'No hace falta' })).toEqual([])
  })

  test('without the answer to another one: a mail or a phone', () => {
    const form = withCondition({ question: 'cost', answered: false })
    expect(problemsOf(form, {})).toEqual(['why missing'])
    expect(problemsOf(form, { cost: 20 })).toEqual([])
  })

  test('with several things', () => {
    const checks = [
      { question: 'flies', answers: ['yes'] },
      { question: 'cost', min: 300 },
    ]
    const [all, any] = [withCondition({ all: checks }), withCondition({ any: checks })]
    expect([all, any].map((form) => problemsOf(form, { flies: true, cost: 20 }))).toEqual([
      [],
      ['why missing'],
    ])
    expect(problemsOf(all, { flies: true, cost: 300 })).toEqual(['why missing'])
  })

  test('who sees the form is told as with any other', () => {
    expect([{}, { flies: false }, { flies: true }].map(isRequired)).toEqual([false, false, true])
  })

  test('if it does not appear, it does not matter', () => {
    const form = trip({ showIf: { question: 'cost', answered: true } })
    expect(problemsOf(form, { flies: true })).toEqual([])
    expect(problemsOf(form, { flies: true, cost: 3 })).toEqual(['why missing'])
  })

  test('in a table, all its rows', () => {
    const form = trip()
    const rows = ask('matrix', 'table', {
      rows: [
        { id: 'r1', label: 'Uno' },
        { id: 'r2', label: 'Dos' },
      ],
      options: [
        { id: 'aa', label: 'Mal' },
        { id: 'bb', label: 'Bien' },
      ],
      requiredIf: { question: 'flies', answers: ['yes'] },
    })
    form.pages[0]!.blocks[0]!.questions[2] = rows
    expect(problemsOf(form, { flies: false, table: { r1: 'aa' } })).toEqual([])
    expect(problemsOf(form, { flies: true, table: { r1: 'aa' } })).toEqual(['table missing-rows'])
  })
})

describe('when it is written', () => {
  test('if it is always required, the rest does not count', () => {
    const form = trip({ required: true, requiredIf: { question: 'gone', answered: true } })
    expect(mistakesOf(form)).toEqual([])
    expect(problemsOf(form, {})).toEqual(['why missing'])
  })

  test('what cannot be', () => {
    expect(mistakesOf(withCondition({ question: 'gone', answered: true }))).toEqual([`${place} no-source`])
    expect(mistakesOf(withCondition({ question: 'why', answered: true }))).toEqual([
      `${place} source-not-before`,
    ])
    expect(mistakesOf(withCondition({ question: 'flies', answers: [] }))).toEqual([`${place} no-answers`])
    expect(
      mistakesOf(
        withCondition({
          any: [
            { question: 'cost', answered: true },
            { question: 'flies', answers: ['perhaps'] },
          ],
        }),
      ),
    ).toEqual([`${place}.any[1] unknown-answer`])
  })

  test('a draft that is half done does not ask for anything', () => {
    for (const condition of [
      { question: 'flies', answers: [] },
      { question: 'gone', answered: false },
    ])
      expect(problemsOf(withCondition(condition), { flies: true })).toEqual([])
  })

  test('by hand, each mistake is said in its place', () => {
    expect(read(withCondition('flies'))).toEqual([`${place} wrong-value`])
    expect(read(withCondition({ question: 'cost', mim: 3 }))).toEqual([`${place}.mim unknown-property`])
    const form = trip()
    Object.assign(form.pages[0]!, { requiredIf: { question: 'flies', answers: ['yes'] } })
    expect(read(form)).toEqual(['pages[0].requiredIf unknown-property'])
  })
})

describe('when the form is changed', () => {
  test('an answer that goes away is not asked for', () => {
    const next = change(ofOptions(), 'how', { options: [{ id: 'bus', label: 'bus' }] })
    expect(last(next).requiredIf).toEqual<Condition>({ question: 'how', answers: ['bus'] })
  })

  test('in a copy of the page, it depends on the copy', () => {
    const copy = duplicate(ofOptions(), ofOptions().pages[0]!.id)
    const form = copy.pages.length > 1 ? copy : duplicate(copy, copy.pages[0]!.id)
    const [, how] = questionsOf([form.pages[1]!])
    expect(last(form, 1).requiredIf).toMatchObject({ question: how!.id })
    expect(how!.id).not.toBe('how')
  })

  test('it is told as what it is', () => {
    expect(differences({ requiredIf: undefined }, {})).toEqual(['required'])
    expect(differences({}, { requiredIf: { question: 'flies', answers: ['no'] } })).toEqual(['required'])
    expect(differences({}, { required: true })).toEqual(['required'])
    // It was already always required.
    expect(differences({ required: true, requiredIf: undefined }, { required: true })).toEqual([])
  })
})
