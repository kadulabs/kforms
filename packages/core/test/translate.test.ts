import { describe, expect, test } from 'vitest'
import {
  addLanguage,
  change,
  compareForms,
  confirmTranslation,
  diffOf,
  duplicate,
  type Form,
  moveInside,
  newForm,
  offerLanguage,
  progressOf,
  readForm,
  remove,
  removeLanguage,
  repeatedOf,
  stateOf,
  textsByPage,
  textsOf,
  translate,
  translationOf,
  writeForm,
} from '../src/index.ts'

const options = [
  { id: 'yes', label: 'De acuerdo' },
  { id: 'no', label: 'En contra' },
]
const form: Form = {
  ...newForm('Encuesta'),
  pages: [
    {
      id: 'page',
      title: 'Opina',
      blocks: [
        {
          id: 'first',
          title: 'La cafetería',
          questions: [
            { id: 'food', type: 'choice', label: '¿Más fruta?', options },
            { id: 'price', type: 'choice', label: '¿Menos sal?', options },
          ],
        },
        { id: 'second', questions: [{ id: 'more', type: 'text', label: '¿Algo más?' }] },
      ],
    },
  ],
}
const textOf = (key: string, of = form) => textsOf(of).find((text) => text.key === key)!
const say = (to: Form, key: string, text: string) => translate(to, 'en', textOf(key, to), { text })
const said = (of: Form, key: string) => translationOf(of, 'en', key)?.text
const keysOf = (of: Form) => Object.keys(of.translations?.['en']?.texts ?? {})

describe('to translate', () => {
  test('a language is added, offered and removed', () => {
    const added = addLanguage(form, 'en')
    expect(added.translations).toEqual({ en: { texts: {} } })
    expect(progressOf(added, 'en')).toEqual({ total: 10, missing: 10, old: 0 })
    const offered = offerLanguage(added, 'en', true)
    expect(offered.translations).toEqual({ en: { offered: true, texts: {} } })
    expect(offerLanguage(offered, 'en', false)).toEqual(added)
    expect(removeLanguage(addLanguage(added, 'fr'), 'en').translations).toEqual({ fr: { texts: {} } })
    // As if there had never been any.
    expect(removeLanguage(added, 'en')).toEqual(form)
  })

  test('each text keeps what the original said, and says when it is something else', () => {
    const once = say(form, 'title', 'Survey')
    expect(once.translations).toEqual({ en: { texts: { title: { text: 'Survey', from: 'Encuesta' } } } })
    expect(progressOf(once, 'en')).toEqual({ total: 10, missing: 9, old: 0 })
    const changed: Form = { ...once, title: 'Encuesta del comedor' }
    const title = textOf('title', changed)
    expect(stateOf(title, translationOf(changed, 'en', 'title'))).toBe('old')
    expect(progressOf(changed, 'en')).toEqual({ total: 10, missing: 9, old: 1 })
    const confirmed = confirmTranslation(changed, 'en', title)
    expect(translationOf(confirmed, 'en', 'title')).toEqual({ text: 'Survey', from: 'Encuesta del comedor' })
    expect(progressOf(confirmed, 'en').old).toBe(0)
    // One that comes in a file may not say from what it was translated.
    expect(stateOf(title, { text: 'Survey' })).toBe('done')
    // There is nothing to confirm.
    expect(confirmTranslation(form, 'en', title)).toBe(form)
  })

  test('blank, it is not translated, and the order is the one of the form', () => {
    const all = say(say(say(form, 'title', 'Survey'), 'page.title', 'Your view'), 'title', 'The survey')
    expect(keysOf(all)).toEqual(['title', 'page.title'])
    expect(keysOf(say(all, 'title', '  '))).toEqual(['page.title'])
    expect(readForm(JSON.parse(writeForm(all)))).toMatchObject({ form: all })
  })

  test('with its format, that is of its own words', () => {
    const marks = [{ from: 0, to: 4, bold: true as const }]
    const next = translate(form, 'en', textOf('food.label'), { text: 'More fruit?', marks })
    expect(translationOf(next, 'en', 'food.label')).toEqual({
      text: 'More fruit?',
      format: marks,
      from: '¿Más fruta?',
    })
    expect(translationOf(say(next, 'food.label', 'Fruit?'), 'en', 'food.label')).not.toHaveProperty('format')
  })

  test('what is repeated is found, if it is not translated in another way', () => {
    const yes = 'food.options.yes.label'
    const other = 'price.options.yes.label'
    const agree = say(form, yes, 'Agree')
    expect(repeatedOf(agree, 'en', textOf(yes)).map(({ key }) => key)).toEqual([other])
    const both = say(agree, other, 'Agree')
    expect(repeatedOf(both, 'en', textOf(yes))).toEqual([])
    // It still said the same as this one when this one was changed.
    expect(repeatedOf(both, 'en', textOf(yes), { text: 'Agree' }).map(({ key }) => key)).toEqual([other])
    expect(repeatedOf(say(agree, other, 'Yes'), 'en', textOf(yes), { text: 'Agree' })).toEqual([])
  })
})

