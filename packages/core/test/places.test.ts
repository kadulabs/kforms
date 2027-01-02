import { describe, expect, test } from 'vitest'
import {
  checkAnswers,
  expectedOptions,
  expectingIn,
  type Form,
  newForm,
  newQuestion,
  placesIn,
  type Question,
  type QuestionTypeName,
  questionsOf,
  readForm,
  whyFull,
  withoutPlaces,
  withPlacesLeft,
  writeForm,
} from '../src/index.ts'

const ask = (type: QuestionTypeName, id: string, more: object = {}) =>
  ({ ...newQuestion(type), id, label: id, ...more }) as Question
/** Such as `clay:12 photo:0 talk`. */
const options = (written: string) =>
  written.split(' ').map((each) => {
    const [id = '', places] = each.split(':')
    return { id, label: id.toUpperCase(), ...(places !== undefined && { places: Number(places) }) }
  })

/** The workshops of an open day. */
function openDay(written = 'clay:12 photo:8 talk', workshop: object = {}): Form {
  const form = newForm('Jornada de puertas abiertas')
  const [page] = form.pages
  page!.title = 'Los talleres'
  page!.blocks[0]!.questions = [
    ask('choice', 'workshop', { required: true, options: options(written), ...workshop }),
    ask('choices', 'visits', { options: options('library:30 lab:5') }),
    ask('text', 'name'),
  ]
  return form
}
const problemsOf = (form: Form, answers: Record<string, unknown>) =>
  checkAnswers(form, answers).problems.map(({ question, code }) => `${question} ${code}`)

test('which options have only some places', () => {
  const form = openDay()
  expect(placesIn(questionsOf(form.pages))).toEqual({
    workshop: { clay: 12, photo: 8 },
    visits: { library: 30, lab: 5 },
  })
  expect(placesIn([ask('choice', 'one', { options: options('a b') }), ask('text', 'two')])).toEqual({})
})

/** Whether a file with that many is a form. */
const read = (places: unknown) => {
  const form = openDay()
  Object.assign((questionsOf(form.pages)[0] as { options: object[] }).options[0]!, { places })
  return 'form' in readForm(form)
}

describe('in a file', () => {
  test('there is one at least, and a limit for the rest', () => {
    for (const places of [1, 100_000]) expect(read(places)).toBe(true)
    for (const places of [0, -1, 2.5, 100_001, '12']) expect(read(places)).toBe(false)
  })

  test('they are written and read as they are', () => {
    const form = openDay()
    expect(readForm(JSON.parse(writeForm(form)))).toEqual({ form })
  })
})

describe('with what is left', () => {
  const left = { workshop: { clay: 1, photo: 0 }, visits: { library: 0, lab: 2 } }
  const form = withPlacesLeft(openDay(), left)

  test('each option says how many people still can choose it', () => {
    expect(placesIn(questionsOf(form.pages))).toEqual(left)
  })

  test('the one that is full cannot be chosen', () => {
    expect(problemsOf(form, { workshop: { option: 'clay' } })).toEqual([])
    expect(problemsOf(form, { workshop: { option: 'talk' } })).toEqual([])
    expect(problemsOf(form, { workshop: { option: 'photo' } })).toEqual(['workshop full'])
    expect(
      problemsOf(form, { workshop: { option: 'clay' }, visits: [{ option: 'lab' }, { option: 'library' }] }),
    ).toEqual(['visits full'])
  })

  test('what has no limit any more loses it', () => {
    expect(placesIn(questionsOf(withPlacesLeft(openDay(), { visits: { lab: 3 } }).pages))).toEqual({
      visits: { lab: 3 },
    })
  })

  test('for the unit there is no limit', () => {
    expect(placesIn(questionsOf(withoutPlaces(form).pages))).toEqual({})
    expect(problemsOf(withoutPlaces(form), { workshop: { option: 'photo' } })).toEqual([])
  })
})

describe('nobody can send it any more', () => {
  const full = 'clay:0 photo:0'

  test('if nothing is left in something that everybody has to choose', () => {
    expect(whyFull(openDay(full))).toBe('full')
    expect(whyFull(openDay('clay:0 photo:1'))).toBeUndefined()
    expect(whyFull(openDay('clay:0 talk'))).toBeUndefined()
  })

  test('not if it can be left blank, or if it is only asked sometimes', () => {
    const showIf = { question: 'name', answered: true }
    expect(whyFull(openDay(full, { required: false }))).toBeUndefined()
    expect(whyFull(openDay(full, { required: false, requiredIf: showIf }))).toBeUndefined()
    expect(whyFull(openDay(full, { showIf }))).toBeUndefined()
  })

  test('not if it has no options yet', () => {
    expect(whyFull(openDay(full, { options: [] }))).toBeUndefined()
  })

  test('if the pages depend on the answers, only the first one is for everybody', () => {
    const form = openDay('clay:1')
    const [page] = form.pages
    const later = (written: string, id: string) => ({
      ...page!,
      id,
      blocks: [
        { id: `${id}-block`, questions: [ask('choice', id, { required: true, options: options(written) })] },
      ],
    })
    const two = { ...form, pages: [page!, later('a:0', 'second')] }
    expect(whyFull(two)).toBe('full')
    const jumping = {
      ...two,
      pages: [...two.pages, { ...later('b:1', 'third'), showIf: { question: 'name', answered: true } }],
    }
    expect(whyFull(jumping)).toBeUndefined()
  })
})

const groups = (expected?: 'any' | 'once', more: object[] = []) =>
  openDay('a b c', { options: [...options('a b c'), ...more], ...(expected && { expected }) })
const others = [
  { id: 'which', label: 'Otro', asksWhich: true },
  { id: 'none', label: 'Ninguno', above: 'none' },
]
const idsOf = (form: Form) => expectingIn(questionsOf(form.pages)).map(({ id }) => id)
/** With only the first one still to arrive, or none. */
const left = (a: number) => ({ workshop: { a, b: 0, c: 0 } })

describe('one is awaited for each option', () => {
  test('which questions say of what each submission is', () => {
    expect(idsOf(groups())).toEqual([])
    expect(idsOf(groups('any'))).toEqual(['workshop'])
    expect(idsOf(openDay('a', { expected: 'once', options: others }))).toEqual([])
  })

  test('of «other» and «none of the above» nothing is awaited', () => {
    const [question] = expectingIn(questionsOf(groups('any', others).pages))
    expect(expectedOptions(question!).map(({ id }) => id)).toEqual(['a', 'b', 'c'])
  })

  test('only once, each one has one place, whatever it says', () => {
    expect(placesIn(questionsOf(groups('any').pages))).not.toHaveProperty('workshop')
    const form = openDay('a:20 b', { expected: 'once', options: [...options('a:20 b'), ...others] })
    expect(placesIn(questionsOf(form.pages))).toMatchObject({ workshop: { a: 1, b: 1 } })
  })

  test('who answers only knows which ones have arrived', () => {
    const form = withPlacesLeft(groups('once'), { workshop: { a: 1, b: 0, c: 1 } })
    const [question] = expectingIn(questionsOf(form.pages))
    expect(question!.options).toEqual([
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B', places: 0 },
      { id: 'c', label: 'C' },
    ])
    expect(problemsOf(form, { workshop: { option: 'a' } })).toEqual([])
    expect(problemsOf(form, { workshop: { option: 'b' } })).toEqual(['workshop full'])
  })

  test('with all of them, it is complete', () => {
    expect(whyFull(withPlacesLeft(groups('once'), left(0)))).toBe('complete')
    expect(whyFull(withPlacesLeft(groups('once'), left(1)))).toBeUndefined()
  })
})
