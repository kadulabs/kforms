import { readdirSync } from 'node:fs'
import { blanksOf, type Form, newForm, readForm, reviewForm } from '@kaduforms/core'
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
