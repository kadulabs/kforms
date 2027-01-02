import { describe, expect, test } from 'vitest'
import {
  checkAnswers,
  type Form,
  isFull,
  newForm,
  newQuestion,
  placesIn,
  type Question,
  type QuestionTypeName,
  questionsOf,
  readForm,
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
    expect(isFull(openDay(full))).toBe(true)
    expect(isFull(openDay('clay:0 photo:1'))).toBe(false)
    expect(isFull(openDay('clay:0 talk'))).toBe(false)
  })

  test('not if it can be left blank, or if it is only asked sometimes', () => {
    const showIf = { question: 'name', answered: true }
    expect(isFull(openDay(full, { required: false }))).toBe(false)
    expect(isFull(openDay(full, { required: false, requiredIf: showIf }))).toBe(false)
    expect(isFull(openDay(full, { showIf }))).toBe(false)
  })

  test('not if it has no options yet', () => {
    expect(isFull(openDay(full, { options: [] }))).toBe(false)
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
    expect(isFull(two)).toBe(true)
    const jumping = {
      ...two,
      pages: [...two.pages, { ...later('b:1', 'third'), showIf: { question: 'name', answered: true } }],
    }
    expect(isFull(jumping)).toBe(false)
  })
})
