import { describe, expect, test } from 'vitest'
import {
  type Answers,
  changeLetter,
  change,
  type Condition,
  type Form,
  type Letter,
  type LetterPart,
  type Mark,
  merge,
  newForm,
  newPassage,
  newQuestion,
  passagesIn,
  readForm,
  remove,
  reviewForm,
  type ToWrite,
  writeForm,
  writeLetter,
} from '../src/index.ts'

// What a letter only says to some: `<far>…</far>` is here the passage `far`.

const far: Condition = { question: 'means', answers: ['plane'] }
const conditions: Record<string, Condition> = {
  far,
  near: { question: 'means', answers: ['train'] },
  noted: { question: 'notes', answered: true },
  silent: { question: 'notes', answered: false },
  rich: { all: [far, { question: 'granted', min: 500 }] },
}

function letterWith(written: string, others: Mark[] = []): Letter {
  const marks: Mark[] = []
  let text = ''
  for (const [, name, inside, plain] of written.matchAll(/<(\w+)>(.*?)<\/\1>|([^<]+)/gs)) {
    const from = text.length
    text += inside ?? plain!
    if (name) marks.push({ from, to: text.length, passage: name })
  }
  const passages = passagesIn(marks).map((id) => ({ id, showIf: conditions[id]! }))
  return { id: 'permit', title: 'Permiso', text, format: { text: [...marks, ...others] }, passages }
}
const form: Form = {
  ...newForm('Viajes'),
  request: true,
  pages: [
    {
      id: 'trip',
      title: '',
      blocks: [
        {
          id: 'how',
          questions: [
            { ...newQuestion('text'), id: 'city', label: 'Ciudad' },
            {
              id: 'means',
              type: 'choice',
              label: 'Cómo',
              options: [
                { id: 'train', label: 'tren' },
                { id: 'plane', label: 'avión' },
              ],
            },
            { ...newQuestion('text'), id: 'notes', label: 'Notas' },
          ],
        },
      ],
    },
  ],
  team: {
    id: 'team',
    title: '',
    blocks: [
      {
        id: 'decided',
        questions: [{ id: 'granted', type: 'number', label: 'Importe', forStates: ['accepted'] }],
      },
    ],
  },
}
const withLetter = (written: string): Form => ({ ...form, letters: [letterWith(written)] })
const inEnglish = (marks: Mark[], offered = true): Form => ({
  ...withLetter('Va<far>, con visado</far>.'),
  translations: {
    en: { offered, texts: { 'letters.permit.text': { text: 'Goes, with a visa.', format: marks } } },
  },
})
const readWith = (passages: unknown) =>
  readForm({ ...form, letters: [{ id: 'permit', title: 'Permiso', passages }] })

const said = (parts: LetterPart[]) =>
  parts.flatMap((part) =>
    'lines' in part
      ? part.lines.map(
          (runs, index) =>
            `${part.kind === 'numbers' ? `${part.first + index}. ` : ''}${runs.map(({ text }) => text).join('')}`,
        )
      : [part.kind],
  )
const data: ToWrite = {
  form,
  sent: { form, answers: { city: 'Oslo', means: { option: 'plane' } } },
  filled: { granted: 900 },
  number: 'K7M2-94XQ',
  sentOn: '2027-01-02',
  state: { id: 'accepted', kind: 'accepted' },
  isForPerson: true,
}
const write = (written: string, answers: Answers = {}, others: Partial<ToWrite> = {}) =>
  said(
    writeLetter(letterWith(written), {
      ...data,
      sent: { form, answers: { ...data.sent.answers, ...answers } },
      ...others,
    }),
  )
const byTrain: Answers = { means: { option: 'train' } }

describe('a passage', () => {
  test('is written only with the answers that it asks for', () => {
    const text = 'Puede ir a {city}<far>, con visado</far>.'
    expect(write(text)).toEqual(['Puede ir a Oslo, con visado.'])
    expect(write(text, byTrain)).toEqual(['Puede ir a Oslo.'])
  })

  test('leaves no holes in the sentence', () => {
    expect(write('Irá <far>en avión</far> a {city}.', byTrain)).toEqual(['Irá a Oslo.'])
    expect(write('Irá a {city} <far>en avión</far>.', byTrain)).toEqual(['Irá a Oslo.'])
    expect(write('Irá <near>en tren</near><far>en avión</far> a {city}.')).toEqual(['Irá en avión a Oslo.'])
    expect(write('Irá <near>en tren</near> <far>en avión</far> a {city}.', byTrain)).toEqual([
      'Irá en tren a Oslo.',
    ])
  })

  test('if it is all that a line has, the line is not there', () => {
    const list = '1. Uno\n2. <far>Dos</far>\n3. Tres\n\n<far>Con visado.</far>\n\nFin'
    expect(write(list)).toEqual(['1. Uno', '2. Dos', '3. Tres', 'Con visado.', 'Fin'])
    expect(write(list, byTrain)).toEqual(['1. Uno', '2. Tres', 'Fin'])
  })

  test('can have several lines, and data', () => {
    const text = '<far>Visado para {city}.\n\n{$answers}</far>\n\nFin'
    expect(write(text)).toEqual(['Visado para Oslo.', 'answers', 'Fin'])
    expect(write(text, byTrain)).toEqual(['Fin'])
  })

  test('says something else of what was not answered', () => {
    const text = 'Notas: <noted>{notes}</noted><silent>ninguna</silent>'
    expect(write(text, { notes: 'Con prisa' })).toEqual(['Notas: Con prisa'])
    // The line has no datum left that is blank.
    expect(write(text)).toEqual(['Notas: ninguna'])
  })

  test('with what the unit decides, only once it can be read', () => {
    const text = 'Va<rich>, con una ayuda alta</rich>.'
    expect(write(text)).toEqual(['Va, con una ayuda alta.'])
    expect(write(text, {}, { filled: { granted: 200 } })).toEqual(['Va.'])
    expect(write(text, {}, { filled: {} })).toEqual(['Va.'])
    const state = { id: 'reviewing', kind: 'reviewing' } as const
    expect(write(text, {}, { state })).toEqual(['Va.'])
    expect(write(text, {}, { state, isForPerson: false })).toEqual(['Va, con una ayuda alta.'])
  })

  test('can have a formula, and its marks are not read', () => {
    const letter = letterWith('<far>x</far>')
    letter.format!.text![0]!.math = 'x^2'
    const sent = { form, answers: byTrain }
    expect(writeLetter(letter, data)).toEqual([
      { kind: 'text', first: 1, lines: [[{ text: 'x', math: 'x^2' }]] },
    ])
    expect(writeLetter(letter, { ...data, sent })).toEqual([])
  })
})

