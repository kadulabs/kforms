import {
  addLanguage,
  addLetter,
  changeLetter,
  type Form,
  newForm,
  newQuestion,
  reviewForm,
  textsByPage,
} from '@kaduforms/core'
import { describe, expect, test } from 'vitest'
import { dataOf, isLetterText, withNames } from '../src/edit/datum-names.ts'
import {
  edit,
  letterOf,
  placeOfLanguage,
  placeOfLetter,
  startEditing,
  theLetters,
} from '../src/edit/history.ts'
import { ids } from '../src/edit/ids.ts'
import { fieldOf } from '../src/edit/text-places.ts'
import { changesOf } from '../src/publish/changes.ts'
import { toCorrect } from '../src/publish/mistakes.ts'

// What is written with each submission, for who writes the form.

const long = '¿Qué vas a hacer durante la estancia y con quién, y por qué tiene que ser allí?'
const form: Form = {
  ...newForm('Salidas'),
  pages: [
    {
      id: 'trip',
      title: 'El viaje',
      blocks: [
        {
          id: 'where',
          questions: [
            { ...newQuestion('text'), id: 'city', label: 'Ciudad' },
            { ...newQuestion('text'), id: 'plan', label: long },
          ],
        },
      ],
    },
  ],
  team: {
    id: 'team',
    title: '',
    blocks: [{ id: 'office', questions: [{ ...newQuestion('text'), id: 'file', label: 'Expediente' }] }],
  },
}
const withLetter = (text = 'Va a {city}.', letter = {}) =>
  addLetter(form, 'permit', { title: 'Permiso', text, ...letter })

describe('the data that can be put in it', () => {
  test('are what is asked, what the unit fills in and what is known of the submission', () => {
    const { groups } = dataOf(form)
    expect(groups.map(({ title, data }) => [title, data.length])).toEqual([
      ['1. El viaje', 2],
      ['Para la unidad', 1],
      // Without a request there are no states.
      ['De la respuesta', 5],
    ])
    expect(
      dataOf({ ...form, request: true })
        .groups.at(-1)!
        .data.map(({ name }) => name),
    ).toEqual([
      'Número',
      'Fecha en que se envió',
      'Nombre de quien responde',
      'Correo de quien responde',
      'Estado de la solicitud',
      'Fecha del estado',
      'Todas las respuestas',
    ])
  })

  test('are read with their names, also the one that there is not any more', () => {
    const data = dataOf(form)
    const said = {
      text: 'A {city} con {$number} y {none}.',
      marks: [{ from: 2, to: 8, bold: true as const }],
    }
    expect(withNames(said, data)).toEqual({
      text: 'A «Ciudad» con «Número» y «Un dato que ya no está».',
      marks: [{ from: 2, to: 10, bold: true }],
    })
    const last = withNames({ text: '{city}{city}', marks: [{ from: 6, to: 12, italic: true }] }, data)
    expect(last).toEqual({ text: '«Ciudad»«Ciudad»', marks: [{ from: 8, to: 16, italic: true }] })
  })

  test('a question that is very long is shortened in the text, and not where it is chosen', () => {
    const { nameOf, groups } = dataOf(form)
    expect(nameOf('{plan}')).toBe('¿Qué vas a hacer durante la estancia y con quién, y por qué…')
    expect(groups[0]!.data[1]!.name).toBe(long)
  })
})

