import { describe, expect, test } from 'vitest'
import {
  change,
  checkAnswers,
  compareForms,
  duplicate,
  type Form,
  newForm,
  newQuestion,
  offeredFor,
  type Question,
  type QuestionTypeName,
  questionsOf,
  readForm,
  reviewForm,
  scoreOf,
  seenWith,
} from '../src/index.ts'

const ask = (type: QuestionTypeName, id: string, more: object = {}) =>
  ({ ...newQuestion(type), id, label: id, ...more }) as Question
/** Such as `c1 n:north s:south both:north,south`. */
const options = (written: string) =>
  written.split(' ').map((each) => {
    const [id = '', only] = each.split(':')
    return {
      id,
      label: id.toUpperCase(),
      ...(only !== undefined && { onlyWith: only.split(',').filter(Boolean) }),
    }
  })

const offered = 'lab:north hall:south,east desk:north,south'
/** The buildings of a campus. In the west there is none. */
function booking(written = offered, building: object = {}, campus: object = {}): Form {
  const form = newForm('Una sala')
  const [page] = form.pages
  page!.title = 'La sala'
  page!.blocks[0]!.questions = [
    ask('choice', 'campus', { options: options('north south east west'), ...campus }),
    ask('choice', 'building', { options: options(written), optionsBy: 'campus', ...building }),
    ask('text', 'floor', { showIf: { question: 'building', answers: ['desk'] } }),
  ]
  return form
}
const pick = (id: string) => ({ option: id })

const seen = (form: Form, values: Record<string, unknown>) =>
  questionsOf(seenWith(form, values).pages).map((question) =>
    question.id === 'building' && 'options' in question
      ? `building ${question.options.map(({ id }) => id).join(' ')}`
      : question.id,
  )
const problemsOf = (form: Form, values: Record<string, unknown>) =>
  checkAnswers(form, values).problems.map(({ question, code, limit }) =>
    [question, code, limit].filter((each) => each !== undefined).join(' '),
  )
const mistakesOf = (form: Form) => reviewForm(form).map(({ path, code }) => `${path} ${code}`)
const place = 'pages[0].blocks[0].questions[1]'
const differences = (one: Form, other: Form) =>
  compareForms(one, other).changed.flatMap(({ different }) => different)

const edited = (form: Form, kept: string) =>
  questionsOf(change(form, 'campus', { options: options(kept) }).pages)[1]
const groups = (form: Form) =>
  offeredFor(form.pages, questionsOf(form.pages)[1] as never).map(({ needed, options: some }) => [
    needed ? `${needed.number} ${needed.answers!.map(({ id }) => id).join(' ')}` : '',
    some.map(({ id }) => id).join(' '),
  ])

describe('the options that depend on another answer', () => {
  test('are the ones of that answer', () => {
    expect(mistakesOf(booking())).toEqual([])
    const form = booking()
    expect(readForm(form)).toEqual({ form })
    expect(seen(form, { campus: pick('north') })).toEqual(['campus', 'building lab desk'])
    expect(seen(form, { campus: pick('south') })).toEqual(['campus', 'building hall desk'])
    expect(seen(form, { campus: pick('east') })).toEqual(['campus', 'building hall'])
  })

  test('without any, the question is not there, also if it is required', () => {
    const form = booking(offered, { required: true })
    expect(seen(form, { campus: pick('west') })).toEqual(['campus'])
    expect(problemsOf(form, { campus: pick('west') })).toEqual([])
    expect(problemsOf(form, { campus: pick('east') })).toEqual(['building missing'])
  })

  test('before the other one is answered, it is not there either', () => {
    expect(seen(booking(), {})).toEqual(['campus'])
    expect(problemsOf(booking(offered, { required: true }), {})).toEqual([])
  })

  test('the ones that do not say with which answer are always there', () => {
    const form = booking(`online ${offered}`)
    expect(seen(form, {})).toEqual(['campus', 'building online'])
    expect(seen(form, { campus: pick('east') })).toEqual(['campus', 'building online hall'])
  })

  test('«none of the above» alone is not a question', () => {
    const form = booking()
    const building = questionsOf(form.pages)[1]!
    if ('options' in building) building.options.push({ id: 'none', label: 'Ninguno', above: 'none' } as never)
    expect(seen(form, { campus: pick('west') })).toEqual(['campus'])
    expect(seen(form, { campus: pick('east') })).toEqual(['campus', 'building hall none'])
  })

  test('another one cannot be sent', () => {
    expect(problemsOf(booking(), { campus: pick('north'), building: pick('lab') })).toEqual([])
    expect(problemsOf(booking(), { campus: pick('north'), building: pick('hall') })).toEqual([
      'building not-an-option',
    ])
  })

  test('what depends on one of them does it only if it can be chosen', () => {
    expect(seen(booking(), { campus: pick('south'), building: pick('desk') })).toContain('floor')
    expect(seen(booking(), { campus: pick('east'), building: pick('desk') })).not.toContain('floor')
  })

  test('with several answers, the ones of any of them', () => {
    const form = booking()
    const [campus] = questionsOf(form.pages)
    Object.assign(campus!, { type: 'choices' })
    expect(mistakesOf(form)).toEqual([])
    expect(seen(form, { campus: [pick('north'), pick('east')] })).toEqual([
      'campus',
      'building lab hall desk',
    ])
    expect(seen(form, { campus: [pick('west')] })).toEqual(['campus'])
  })

  test('more than there are cannot be asked for', () => {
    const form = booking(offered, { type: 'choices', minChoices: 2 })
    expect(mistakesOf(form)).toEqual([])
    const withHall = { building: [pick('hall')] }
    expect(problemsOf(form, { campus: pick('south'), ...withHall })).toEqual(['building too-few 2'])
    expect(problemsOf(form, { campus: pick('east'), ...withHall })).toEqual([])
  })

  test('also of a question of yes or no, or of a scale', () => {
    const form = booking('lab:yes hall:no')
    form.pages[0]!.blocks[0]!.questions.length = 2
    form.pages[0]!.blocks[0]!.questions[0] = ask('yes-no', 'campus')
    expect(mistakesOf(form)).toEqual([])
    expect(seen(form, { campus: false })).toEqual(['campus', 'building hall'])
    form.pages[0]!.blocks[0]!.questions[0] = ask('rating', 'campus')
    expect(mistakesOf(form)).toEqual(
      [0, 1].map((index) => `${place}.options[${index}].onlyWith unknown-answer`),
    )
  })

  test('with points, the right one is among the ones that there are', () => {
    const form = booking(offered, { type: 'choices', points: 2, answerKey: { right: ['lab', 'hall'] } })
    form.quiz = true
    const scoreWith = (campus: string, ...building: string[]) =>
      scoreOf(form, { campus: pick(campus), building: building.map(pick) })
    expect(scoreWith('north', 'lab')).toMatchObject({ points: 2, of: 2 })
    expect(scoreWith('south', 'desk')).toMatchObject({ points: 0, of: 2 })
    Object.assign(questionsOf(form.pages)[1]!, { answerKey: { right: ['lab'] } })
    expect(scoreWith('south', 'desk')).toMatchObject({ points: 0, of: 2 })
  })
})

