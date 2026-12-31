import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { type Form, questionTypes, readForm, reviewForm } from '../src/index.ts'

const page = readFileSync(new URL('../../../docs/development/form-format.md', import.meta.url), 'utf8')

test('the example of the documentation is right', () => {
  const [, example = ''] = /```json\n(.+?)\n```/s.exec(page) ?? []
  const form = JSON.parse(example) as Form
  expect(readForm(form)).toEqual({ form })
  expect(reviewForm(form)).toEqual([])
})

test.each(Object.entries(questionTypes))('the documentation has all the properties of %s', (name, type) => {
  const row = page.split('\n').find((line) => line.startsWith(`| \`${name}\` |`))
  const common = [
    'id',
    'type',
    'label',
    'help',
    'format',
    'image',
    'video',
    'required',
    'message',
    'fixed',
    'showIf',
  ]
  const written = [...(row?.split('|')[3] ?? '').matchAll(/`(\w+)`/g)].map(([, property]) => property)
  expect(written.toSorted()).toEqual(
    Object.keys(type.schema.properties)
      .filter((property) => !common.includes(property))
      .toSorted(),
  )
  for (const property of common) expect(page).toContain(`\n| \`${property}\` |`)
})