describe('how each one is written', () => {
  const asked = {
    ...form,
    pages: [
      {
        ...form.pages[0]!,
        blocks: [
          {
            id: 'more',
            questions: [
              { ...newQuestion('text'), id: 'city', label: 'Ciudad' },
              { ...newQuestion('text'), id: 'plan', label: 'Plan', multiline: true },
              { ...newQuestion('number'), id: 'help', label: 'Ayuda', unit: '€' },
              { ...newQuestion('number'), id: 'nights', label: 'Noches', unit: 'noches' },
              { ...newQuestion('yes-no'), id: 'car', label: '¿En coche?' },
            ],
          },
        ],
      },
    ],
  } as Form
  const space = '\u00a0'

  test('is chosen among what can be done with it, and what would come out is seen', () => {
    const { waysOf } = dataOf(asked)
    expect(waysOf('{help}')).toEqual([
      { title: 'En cifras', sample: `12${space}€` },
      { as: 'plain', title: 'Sin la unidad', sample: '12' },
      { as: 'words', title: 'En letra', sample: 'doce euros' },
    ])
    expect(waysOf('{nights}').map(({ as }) => as)).toEqual([undefined, 'plain'])
    expect(waysOf('{car}').map(({ sample }) => sample)).toEqual(['Sí', `☒${space}Sí\u2003☐${space}No`])
    expect(waysOf('{$sent}').map(({ as }) => as)).toEqual([undefined, 'short', 'weekday'])
    expect(waysOf('{$person}').map(({ as }) => as)).toEqual([undefined, 'capitals'])
    // A long text is always as it was written, and of what is not there any more there is nothing to choose.
    expect(['{plan}', '{$number}', '{$answers}', '{none}'].flatMap(waysOf)).toEqual([])
  })

  test('what is not known how to say in a language is not offered in it', () => {
    expect(
      dataOf(asked, 'eu')
        .waysOf('{help}')
        .map(({ as }) => as),
    ).toEqual([undefined, 'plain'])
  })

  test('is read beside its name, if it is one of its ways', () => {
    const data = dataOf(asked)
    expect(data.nameOf('{help}', 'words')).toBe('Ayuda, en letra')
    expect(data.nameOf('{city}', 'words')).toBe('Ciudad')
    const marks = [{ from: 3, to: 9, as: 'words' as const }]
    expect(withNames({ text: 'Son {help}.', marks: [{ from: 4, to: 10, as: 'words' }] }, data)).toEqual({
      text: 'Son «Ayuda, en letra».',
      marks: [{ from: 4, to: 21, as: 'words' }],
    })
    expect(withNames({ text: 'De {help} a {help}.', marks }, data).text).toBe(
      'De «Ayuda, en letra» a «Ayuda».',
    )
  })
})

describe('what is only written with a condition', () => {
  const asked: Form = {
    ...form,
    pages: [
      {
        ...form.pages[0]!,
        blocks: [
          {
            id: 'more',
            questions: [
              {
                id: 'country',
                type: 'choice',
                label: 'País',
                options: [
                  { id: 'pt', label: 'Portugal' },
                  { id: 'other', label: 'Otro' },
                ],
              },
              { ...newQuestion('number'), id: 'nights', label: 'Noches' },
              { ...newQuestion('text'), id: 'city', label: 'Ciudad' },
            ],
          },
        ],
      },
    ],
  } as Form
  const abroad = { question: 'country', answers: ['other'] }
  const passages = [
    { id: 'far', showIf: abroad },
    { id: 'long', showIf: { question: 'nights', min: 3 } },
  ]

  test('is read with its condition, and it is known if it is half done', () => {
    const { say } = dataOf(asked)
    expect(say(abroad)).toEqual({ said: 'Sólo si País es Otro', isWrong: false })
    expect(say({ all: [abroad, { question: 'nights', min: 3 }] })).toEqual({
      said: 'Sólo si País es Otro y Noches es 3 o más',
      isWrong: false,
    })
    const halfDone = { said: 'Sólo si… falta decir con qué respuestas', isWrong: true }
    expect(say({ question: 'country', answers: [] })).toEqual(halfDone)
    const gone = { said: 'Sólo si… una pregunta que ya no está', isWrong: true }
    expect(say({ question: 'none', answers: ['other'] })).toEqual(gone)
    expect(say(undefined)).toEqual(gone)
  })

  test('is between brackets where it cannot be changed, and everything else is still in its place', () => {
    const said = {
      text: 'Va a {city} con visado.\n- Ropa.',
      marks: [
        { from: 5, to: 11, passage: 'far' },
        { from: 11, to: 22, passage: 'far', bold: true as const },
        { from: 26, to: 31, passage: 'long' },
      ],
    }
    const { text, marks } = withNames(said, dataOf(asked), passages)
    expect(text).toBe(
      'Va a [Sólo si País es Otro: «Ciudad» con visado].\n- [Sólo si Noches es 3 o más: Ropa.]',
    )
    expect(marks!.map(({ from, to }) => text.slice(from, to))).toEqual(['«Ciudad»', ' con visado', 'Ropa.'])
  })

  test.each([
    [[], 'far', 'Una de sus frases no dice con qué respuestas sale'],
    [
      [{ id: 'far', showIf: { question: 'country', answers: [] } }],
      'far',
      'Una de sus frases no dice con qué respuestas sale',
    ],
    [
      [{ id: 'far', showIf: { question: 'none', answers: ['other'] } }],
      'far',
      'Una de sus frases depende de una pregunta que ya no está',
    ],
    [
      [{ id: 'far', showIf: { question: 'country', answers: ['none'] } }],
      'far',
      'Una de sus frases depende de una respuesta que no puede tener',
    ],
    [
      [{ id: 'far', showIf: { question: 'nights', min: 5, max: 3 } }],
      'far',
      'Una de sus frases no sale nunca: nadie puede cumplir su condición',
    ],
  ])('with %o it has to be corrected', (its, passage, what) => {
    const wrong = addLetter(asked, 'permit', {
      title: 'Permiso',
      text: 'Con visado.',
      format: { text: [{ from: 0, to: 11, passage }] },
      passages: its,
    })
    const where = { where: 'Documento «Permiso»', part: placeOfLetter('permit'), field: ids.letterText }
    expect(toCorrect(wrong)).toEqual([{ what, ...where }])
  })

  test('is the same in each language', () => {
    const wrong: Form = {
      ...addLetter(asked, 'permit', {
        title: 'Permiso',
        text: 'Con visado.',
        format: { text: [{ from: 0, to: 11, passage: 'far' }] },
        passages: passages.slice(0, 1),
      }),
      translations: { en: { offered: true, texts: { 'letters.permit.text': { text: 'With a visa.' } } } },
    }
    expect(toCorrect(wrong)).toEqual([
      {
        what: 'En inglés no salen las mismas frases sólo con algunas respuestas',
        where: 'Documento «Permiso»',
        part: placeOfLanguage('en'),
        field: ids.translation('letters.permit.text'),
      },
    ])
  })
})

