import { readdirSync } from 'node:fs'
import { blanksOf, readForm, reviewForm } from '@kforms/core'
import { describe, expect, test } from 'vitest'
import { formFrom, templates, templateUses } from '../src/templates/index.ts'

describe.each(templates)('the template $name', (template) => {
  const { form } = template

  test('is a form that could be published as it is', () => {
    expect(readForm(form)).toEqual({ form })
    expect(reviewForm(form)).toEqual([])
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