describe('what cannot be published', () => {
  test.each([
    ['another question that is not there', { optionsBy: 'other' }, {}, ['.optionsBy no-source']],
    ['one without answers to choose from', {}, { type: 'text' }, ['.optionsBy source-of-other-type']],
  ])('%s', (_, building, campus, mistakes) => {
    const form = booking(offered, building, campus)
    if ('type' in campus) form.pages[0]!.blocks[0]!.questions[0] = ask('text', 'campus')
    expect(mistakesOf(form)).toEqual(mistakes.map((each) => `${place}${each}`))
  })

  test('a question of after', () => {
    const form = booking()
    form.pages[0]!.blocks[0]!.questions.reverse()
    expect(mistakesOf(form)).toContain(`${place}.optionsBy source-not-before`)
  })

  test('an option that nobody can choose, or that is of an answer that there is not', () => {
    expect(mistakesOf(booking('lab:north hall: desk:moon'))).toEqual([
      `${place}.options[1].onlyWith never-offered`,
      `${place}.options[2].onlyWith unknown-answer`,
    ])
  })
})

describe('when it is edited', () => {
  test('an answer that is removed is not asked for any more', () => {
    expect(edited(booking(), 'north south west')).toMatchObject({
      options: options('lab:north hall:south desk:north,south'),
    })
    // That way nobody offers it always without wanting to.
    expect(edited(booking(), 'south east west')).toMatchObject({
      options: options('lab: hall:south,east desk:south'),
    })
  })

  test('a copy of the page depends on its own question', () => {
    const form = booking()
    const copy = duplicate(form, form.pages[0]!.id)
    const [campus, building] = questionsOf([copy.pages[1]!])
    expect(campus!.id).not.toBe('campus')
    expect(building).toMatchObject({ optionsBy: campus!.id })
    const alone = questionsOf(duplicate(form, 'building').pages)[2]
    expect(alone).toMatchObject({ optionsBy: 'campus' })
    expect(mistakesOf(copy)).toEqual([])
  })

  test('what changes is when they are offered, and not what they say', () => {
    expect(differences(booking(), booking('lab:south hall:south,east desk:north,south'))).toEqual(['offered'])
    expect(differences(booking('lab hall desk', { optionsBy: undefined }), booking('lab hall desk'))).toEqual(
      ['offered'],
    )
    expect(differences(booking(), booking('hall:south,east lab:north desk:north,south'))).toEqual(['options'])
  })
})

describe('on paper', () => {
  test('they are together by the answer with which they can be chosen', () => {
    expect(groups(booking('lab:north online hall:south,east shed:north tower:east,south'))).toEqual([
      ['', 'online'],
      ['1 north', 'lab shed'],
      ['1 south east', 'hall tower'],
    ])
  })

  test('«other» goes below all of them', () => {
    const form = booking('lab:north hall:south')
    const building = questionsOf(form.pages)[1]!
    if ('options' in building)
      building.options.unshift({ id: 'other', label: 'Otro', asksWhich: true } as never)
    expect(groups(form)).toEqual([
      ['1 north', 'lab'],
      ['1 south', 'hall'],
      ['', 'other'],
    ])
  })

  test('without depending on anything, all of them are together', () => {
    expect(groups(booking('lab hall desk', { optionsBy: undefined }))).toEqual([['', 'lab hall desk']])
  })
})
