import { describe, expect, test } from 'vitest'
import {
  areHelp,
  type Form,
  helpChangesOf,
  helpPlaces,
  isOnlyHelp,
  newForm,
  readText,
  saysTheSame,
  withHelp,
} from '../src/index.ts'

const form: Form = {
  ...newForm('Ayudas'),
  pages: [
    {
      id: 'stay',
      title: 'La estancia',
      blocks: [
        {
          id: 'where',
          description: 'El centro y el país.',
          questions: [
            {
              id: 'centre',
              type: 'text',
              label: 'Centro',
              help: 'El nombre oficial.',
              format: { help: [{ from: 3, to: 9, bold: true }], label: [{ from: 0, to: 2, italic: true }] },
            },
          ],
        },
      ],
    },
  ],
  translations: {
    en: {
      offered: true,
      texts: {
        'centre.label': { text: 'Centre', from: 'Centro' },
        'centre.help': { text: 'The official name.', from: 'El nombre oficial.' },
      },
    },
  },
}

test('the one of a question is under it, and the one of a block is its description', () => {
  expect(helpPlaces({ id: 'centre', kind: 'question' })).toEqual({
    help: 'centre.help',
    moreHelp: 'centre.moreHelp',
  })
  expect(helpPlaces({ id: 'where', kind: 'block' }).help).toBe('where.description')
})

test('only what a form explains is help, in the languages that it has', () => {
  expect(areHelp(form, ['centre.help', 'where.description', 'stay.moreHelp', 'en/centre.moreHelp'])).toBe(
    true,
  )
  for (const place of [
    'centre.label',
    'centre.description',
    'title',
    'description',
    'gone.help',
    'fr/centre.help',
  ])
    expect(areHelp(form, [place])).toBe(false)
})

const rules = (help: string, moreHelp: string): Form => ({
  ...newForm('Ayudas'),
  pages: [
    {
      id: 'p1',
      title: '',
      blocks: [
        {
          id: 'b1',
          questions: [{ id: 'rules', type: 'consent', label: 'Acepto las bases', help, moreHelp }],
        },
      ],
    },
  ],
})
test('the text that is accepted is not a help: who has accepted it has to be asked again', () => {
  const before = rules('Las bases.', '')
  expect(areHelp(before, ['rules.help'])).toBe(false)
  expect(areHelp(before, ['rules.moreHelp'])).toBe(true)
  expect(isOnlyHelp(before, rules('Otras bases.', ''))).toBe(false)
  expect(isOnlyHelp(before, rules('Las bases.', 'Están también en papel.'))).toBe(true)
})

describe('with another help', () => {
  const next = withHelp(form, [
    { place: 'en/centre.help', text: 'Its name, also of a hospital.' },
    { place: 'centre.help', text: 'También un hospital.', marks: [{ from: 0, to: 7, bold: true }] },
    { place: 'where.description', text: ' \n' },
  ])

  test('it says that, and what it does not have is not there', () => {
    expect(readText(next, 'centre.help')).toMatchObject({
      text: 'También un hospital.',
      marks: [{ from: 0, to: 7, bold: true }],
    })
    expect(next.pages[0]!.blocks[0]).not.toHaveProperty('description')
    expect(next.pages[0]!.blocks[0]!.questions[0]!.format?.label).toHaveLength(1)
  })

  test('a translation is of what the original says now', () => {
    expect(next.translations!['en']!.texts['centre.help']).toEqual({
      text: 'Its name, also of a hospital.',
      from: 'También un hospital.',
    })
  })

  test('nothing else has changed', () => {
    expect(isOnlyHelp(form, next)).toBe(true)
    expect(isOnlyHelp(next, form)).toBe(true)
    expect(saysTheSame(form, next, 'centre.help')).toBe(false)
    expect(saysTheSame(form, next, 'en/centre.label')).toBe(true)
  })
})

test('a question that says something else, or its translation, is not only help', () => {
  const [page] = form.pages
  const [block] = page!.blocks
  const asks = (label: string): Form => ({
    ...form,
    pages: [{ ...page!, blocks: [{ ...block!, questions: [{ ...block!.questions[0]!, label }] }] }],
  })
  expect(isOnlyHelp(form, asks('Centro'))).toBe(true)
  expect(isOnlyHelp(form, asks('Universidad'))).toBe(false)
  const { translations: _, ...alone } = form
  expect(isOnlyHelp(form, alone)).toBe(false)
  expect(
    isOnlyHelp(form, {
      ...form,
      translations: { en: { offered: true, texts: { 'centre.label': { text: 'University' } } } },
    }),
  ).toBe(false)
})

describe('what is different in the help', () => {
  test('each text says what it said before, in each language', () => {
    const next = withHelp(form, [
      { place: 'stay.moreHelp', text: 'Sólo de este curso.' },
      { place: 'where.description', text: '' },
      { place: 'en/centre.help', text: 'Its name.' },
    ])
    expect(
      helpChangesOf(form, next).map(({ part, place, language, isMore, before, after }) => ({
        part: part.id,
        place,
        language,
        isMore,
        said: [before.text, after.text],
      })),
    ).toEqual([
      { part: 'stay', place: 'stay.moreHelp', isMore: true, said: [undefined, 'Sólo de este curso.'] },
      { part: 'where', place: 'where.description', isMore: false, said: ['El centro y el país.', undefined] },
      {
        part: 'centre',
        place: 'en/centre.help',
        language: 'en',
        isMore: false,
        said: ['The official name.', 'Its name.'],
      },
    ])
  })

  test('the rest of the form is not help', () => {
    expect(helpChangesOf(form, { ...form, title: 'Otras' })).toEqual([])
    expect(helpChangesOf(rules('Las bases.', ''), rules('Otras bases.', ''))).toEqual([])
  })

  test('with what it said before, it is as it was', () => {
    const next = withHelp(form, [{ place: 'centre.help', text: 'Otro' }])
    const back = helpChangesOf(form, next).map(({ place, before }) => ({
      place,
      text: before.text ?? '',
      marks: before.marks,
    }))
    expect(withHelp(next, back)).toEqual(form)
  })
})
