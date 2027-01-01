import { describe, expect, test } from 'vitest'
import {
  compareForms,
  type Form,
  isUndecided,
  newForm,
  newQuestion,
  nextStates,
  readForm,
  type RequestState,
  reviewForm,
  statesOf,
  touchedIn,
  usualStates,
  wordLanguages,
  wordsOf,
  writeForm,
} from '../src/index.ts'

const plain: Form = newForm('Préstamo de una sala')
plain.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'why', label: 'Para qué' }]
const request: Form = { ...plain, request: true }

describe('the states of a request', () => {
  test('a form that is not one has none', () => {
    expect(statesOf(plain)).toEqual([])
    expect(statesOf({ request: false })).toEqual([])
  })

  test('from the one in which everything arrives, who reviews it reaches the others', () => {
    const states = statesOf(request)
    const nextOf = (state: RequestState) => nextStates(request, state).map(({ id }) => id)
    const ids = states.map(({ id }) => id)
    const reached = new Set(states.flatMap(nextOf))
    // Nobody can say that it has not arrived, nor that its person does not want it any more.
    expect(ids.filter((id) => !reached.has(id))).toEqual(['received', 'withdrawn'])
    expect(ids[0]).toBe('received')
    expect(states.every((state) => nextOf(state).length > 0)).toBe(true)
    // Only to ask for another thing, or to give more time.
    expect(states.filter((state) => nextOf(state).includes(state.id)).map(({ phase }) => phase)).toEqual([
      'waiting',
    ])
  })

  test('only what nobody has decided can be withdrawn', () => {
    expect(statesOf(request).filter(({ phase }) => isUndecided(phase))).toMatchObject([
      { id: 'received' },
      { id: 'reviewing' },
      { id: 'correcting' },
    ])
  })

  test('what is denied is explained', () => {
    expect(statesOf(request).filter(({ needsReason }) => needsReason)).toMatchObject([{ phase: 'denied' }])
  })

  test.each(wordLanguages)('each one has its name and what it means, in %s', (language) => {
    const { states } = wordsOf(language)
    const names = usualStates.map((id) => states[id].name)
    expect(new Set(names).size).toBe(names.length)
    expect(usualStates.every((id) => states[id].meaning.endsWith('.'))).toBe(true)
  })
})

describe('a form that is a request', () => {
  test('is read and written', () => {
    expect(readForm(request)).toEqual({ form: request })
    expect(JSON.parse(writeForm(request))).toEqual(request)
    expect(reviewForm(request)).toEqual([])
  })

  test('cannot be also a questionnaire', () => {
    const both: Form = { ...request, quiz: true }
    expect(reviewForm(both)).toContainEqual({ path: 'request', code: 'quiz-and-request' })
  })

  test('is not the same as when it was not one', () => {
    expect(compareForms(plain, request).different).toEqual(['request'])
    expect(compareForms(request, plain).different).toEqual(['request'])
    expect(compareForms(plain, { ...plain, request: false }).different).toEqual([])
    expect(touchedIn(plain, request)).toEqual(['/request'])
  })
})
