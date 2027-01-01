import { describe, expect, test } from 'vitest'
import {
  addLanguage,
  addState,
  changeForm,
  changeState,
  compareForms,
  everyStateOf,
  type Form,
  merge,
  mostOwnStates,
  newForm,
  newQuestion,
  nextStates,
  type OwnState,
  readForm,
  removeState,
  renameUsual,
  reviewForm,
  stateName,
  statesOf,
  textsByPage,
  textsOf,
  touchedIn,
  translate,
  translated,
  writeForm,
} from '../src/index.ts'

// The states that a form gives to a request, in the place of the usual ones.

const granted: OwnState = {
  id: 'granted',
  kind: 'accepted',
  label: 'Concedida',
  meaning: 'Se paga en un mes.',
}
const inPart: OwnState = { id: 'in-part', kind: 'accepted', label: 'Concedida en parte' }
const report: OwnState = { id: 'report', kind: 'reviewing', label: 'Pendiente de informe' }

const plain: Form = { ...newForm('Ayuda'), request: true }
plain.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'why', label: 'Para qué' }]
const withStates = (...requestStates: OwnState[]): Form => ({ ...plain, requestStates })
const form = withStates(granted, inPart, report)
/** From one of the form. */
const from = (id: string) =>
  nextStates(
    form,
    statesOf(form).find((state) => state.id === id)!,
  )
const idsOf = (states: { id: string }[]) => states.map(({ id }) => id)

describe('the states of a form', () => {
  test('take the place of the usual ones of their kind, wherever they are written', () => {
    expect(idsOf(statesOf(form))).toEqual([
      'received',
      'report',
      'correcting',
      'granted',
      'in-part',
      'denied',
      'withdrawn',
    ])
    expect(statesOf(form)[3]).toEqual({ ...granted, phase: 'accepted' })
    expect(statesOf({ ...form, request: false })).toEqual([])
  })

  test('are called as the form says, and the usual ones as in each language', () => {
    expect(statesOf(form).map((state) => stateName(state, 'en'))).toEqual([
      'Received',
      'Pendiente de informe',
      expect.any(String),
      'Concedida',
      'Concedida en parte',
      expect.any(String),
      expect.any(String),
    ])
  })

  test('are as the one of their kind: what can be done next is the same', () => {
    expect(idsOf(from('received'))).toEqual(['report', 'correcting', 'denied', 'granted', 'in-part'])
    expect(idsOf(from('granted'))).toEqual(['report'])
    expect(idsOf(from('withdrawn'))).toEqual(['report'])
  })

  test('if there are several in which it is being reviewed, it goes from one to another', () => {
    const several = withStates(report, { ...report, id: 'committee', label: 'En la comisión' })
    const next = nextStates(several, { id: 'report', kind: 'reviewing' })
    expect(idsOf(next)).toEqual(['committee', 'correcting', 'denied', 'accepted'])
    // It was there before the form stopped having that one.
    expect(idsOf(nextStates(several, { id: 'reviewing', kind: 'reviewing' }))).toContain('report')
  })

  test('what is denied in any way is explained', () => {
    const late: OwnState = { id: 'late', kind: 'denied', label: 'Fuera de plazo' }
    expect(statesOf(withStates(late)).find(({ id }) => id === 'late')).toMatchObject({ needsReason: true })
  })

  test('the ones that it had before are still known, as they are called in the last one that has them', () => {
    const before = withStates({ ...granted, label: 'Aprobada' }, report)
    const all = everyStateOf([withStates(granted), before, plain])
    expect(idsOf(all)).toEqual([
      'received',
      'reviewing',
      'report',
      'correcting',
      'granted',
      'accepted',
      'denied',
      'withdrawn',
    ])
    expect(all.find(({ id }) => id === 'granted')!.label).toBe('Concedida')
    expect(everyStateOf([{ ...plain, request: false }, before])).toEqual([])
    expect(everyStateOf([])).toEqual([])
  })
})

describe('to read and to write them', () => {
  test('a form with them is the same when it is written and read', () => {
    expect(readForm(JSON.parse(writeForm(form)))).toEqual({ form })
    expect(reviewForm(form)).toEqual([])
  })

  test.each([
    ['two are the same one', [granted, granted], 'requestStates[1].id', 'repeated-id'],
    [
      'one is called as the usual one of another kind',
      [{ ...granted, id: 'denied' }],
      'requestStates[0].id',
      'usual-state',
    ],
    [
      'one is called as one that cannot be changed',
      [{ ...granted, id: 'received' }],
      'requestStates[0].id',
      'usual-state',
    ],
    ['a kind cannot be changed', [{ ...granted, kind: 'received' }], 'requestStates[0].kind', 'wrong-value'],
  ])('it says what is wrong: %s', (_name, requestStates, path, code) => {
    expect(readForm({ ...plain, requestStates })).toMatchObject({ mistakes: [{ path, code }] })
  })

  test('there cannot be too many', () => {
    const many = Array.from({ length: mostOwnStates + 1 }, (_, index) => ({ ...granted, id: `s${index}` }))
    expect(readForm({ ...plain, requestStates: many })).toMatchObject({
      mistakes: [{ path: 'requestStates' }],
    })
  })

  test('to publish it, each one has a name, and not the one of another', () => {
    const wrong = withStates({ ...granted, label: ' ' }, inPart, { ...report, label: 'concedida en PARTE ' })
    expect(reviewForm(wrong)).toEqual([
      { path: 'requestStates[0].label', code: 'no-text' },
      { path: 'requestStates[2].label', code: 'repeated-label' },
    ])
    expect(reviewForm({ ...wrong, request: false })).toEqual([])
  })
})

