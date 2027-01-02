import { readdirSync } from 'node:fs'
import {
  blanksOf,
  checkAnswers,
  type Form,
  letterIn,
  newForm,
  onDay,
  readForm,
  reviewForm,
  seenWith,
} from '@kaduforms/core'
import { describe, expect, test } from 'vitest'
import { secretsAskedIn } from '../src/publish/secrets.ts'
import { formFrom, templates, templateUses } from '../src/templates/index.ts'
import { copyOf } from '../src/templates/shared.ts'

describe.each(templates)('the template $name', (template) => {
  const { form } = template

  test('is a form that could be published as it is', () => {
    expect(readForm(form)).toEqual({ form })
    expect(reviewForm(form)).toEqual([])
    expect(secretsAskedIn(form)).toEqual([])
  })

  test('says what it is for, and what its person has to write', () => {
    expect(form.summary).toMatch(/^.{20,100}\.$/)
    expect(blanksOf(form).map(({ key }) => key)).toEqual(expect.arrayContaining(['responsible', 'contact']))
  })

  test('does not give its sentence to the form', () => {
    expect(formFrom(template, 'La mía')).toEqual({ ...form, title: 'La mía', summary: '' })
  })
})

test('the one of the expenses of a trip does the sums', () => {
  const { form } = templates.find(({ name }) => name === 'travel-expenses')!
  const spent = {
    receipts: [
      { what: 'Hotel', kind: { option: 'lodging' }, amount: 120.5 },
      { what: 'Cena', kind: { option: 'meals' }, amount: 19.5 },
    ],
    drove: true,
    drives: [{ from: 'Casa', to: 'El congreso', distance: 100 }],
  }
  const sumsOf = (values: object) => {
    const { total, due } = checkAnswers(form, { ...values }).answers
    return [total, due]
  }
  const warnsOf = (values: object) =>
    seenWith(form, { ...values }).pages.flatMap(({ blocks }) => blocks.filter(({ notice }) => notice)).length
  expect(sumsOf(spent)).toEqual([166, 166])
  expect(sumsOf({ ...spent, drove: false, advance: 100 })).toEqual([140, 40])
  expect(sumsOf({ drove: false })).toEqual([undefined, undefined])
  expect(sumsOf({ ...spent, advance: 200 })).toEqual([166, -34])
  // Exactly what was spent is not more.
  expect([0, 166, 200].map((advance) => warnsOf({ ...spent, advance }))).toEqual([0, 0, 1])
})

describe('the one of the grants', () => {
  const { form } = templates.find(({ name }) => name === 'grants')!
  const answersOf = (values: object) => checkAnswers(onDay(form, '2027-03-15'), { ...values }).answers
  const book = { title: 'Un libro', year: 2025, kind: { option: 'book' } }
  const stops = (values: object) =>
    seenWith(form, { ...values }).pages.some(({ blocks }) => blocks.some(({ notice }) => notice === 'stop'))
  const pointsOf = (values: object) => {
    const all = answersOf(values)
    return ['publication-points', 'talk-points', 'teaching-points', 'merit-points'].map((id) => all[id])
  }

  test('gives its points to each merit, up to what fits in its part', () => {
    const talk = { title: 'Un congreso', year: 2024, kind: { option: 'poster' } }
    expect(
      pointsOf({ publications: [book, { ...book, kind: { option: 'article' } }], talks: [talk] }),
    ).toEqual([13, 2, undefined, 15])
    expect(pointsOf({ publications: Array.from({ length: 6 }, () => book), teaching: 5 })).toEqual([
      40,
      undefined,
      20,
      60,
    ])
  })

  test('does not count what is more than five years old', () => {
    expect(
      pointsOf({
        publications: [
          { ...book, year: 2022 },
          { ...book, year: 2021 },
        ],
      }),
    ).toEqual([8, undefined, undefined, 8])
  })

  test('does not let in who does not meet the requirements', () => {
    expect(stops({ contract: true, 'first-time': true })).toBe(false)
    expect(stops({ contract: false, 'first-time': true })).toBe(true)
    expect(stops({ contract: true, 'first-time': false })).toBe(true)
  })
})

describe('the one of the certificates', () => {
  const { form, delivered } = templates.find(({ name }) => name === 'certificate')!
  const readWith = (values: object) => {
    const { answers, problems } = checkAnswers(form, { ...delivered, ...values })
    const { parts } = letterIn(form.letters![0]!, 'es', {
      form,
      sent: { form, answers },
      filled: {},
      number: 'K7QM-2VXD',
      sentOn: '2027-03-22',
      isForPerson: true,
    })
    const lines = parts.flatMap((part) =>
      'lines' in part ? part.lines.map((runs) => runs.map(({ text }) => text).join('')) : [],
    )
    return { problems, says: lines.find((line) => line.startsWith('certifica')) }
  }

  test('is the only one that nobody answers', () => {
    expect(templates.filter((each) => each.delivered).map(({ name }) => name)).toEqual(['certificate'])
  })

  test('is seen with the data of somebody', () => {
    expect(readWith({})).toEqual({
      problems: [],
      says: 'certifica que Ana García López ha asistido al curso Primeros auxilios, de 20\u00a0h, impartido del 15 al 19 de marzo de 2027, y lo ha superado.',
    })
  })

  test('only says what is known', () => {
    expect(readWith({ identity: '12345678z', passed: undefined, hours: 1.5 })).toEqual({
      problems: [],
      says: 'certifica que Ana García López, con documento de identidad 12345678Z, ha asistido al curso Primeros auxilios, de 1,5\u00a0h, impartido del 15 al 19 de marzo de 2027.',
    })
  })
})

test('each file is in the list, once and with its own name', () => {
  const files = readdirSync(new URL('../src/templates/', import.meta.url))
  const names = templates.map(({ name }) => `${name}.json`)
  expect(names.toSorted()).toEqual(files.filter((name) => name.endsWith('.json')).toSorted())
  expect(new Set(templates.map(({ form }) => form.title)).size).toBe(templates.length)
})

test('there is one for each thing', () => {
  expect(new Set(templates.map(({ use }) => use))).toEqual(new Set(templateUses))
})

describe('a copy of the form of somebody else', () => {
  const original: Form = {
    ...newForm('Incidencias'),
    summary: 'Lo que no funciona en un aula.',
    responsible: 'Servicio de aulas',
    contact: 'aulas@example.org',
    look: { theme: 'forest' },
    translations: {
      en: {
        offered: true,
        texts: {
          title: { text: 'Incidents', from: 'Incidencias' },
          responsible: { text: 'Classroom service', from: 'Servicio de aulas' },
          contact: { text: 'Write to the classroom service', from: 'Escribe al servicio de aulas' },
        },
      },
    },
  }

  test('has everything, but who it is of is left to be written', () => {
    const copy = copyOf(original, 'Averías')
    expect(copy).toEqual({
      ...original,
      title: 'Averías',
      responsible: '[Tu unidad]',
      contact: '[tu correo]',
      translations: { en: { offered: true, texts: { title: { text: 'Incidents', from: 'Incidencias' } } } },
    })
    expect(readForm(copy)).toEqual({ form: copy })
    expect(blanksOf(copy).map(({ key }) => key)).toEqual(['responsible', 'contact'])
  })

  test('says nothing of who it is of, if the original did not', () => {
    const form = newForm('Encuesta')
    expect(copyOf({ ...form, contact: ' ' }, 'Otra')).toEqual({ ...form, contact: ' ', title: 'Otra' })
  })
})