describe('where it is written', () => {
  test('each text has its place and its field', () => {
    const part = placeOfLetter('permit')
    expect(fieldOf('letters.permit.title')).toEqual({ part, field: ids.letterTitle })
    expect(fieldOf('letters.permit.text')).toEqual({ part, field: ids.letterText })
    expect(
      ['letters.permit.text', 'en/letters.permit.text', 'en/letters.permit.title', 'city.label'].map(
        isLetterText,
      ),
    ).toEqual([true, true, false, false])
  })

  test('if somebody else removes the one that is open, the others are seen', () => {
    const open = edit(startEditing(withLetter()), { type: 'select', part: placeOfLetter('permit') })
    expect(letterOf(open.selected)).toBe('permit')
    const { selected } = edit(open, { type: 'receive', from: withLetter(), form })
    expect(selected).toBe(theLetters)
  })

  test('to be translated, they go after the pages', () => {
    const groups = textsByPage(addLanguage(withLetter(), 'en'))
    expect(groups.map(({ page, isOfLetters }) => page?.id ?? isOfLetters)).toEqual([undefined, 'trip', true])
    expect(groups.at(-1)!.texts.map(({ key, heading }) => [key, heading?.key])).toEqual([
      ['letters.permit.title', undefined],
      ['letters.permit.text', 'letters.permit.title'],
    ])
  })
})

describe('to publish it', () => {
  test.each([
    [{ title: ' ' }, 'Le falta el título', ids.letterTitle],
    [{ text: undefined }, 'No dice nada', ids.letterText],
    [{ text: 'A {none}' }, 'Tiene un dato de una pregunta que ya no está', ids.letterText],
    [{ forStates: ['none'] }, 'Se lee en un estado que ya no está', ids.forStates],
  ])('%o has to be corrected', (changes, what, field) => {
    const wrong = changeLetter({ ...withLetter(), request: true }, 'permit', changes)
    expect(reviewForm(wrong)).toHaveLength(1)
    const where = changes.title ? 'Documento «Documento sin título»' : 'Documento «Permiso»'
    expect(toCorrect(wrong)).toEqual([{ what, where, part: placeOfLetter('permit'), field }])
  })

  test('that they say something else is one of the changes', () => {
    const changes = changesOf(withLetter(), withLetter('Ha ido a {city}.'), 3)
    expect(changes.map(({ name }) => name)).toEqual(['Los documentos que se escriben con cada respuesta'])
  })
})
