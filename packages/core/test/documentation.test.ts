import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import {
  backdrops,
  covers,
  focuses,
  type Form,
  questionTypes,
  readForm,
  reviewForm,
  themes,
} from '../src/index.ts'
import { FormLook } from '../src/look.ts'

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

test('the documentation has all that can be chosen of the look', () => {
  const [, part = ''] = /\n## El aspecto\n(.+?)\n## /s.exec(page) ?? []
  const { banner, logo, background, ...rest } = FormLook.properties
  const properties = [{ banner, logo, background, ...rest }, banner.properties, logo.properties]
  for (const property of properties.flatMap((each) => Object.keys(each)))
    expect(part).toContain(`\n| \`${property}\` |`)
  for (const name of [...themes, ...covers, ...backdrops, ...focuses]) expect(part).toContain(`\`${name}\``)
})