describe('to publish it', () => {
  test('its condition has to be finished, and of a question that there is', () => {
    expect(reviewForm(withLetter('Va<far>, con visado</far>.'))).toEqual([])
    const wrong = (showIf: Condition) =>
      reviewForm(changeLetter(withLetter('<far>Va</far>'), 'permit', { passages: [{ id: 'far', showIf }] }))
    const path = 'letters[0].passages[0].showIf'
    expect(wrong({ question: 'means', answers: [] })).toEqual([{ path, code: 'no-answers' }])
    expect(wrong({ all: [] })).toEqual([{ path, code: 'no-answers' }])
    expect(wrong({ question: 'gone', answered: true })).toEqual([{ path, code: 'no-source', detail: 'gone' }])
    expect(wrong({ question: 'means', answers: ['boat'] })).toEqual([
      { path, code: 'unknown-answer', detail: 'boat' },
    ])
    expect(reviewForm(changeLetter(withLetter('<far>Va</far>'), 'permit', { passages: undefined }))).toEqual([
      { path: 'letters[0].text', code: 'no-passage', detail: 'far' },
    ])
  })

  test('one that is not in the text does not matter', () => {
    const passages = [{ id: 'old', showIf: { question: 'gone', answered: true } }]
    expect(reviewForm(changeLetter(withLetter('Va'), 'permit', { passages }))).toEqual([])
  })

  test('each language has the same ones', () => {
    expect(reviewForm(inEnglish([{ from: 4, to: 17, passage: 'far' }]))).toEqual([])
    const mistake = { path: 'letters[0].text', code: 'other-passages', detail: 'en' }
    expect(reviewForm(inEnglish([]))).toEqual([mistake])
    expect(reviewForm(inEnglish([], false))).toEqual([])
  })
})

describe('in the definition', () => {
  test('it is written and read, also how each datum is in a translation', () => {
    const whole: Form = {
      ...withLetter('Va a {city}<far>, con visado</far>.'),
      translations: {
        en: {
          offered: true,
          texts: {
            'letters.permit.text': {
              text: '{city}, with a visa',
              format: [
                { from: 0, to: 6, as: 'capitals' },
                { from: 6, to: 19, passage: 'far' },
              ],
            },
          },
        },
      },
    }
    expect(readForm(JSON.parse(writeForm(whole)))).toEqual({ form: whole })
  })

  test('there is one of each, with a condition that can be', () => {
    expect(readWith([{ id: 'far', showIf: far }])).toHaveProperty('form')
    expect(
      readWith([
        { id: 'far', showIf: far },
        { id: 'far', showIf: far },
      ]),
    ).toMatchObject({ mistakes: [{ code: 'repeated-id', detail: 'far' }] })
    expect(readWith([{ id: 'far', showIf: { question: 'means', answer: 'plane' } }])).toMatchObject({
      mistakes: [{ path: 'letters[0].passages[0].showIf.answer', code: 'unknown-property' }],
    })
    expect(readWith([{ id: 'far' }])).toMatchObject({ mistakes: [{ code: 'missing-property' }] })
  })
})

describe('to change it', () => {
  test('a new one has an identifier of its own', () => {
    expect(newPassage(far)).toEqual({ id: expect.stringMatching(/^s/) as string, showIf: far })
  })

  test('an option that is removed is not in its condition any more', () => {
    const options = [{ id: 'train', label: 'tren' }]
    const { letters } = change(withLetter('<far>Va</far><near>Viene</near>'), 'means', { options })
    expect(letters![0]!.passages).toEqual([
      { id: 'far', showIf: { question: 'means', answers: [] } },
      { id: 'near', showIf: { question: 'means', answers: ['train'] } },
    ])
  })

  test('the question that is removed is missed', () => {
    expect(reviewForm(remove(withLetter('<far>Va</far>'), 'means'))).toMatchObject([{ code: 'no-source' }])
  })

  test('two people change different ones at once', () => {
    const base = withLetter('<far>Va</far> y <near>viene</near>')
    const withShown = (id: string, showIf: Condition) =>
      changeLetter(base, 'permit', {
        passages: base.letters![0]!.passages!.map((each) => (each.id === id ? { id, showIf } : each)),
      })
    const { form: both, clashes } = merge(
      base,
      withShown('far', conditions['noted']!),
      withShown('near', conditions['silent']!),
    )
    expect(clashes).toEqual([])
    expect(both.letters![0]!.passages).toEqual([
      { id: 'far', showIf: conditions['noted'] },
      { id: 'near', showIf: conditions['silent'] },
    ])
  })
})
