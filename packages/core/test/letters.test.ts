import { describe, expect, test } from 'vitest'
import {
  addLetter,
  addReceipt,
  addState,
  type Answers,
  asOffered,
  changeLetter,
  compareForms,
  dataIn,
  type DatumWay,
  type Form,
  type Letter,
  letterIn,
  type LetterPart,
  lettersFor,
  merge,
  newForm,
  piecesOf,
  readForm,
  readText,
  remove,
  removeLetter,
  removeState,
  reviewForm,
  textsToTranslate,
  touchedIn,
  type ToWrite,
  writeForm,
  writeLetter,
  writeText,
} from '../src/index.ts'

// What is written with what each submission says.

const permit: Letter = {
  id: 'permit',
  title: 'Autorización del viaje',
  text: [
    'Se autoriza a {$person} a viajar a {city} del {from} al {to}.',
    '',
    '1. Noches: {nights}',
    '2. Importe concedido: {granted}',
    '3. Medios: {means}',
    '',
    '{costs}',
    '',
    'Referencia {$number}, del {$sent}. {$state} desde el {$since}.',
  ].join('\n'),
  format: { text: [{ from: 14, to: 23, bold: true }] },
}
const form: Form = {
  ...newForm('Viajes'),
  request: true,
  pages: [
    {
      id: 'trip',
      title: 'El viaje',
      blocks: [
        {
          id: 'where',
          title: 'Adónde',
          questions: [
            { id: 'city', type: 'text', label: 'Ciudad' },
            { id: 'from', type: 'date', label: 'Primer día' },
            { id: 'to', type: 'date', label: 'Último día' },
            { id: 'nights', type: 'number', label: 'Cuántas noches', unit: 'noches' },
            {
              id: 'means',
              type: 'choices',
              label: 'Cómo',
              options: [
                { id: 'train', label: 'tren' },
                { id: 'bus', label: 'autobús' },
                { id: 'plane', label: 'avión' },
              ],
            },
            {
              id: 'costs',
              type: 'table',
              label: 'Gastos',
              columns: [
                { id: 'what', type: 'text', label: 'Concepto' },
                { id: 'amount', type: 'number', label: 'Importe', unit: '€', decimals: 2 },
              ],
            },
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
        questions: [
          {
            id: 'granted',
            type: 'number',
            label: 'Importe concedido',
            unit: '€',
            forStates: ['accepted'],
          },
          { id: 'notes', type: 'text', label: 'Observaciones' },
        ],
      },
    ],
  },
  letters: [permit],
}
const answers: Answers = {
  city: 'Lisboa',
  from: '2027-03-15',
  to: '2027-03-18',
  nights: 3,
  means: [{ option: 'train' }, { option: 'plane' }],
  costs: [{ what: 'Hotel', amount: 1210.5 }, { what: 'Comidas' }],
}
const data: ToWrite = {
  form,
  sent: { form, answers },
  filled: { granted: 900 },
  number: 'K7M2-94XQ',
  sentOn: '2027-01-02',
  state: { id: 'accepted', kind: 'accepted' },
  since: '2027-01-11',
  name: 'Marcos Gil',
  email: 'marcos@example.org',
  isForPerson: true,
}
const write = (text: string, others: Partial<ToWrite> = {}) =>
  writeLetter({ id: 'x', title: '', text }, { ...data, ...others })
const said = (parts: LetterPart[]) =>
  parts.flatMap((part): (string | LetterPart)[] =>
    'lines' in part
      ? part.lines.map((runs, index) => {
          const sign = { text: '', dots: '- ', numbers: `${part.first + index}. ` }[part.kind]
          return `${sign}${runs.map(({ text }) => text).join('')}`
        })
      : [part],
  )
/** A line with a datum that is written in a way. */
function ofWay(datum: string, as: DatumWay, others: Partial<ToWrite> = {}) {
  const marks = [{ from: 3, to: 3 + datum.length, as, bold: true as const }]
  const letter = { id: 'x', title: '', text: `En ${datum}.`, format: { text: marks } }
  return said(writeLetter(letter, { ...data, ...others }))[0]
}
const withLetter = (letter: Partial<Letter>): Form => ({ ...form, letters: [{ ...permit, ...letter }] })
const keys = (each: Form) => textsToTranslate(each).map(({ key }) => key)

describe('a letter', () => {
  test('is right in the format, and is the same when it is written and read again', () => {
    expect(readForm(form)).toEqual({ form })
    expect(reviewForm(form)).toEqual([])
    expect(readForm(JSON.parse(writeForm(form)))).toEqual({ form })
  })

  test('has its data where they go', () => {
    expect(said(writeLetter(permit, data))).toEqual([
      'Se autoriza a Marcos Gil a viajar a Lisboa del 15 de marzo de 2027 al 18 de marzo de 2027.',
      '1. Noches: 3\u00a0noches',
      '2. Importe concedido: 900\u00a0€',
      '3. Medios: tren y avión',
      {
        kind: 'table',
        label: 'Gastos',
        columns: [
          { label: 'Concepto', isNumber: false },
          { label: 'Importe', isNumber: true },
        ],
        rows: [
          ['Hotel', '1210,50\u00a0€'],
          ['Comidas', ''],
        ],
      },
      'Referencia K7M2-94XQ, del 2 de enero de 2027. Aceptada desde el 11 de enero de 2027.',
    ])
  })

  test('keeps its format, also around a datum', () => {
    const [first] = writeLetter(permit, data)
    expect(first).toMatchObject({
      lines: [[{ text: 'Se autoriza a ' }, { text: 'Marcos Gil', bold: true }, { text: expect.any(String) }]],
    })
  })

  test('has no lines that would say nothing, nor the numbers that they would have', () => {
    const { nights: _, ...others } = answers
    expect(
      said(
        write(
          '1. Noches: {nights}\n2. En {city}\n3. {notes}\n4. Del {from}\n\n1. Noches: {nights}\n2. Otra vez',
          {
            sent: { form, answers: others },
          },
        ),
      ),
    ).toEqual(['1. En Lisboa', '2. Del 15 de marzo de 2027', '1. Otra vez'])
    expect(said(write('{nights} en {city}', { sent: { form, answers: others } }))).toEqual([' en Lisboa'])
    expect(said(write('De {$person}', { name: undefined }))).toEqual([])
  })

  test('says what is in a table in its line if it is not alone there', () => {
    expect(said(write('Gastos: {costs}'))).toEqual([
      'Gastos: Concepto: Hotel · Importe: 1210,50\u00a0€; Concepto: Comidas',
    ])
    expect(write('  {costs} ')).toMatchObject([{ kind: 'table' }])
  })

  test('has each datum written as it was chosen', () => {
    expect(ofWay('{from}', 'short')).toBe('En 15/03/2027.')
    expect(ofWay('{$sent}', 'weekday')).toBe('En sábado, 2 de enero de 2027.')
    expect(ofWay('{granted}', 'plain')).toBe('En 900.')
    expect(ofWay('{granted}', 'words')).toBe('En novecientos euros.')
    expect(ofWay('{city}', 'capitals')).toBe('En LISBOA.')
    expect(ofWay('{$person}', 'capitals')).toBe('En MARCOS GIL.')
    expect(ofWay('{means}', 'boxes')).toBe('En ☒\u00a0tren\u2003☐\u00a0autobús\u2003☒\u00a0avión.')
    // Also in the languages that the server does not know.
    expect(ofWay('{$sent}', 'weekday', { form: { ...form, language: 'gl' } })).toMatch(
      /^En sábado, 2 de xaneiro/,
    )
    expect(ofWay('{$sent}', 'weekday', { form: { ...form, language: 'eu' } })).toMatch(/larunbata/)
    // What is not a way of its type is as if it was not there.
    expect(ofWay('{city}', 'words')).toBe('En Lisboa.')
    expect(ofWay('{nights}', 'words')).toBe('En 3\u00a0noches.')
    const inBasque = { ...form, language: 'eu' }
    expect(ofWay('{granted}', 'words', { form: inBasque })).toBe('En 900\u00a0€.')
  })

  test('does not say in what it gives how each thing was written', () => {
    const format = { text: [{ from: 0, to: 9, as: 'words' as const, bold: true as const }] }
    const parts = writeLetter({ id: 'x', title: '', text: '{granted}', format }, data)
    expect(parts).toEqual([{ kind: 'text', first: 1, lines: [[{ text: 'novecientos euros', bold: true }]] }])
  })

  test('has each box in its line if they are alone there', () => {
    const text = '{means}'
    const format = { text: [{ from: 0, to: text.length, as: 'boxes' as const }] }
    expect(said(writeLetter({ id: 'x', title: '', text, format }, data))).toEqual([
      '☒\u00a0tren',
      '☐\u00a0autobús',
      '☒\u00a0avión',
    ])
  })

  test('can have all that has been answered', () => {
    expect(write('{$answers}')).toMatchObject([
      {
        kind: 'answers',
        parts: [
          {
            title: 'Adónde',
            answers: [
              { label: 'Ciudad', lines: ['Lisboa'] },
              { label: 'Primer día' },
              { label: 'Último día' },
              { label: 'Cuántas noches' },
              { label: 'Cómo', lines: ['tren', 'avión'] },
              { label: 'Gastos' },
            ],
          },
        ],
      },
    ])
  })

  test('what the unit has still not decided is not read by who has sent it', () => {
    const inReview = { state: { id: 'in-review', kind: 'in-review' } } as const
    expect(said(write('Se conceden {granted}', inReview))).toEqual([])
    expect(said(write('Se conceden {granted}', { ...inReview, isForPerson: false }))).toEqual([
      'Se conceden 900\u00a0€',
    ])
  })

  test('says to the unit what it still has to fill in to resolve it', () => {
    const asking = { filled: {} }
    const text = 'Se conceden {granted} para ir a {city}.\nNotas: {notes}'
    expect(said(write(text, { ...asking, isForPerson: false }))).toEqual([
      'Se conceden [Importe concedido] para ir a Lisboa.',
    ])
    expect(said(write(text, asking))).toEqual(['Se conceden  para ir a Lisboa.'])
  })

  test('says the email that was written, if its person is not known', () => {
    const pages = structuredClone(form.pages)
    pages[0]!.blocks[0]!.questions.push({ id: 'mail', type: 'email', label: 'Tu correo' })
    const sent = { form: { ...form, pages }, answers: { ...answers, mail: 'ana@example.org' } }
    expect(said(write('A {$email}', { sent }))).toEqual(['A marcos@example.org'])
    expect(said(write('A {$email}', { sent, email: undefined }))).toEqual(['A ana@example.org'])
  })

  test('is written in the language in which it is read', () => {
    const bilingual: Form = {
      ...form,
      translations: {
        en: {
          offered: true,
          texts: {
            title: { text: 'Trips' },
            'letters.permit.text': { text: 'To {city}, from {from}: {means}. {$state}' },
            'means.options.train.label': { text: 'train' },
            'means.options.plane.label': { text: 'plane' },
          },
        },
      },
    }
    const both = { ...data, form: bilingual, sent: { form: bilingual, answers } }
    const { title, formTitle, parts } = letterIn(permit, 'en', both)
    expect([title, formTitle]).toEqual(['Autorización del viaje', 'Trips'])
    expect(said(parts)).toEqual(['To Lisboa, from 15 March 2027: train and plane. Accepted'])
    expect(letterIn(permit, 'es', both).parts).toEqual(writeLetter(permit, data))
  })
})

describe('the days', () => {
  test.each([
    ['ca', '5 d’abril de 2027'],
    ['gl', '5 de abril de 2027'],
    ['en', '5 April 2027'],
    ['eu', '2027ko apirilaren 5a'],
  ])('are written as in each language: %s', (language, day) => {
    const inLanguage = { ...form, language }
    const sent = { form: inLanguage, answers: { from: '2027-04-05' } }
    expect(said(write('{from}', { form: inLanguage, sent }))).toEqual([day])
  })

  test.each([
    ['2025-01-11', '2025eko urtarrilaren 11'],
    ['2031-12-31', '2031ko abenduaren 31'],
    ['2030-10-01', '2030eko urriaren 1a'],
  ])('in Basque they end as they are said: %s', (day, written) => {
    const basque = { ...form, language: 'eu' }
    expect(said(write('{from}', { form: basque, sent: { form: basque, answers: { from: day } } }))).toEqual([
      written,
    ])
  })
})

describe('its text', () => {
  test('is made of what is written and of the data', () => {
    expect(piecesOf('De {city} a {$number}, {No} y { city }')).toEqual([
      'De ',
      { question: 'city' },
      ' a ',
      { submission: 'number' },
      ', {No} y { city }',
    ])
  })

  test('each datum is known once, and a formula has none', () => {
    const text = '{city}, {city} y {x}'
    expect(dataIn({ text })).toEqual([{ question: 'city' }, { question: 'x' }])
    const format = { text: [{ from: 17, to: 20, math: '\\frac{x}{2}' }] }
    expect(dataIn({ text, format })).toEqual([{ question: 'city' }])
  })
})

describe('to publish it', () => {
  test('it has a title, something to say, and only data that there are', () => {
    expect(reviewForm(withLetter({ title: ' ', text: ' ' }))).toEqual([
      { path: 'letters[0].title', code: 'no-text' },
      { path: 'letters[0].text', code: 'empty-letter' },
    ])
    expect(reviewForm(withLetter({ text: '{city} {gone} {$day}', forStates: ['gone'] }))).toEqual([
      { path: 'letters[0].text', code: 'unknown-datum', detail: '{gone}' },
      { path: 'letters[0].text', code: 'unknown-datum', detail: '{$day}' },
      { path: 'letters[0].forStates', code: 'no-state', detail: 'gone' },
    ])
  })

  test('how each datum is written is kept in the definition, also in each language', () => {
    const words = { from: 0, to: 9, as: 'words' as const }
    const whole: Form = {
      ...withLetter({ text: '{granted}', format: { text: [words] } }),
      translations: {
        en: { offered: true, texts: { 'letters.permit.text': { text: '{granted}', format: [words] } } },
      },
    }
    expect(readForm(JSON.parse(writeForm(whole)))).toEqual({ form: whole })
    expect(said(letterIn(whole.letters![0]!, 'en', { ...data, form: whole }).parts)).toEqual([
      'nine hundred euros',
    ])
  })

  test('there is one of each, and not too many', () => {
    expect(readForm({ ...form, letters: [permit, permit] })).toEqual({
      mistakes: [{ path: 'letters[1].id', code: 'repeated-id', detail: 'permit', other: 'letters[0]' }],
    })
    const many = Array.from({ length: 11 }, (_, index) => ({ ...permit, id: `permit-${index}` }))
    expect(readForm({ ...form, letters: many })).toHaveProperty('mistakes')
  })

  test('who answers does not receive it with the form', () => {
    expect(asOffered(form)).not.toHaveProperty('letters')
  })

  test('who publishes it knows that it is not the same', () => {
    expect(compareForms(form, form).different).not.toContain('letters')
    expect(compareForms(form, withLetter({ text: 'Otra' })).different).toContain('letters')
  })
})

describe('who reads it', () => {
  test('in a request, only in its states', () => {
    const letters = [permit, { ...permit, id: 'denial', forStates: ['denied'] }]
    const ready = (state?: string, request = true) =>
      lettersFor({ letters, request }, state).flatMap(({ id, isReady }) => (isReady ? [id] : []))
    expect(ready('received')).toEqual(['permit'])
    expect(ready('denied')).toEqual(['permit', 'denial'])
    expect(ready(undefined, false)).toEqual(['permit', 'denial'])
    expect(lettersFor({}, 'denied')).toEqual([])
  })
})

describe('to change it', () => {
  test('one is added, changed and removed, with its translations', () => {
    const added = addLetter(form, 'second', { title: 'Otro' })
    expect(added.letters).toEqual([permit, { id: 'second', title: 'Otro' }])
    const changed = changeLetter(added, 'second', { text: 'Algo', onlyTeam: true })
    expect(changed.letters?.[1]).toEqual({ id: 'second', title: 'Otro', text: 'Algo', onlyTeam: true })
    expect(changeLetter(changed, 'second', { onlyTeam: undefined }).letters?.[1]).not.toHaveProperty(
      'onlyTeam',
    )
    const inEnglish: Form = {
      ...changed,
      translations: {
        en: {
          offered: true,
          texts: { 'letters.second.title': { text: 'Other' }, 'letters.permit.title': { text: 'Permit' } },
        },
      },
    }
    const removed = removeLetter(inEnglish, 'second')
    expect(removed.letters).toEqual([permit])
    expect(removed.translations?.['en']?.texts).toEqual({ 'letters.permit.title': { text: 'Permit' } })
    expect(removeLetter(removed, 'permit')).not.toHaveProperty('letters')
  })

  test('has an identifier of its own', () => {
    expect(addLetter(newForm('Otro')).letters?.[0]?.id).toMatch(/^l/)
  })

  test('the state that is removed is not one of its own any more', () => {
    const own = addState(form, 'accepted', 'partly')
    const withState = changeLetter(own, 'permit', { forStates: ['partly'] })
    expect(removeState(withState, 'partly').letters?.[0]).not.toHaveProperty('forStates')
  })

  test('the question that is removed is missed', () => {
    expect(reviewForm(remove(form, 'city'))).toEqual([
      { path: 'letters[0].text', code: 'unknown-datum', detail: '{city}' },
    ])
  })

  test('two people change them at once', () => {
    const mine = changeLetter(form, 'permit', { title: 'Permiso' })
    const theirs = addLetter(changeLetter(form, 'permit', { onlyTeam: true }), 'second')
    const { form: both, clashes } = merge(form, mine, theirs)
    expect(clashes).toEqual([])
    expect(both.letters).toEqual([
      { ...permit, title: 'Permiso', onlyTeam: true },
      { id: 'second', title: '' },
    ])
    expect(touchedIn(form, both)).toEqual(['/letters'])
  })

  test('if they write another thing in the same text, one is chosen', () => {
    const place = 'letters.permit.text'
    const write2 = (text: string) => changeLetter(form, 'permit', { text, format: undefined })
    const { clashes } = merge(form, write2('Una'), write2('Otra'))
    expect(clashes).toMatchObject([{ place, theirs: { text: 'Otra' } }])
    expect(readText(writeText(form, place, { text: 'Otra', marks: undefined }), place)?.text).toBe('Otra')
  })

  test('what only the unit reads is not translated', () => {
    expect(keys(form)).toEqual(expect.arrayContaining(['letters.permit.title', 'letters.permit.text']))
    expect(keys(changeLetter(form, 'permit', { onlyTeam: true })).join(' ')).not.toContain('letters.')
  })
})

const receiptOf = ({ letters }: Form) => letters!.at(-1)!
describe('a receipt that is already written', () => {
  const survey: Form = {
    ...newForm('Encuesta'),
    translations: { en: { offered: true, texts: {} }, fr: { texts: {} } },
  }

  test('with the number, the day and all that has been answered', () => {
    const { title, text } = receiptOf(addReceipt(survey, false))
    expect(title).toBe('Resguardo')
    expect(text!.split('\n')).toEqual([
      expect.stringContaining('Guárdalo'),
      '',
      'Número: {$number}',
      'Enviado: {$sent}',
      '',
      '{$answers}',
    ])
  })

  test('with who has sent it, only if it is known', () => {
    const { text } = receiptOf(addReceipt(survey, true))
    expect(text).toContain('Nombre: {$person}\nCorreo: {$email}')
  })

  test('in the languages of the form in which it is known how to say it', () => {
    const next = addReceipt(survey, false)
    const { id } = receiptOf(next)
    expect(next.translations!.en!.texts).toMatchObject({
      [`letters.${id}.title`]: { text: 'Receipt', from: 'Resguardo' },
      [`letters.${id}.text`]: { text: expect.stringContaining('Sent: {$sent}') },
    })
    expect(next.translations!.fr!.texts).toEqual({})
    expect(receiptOf(addReceipt({ ...newForm('Enquesta'), language: 'ca-valencia' }, false)).title).toBe(
      'Resguard',
    )
  })
})