describe('what is translated goes with its part', () => {
  const inEnglish = textsOf(form).reduce((next, { key, text }) => say(next, key, `${text} (en)`), form)

  test('to the copy', () => {
    const next = duplicate(inEnglish, 'first')
    const copy = next.pages[0]!.blocks[1]!
    expect(progressOf(next, 'en').missing).toBe(0)
    expect(said(next, `${copy.id}.title`)).toBe('La cafetería (en)')
    expect(said(next, `${copy.questions[0]!.id}.options.no.label`)).toBe('En contra (en)')
    expect(progressOf(duplicate(inEnglish, 'page'), 'en').missing).toBe(0)
  })

  test('when it is moved, and when it is removed', () => {
    expect(moveInside(inEnglish, 'food', 'second').translations).toEqual(inEnglish.translations)
    const next = remove(inEnglish, 'first')
    expect(keysOf(next)).toEqual(['title', 'page.title', 'more.label'])
    // There is always a page.
    expect(remove(inEnglish, 'page')).toBe(inEnglish)
  })

  test('an option that is removed takes its own', () => {
    const next = change(inEnglish, 'food', { options: options.slice(1) })
    expect(keysOf(next)).not.toContain('food.options.yes.label')
    expect(keysOf(next)).toContain('food.options.no.label')
    expect(keysOf(next)).toContain('price.options.yes.label')
    // What is only blank for a while is not removed.
    expect(said(change(inEnglish, 'food', { label: '' }), 'food.label')).toBe('¿Más fruta? (en)')
  })

  test('it is published if somebody can choose it, and only then', () => {
    const { different } = compareForms(form, inEnglish)
    expect(different).toEqual([])
    const offered = offerLanguage(inEnglish, 'en', true)
    expect(compareForms(inEnglish, offered).different).toEqual(['languages'])
    expect(compareForms(offered, say(offered, 'title', 'Survey')).different).toEqual(['languages'])
    // It goes with a question that is added, removed or changed, and that is already said.
    expect(compareForms(offered, duplicate(offered, 'more')).different).toEqual([])
    expect(compareForms(offered, remove(offered, 'more')).different).toEqual([])
    // To confirm it changes nothing for who answers.
    const text = textOf('title', { ...form, title: 'Otra' })
    expect(compareForms(offered, confirmTranslation(offered, 'en', text)).different).toEqual([])
  })
})

describe('where each text is', () => {
  test('the ones of the form, and then the ones of each page', () => {
    // A question can be called as the look is.
    const named: Form = {
      ...form,
      look: { banner: { file: 'a'.repeat(64), width: 9, height: 9, alt: 'Una calle' } },
      pages: [
        ...form.pages,
        {
          id: 'last',
          title: 'Fin',
          blocks: [{ id: 'third', questions: [{ id: 'look', type: 'text', label: '¿Qué ves?' }] }],
        },
      ],
    }
    const places = textsByPage(named).map(({ page, texts }) => [page?.id, texts.map(({ key }) => key)])
    expect(places).toEqual([
      [undefined, ['title', 'look.banner.alt']],
      ['page', textsOf(form).flatMap(({ key }) => (key === 'title' ? [] : [key]))],
      ['last', ['last.title', 'look.label']],
    ])
    const translated = say(say(named, 'look.banner.alt', 'A street'), 'look.label', 'What do you see?')
    expect(keysOf(remove(translated, 'look'))).toEqual(['look.banner.alt'])
  })

  test('an option is of its question', () => {
    const placed = textsByPage(form).flatMap(({ texts }) => texts)
    const headings = Object.fromEntries(placed.map(({ key, heading }) => [key, heading?.key]))
    expect(headings).toMatchObject({
      title: undefined,
      'page.title': undefined,
      'food.label': undefined,
      'food.options.yes.label': 'food.label',
    })
  })
})

/** What goes away between `[-` and `]`, and what comes between `[+` and `]`. */
const seen = (before: string, now: string) =>
  diffOf(before, now)
    .map(({ text, only }) => (only === 'before' ? `[-${text}]` : only === 'now' ? `[+${text}]` : text))
    .join('')

describe('what is different between two texts', () => {
  test.each([
    ['Hasta dos.', 'Hasta tres.', 'Hasta [-dos][+tres].'],
    ['Es gratis.', 'Es gratis, pero hay que apuntarse.', 'Es gratis[+, pero hay que apuntarse].'],
    ['La física del parque', 'La física de los columpios', 'La física [-del parque][+de los columpios]'],
    ['Lo mismo', 'Lo mismo', 'Lo mismo'],
    ['', 'Nuevo', '[+Nuevo]'],
    ['Ni una', '¿Otra cosa?', '[-Ni una][+¿Otra cosa?]'],
  ])('%s → %s', (before, now, expected) => expect(seen(before, now)).toBe(expected))

  test('all the words are there, and a very long one is not compared', () => {
    const [before, now] = ['Uno, dos y tres; y cuatro', 'Dos, uno y cuatro. Y cinco']
    const pieces = diffOf(before, now)
    const without = (other: 'before' | 'now') =>
      pieces
        .filter(({ only }) => only !== other)
        .map(({ text }) => text)
        .join('')
    expect([without('now'), without('before')]).toEqual([before, now])
    const long = 'palabra '.repeat(2000)
    expect(diffOf(long, `${long}más`)).toHaveLength(2)
  })
})