describe('to change them', () => {
  test('the usual one with another name is still the same one', () => {
    const renamed = renameUsual(plain, 'accepted')
    expect(renamed.requestStates).toMatchObject([{ id: 'accepted', kind: 'accepted', label: 'Aceptada' }])
    expect(renameUsual(renamed, 'accepted')).toBe(renamed)
    const inEnglish = renameUsual({ ...plain, language: 'en' }, 'accepted')
    expect(inEnglish.requestStates).toMatchObject([{ label: 'Accepted' }])
  })

  test('to add one leaves also the usual one, that was the only one', () => {
    const added = addState(plain, 'accepted', 'in-part')
    expect(added.requestStates).toMatchObject([
      { id: 'accepted', label: 'Aceptada' },
      { id: 'in-part', label: '' },
    ])
    expect(idsOf(addState(added, 'accepted', 'later').requestStates!)).toEqual([
      'accepted',
      'in-part',
      'later',
    ])
  })

  test('without what it means, it does not say it', () => {
    const changed = changeState(form, 'granted', { label: 'Aprobada', meaning: undefined })
    expect(changed.requestStates![0]).toEqual({ id: 'granted', kind: 'accepted', label: 'Aprobada' })
    expect(changed.requestStates!.slice(1)).toEqual([inPart, report])
  })

  test('without any, it is again as if there had never been one', () => {
    expect(removeState(renameUsual(plain, 'denied'), 'denied')).toEqual(plain)
  })

  test('two people change them at once', () => {
    const mine = addState(form, 'denied', 'late')
    const theirs = changeState(removeState(form, 'report'), 'granted', { label: 'Aprobada' })
    const { form: both, clashes } = merge(form, mine, theirs)
    expect(clashes).toEqual([])
    expect(idsOf(both.requestStates!)).toEqual(['granted', 'in-part', 'denied', 'late'])
    expect(both.requestStates![0]!.label).toBe('Aprobada')
    // The first ones, each of them in its own place.
    const first = merge(plain, renameUsual(plain, 'accepted'), renameUsual(plain, 'denied')).form
    expect(idsOf(first.requestStates!).toSorted()).toEqual(['accepted', 'denied'])
    expect(merge(form, plain, form).form).not.toHaveProperty('requestStates')
  })

  test('who publishes it knows that they are not the same', () => {
    expect(compareForms(plain, form).different).toEqual(['states'])
    expect(compareForms(form, form).different).toEqual([])
    expect(compareForms({ ...plain, request: false }, form).different).toEqual(['request'])
    expect(touchedIn(plain, form)).toEqual(['/request'])
  })
})

describe('in other languages', () => {
  const name = textsOf(form).find(({ text }) => text === 'Concedida')!
  const inEnglish = translate(addLanguage(form, 'en'), 'en', name, { text: 'Granted' })

  test('what they say is translated as the rest of the form', () => {
    expect(name).toMatchObject({ key: 'requestStates.granted.label', kind: 'state' })
    expect(textsOf(form).map(({ kind }) => kind)).toContain('meaning')
    expect(textsByPage(form)[0]!.texts.map(({ key }) => key)).toContain(name.key)
    const states = statesOf(translated(inEnglish, 'en'))
    expect(states.map((state) => stateName(state, 'en'))).toContain('Granted')
    // Not yet translated.
    expect(states.find(({ id }) => id === 'in-part')!.label).toBe('Concedida en parte')
  })

  test('there is nothing to translate if it is not a request', () => {
    const keys = textsOf(changeForm(form, { request: undefined })).map(({ key }) => key)
    expect(keys.filter((key) => key.startsWith('requestStates'))).toEqual([])
  })

  test('the one that is removed takes its translations with it', () => {
    expect(Object.keys(inEnglish.translations!.en!.texts)).toEqual(['requestStates.granted.label'])
    expect(removeState(inEnglish, 'granted').translations!.en!.texts).toEqual({})
    expect(removeState(inEnglish, 'report').translations).toEqual(inEnglish.translations)
  })
})
