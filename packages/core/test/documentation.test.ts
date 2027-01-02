import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import {
  backdrops,
  covers,
  focuses,
  type Form,
  columnTypeNames,
  questionTypes,
  readForm,
  reviewForm,
  themes,
} from '../src/index.ts'
import { FormLook } from '../src/look.ts'
import { Letter, submissionData } from '../src/letter.ts'
import { columnSchemas } from '../src/questions/table.ts'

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
    'moreHelp',
    'format',
    'image',
    'video',
    'documents',
    'required',
    'requiredIf',
    'message',
    'fixed',
    'showIf',
    'points',
    'answerKey',
    'told',
    'forStates',
  ]
  expect(row).toBeDefined()
  const written = [...(row?.split('|')[3] ?? '').matchAll(/`(\w+)`/g)].map(([, property]) => property)
  expect(written.toSorted()).toEqual(
    Object.keys(type.schema.properties)
      .filter((property) => !common.includes(property))
      .toSorted(),
  )
  for (const property of common) expect(page).toContain(`\n| \`${property}\` |`)
})

test('the documentation has all that can be said of the right answer', () => {
  const [, part = ''] = /\n## Los cuestionarios\n(.+?)\n## /s.exec(page) ?? []
  for (const [name, { schema }] of Object.entries(questionTypes)) {
    const row = part.split('\n').find((line) => line.startsWith(`| \`${name}\` |`))
    const written = [...(row?.split('|')[2] ?? '').matchAll(/`(\w+)`/g)].map(([, property]) => property!)
    const properties = 'answerKey' in schema.properties ? schema.properties.answerKey.properties : {}
    expect([name, ...written, ...(row ? ['format'] : [])].toSorted()).toEqual(
      [name, ...Object.keys(properties)].toSorted(),
    )
    for (const property of Object.keys(properties)) expect(part).toContain(`\n| \`${property}\` |`)
  }
  const [, example = ''] = /```json\n(.+?)\n```/s.exec(part) ?? []
  const form = { schemaVersion: 1, language: 'es', title: 'Seguridad', quiz: true, pages: [page1(example)] }
  expect(readForm(form)).toEqual({ form })
  expect(reviewForm(form as unknown as Form)).toEqual([])
})
const page1 = (question: string) => ({
  id: 'lab',
  title: '',
  blocks: [{ id: 'basics', questions: [JSON.parse(question)] }],
})

test('the documentation has all that a column of a table can have', () => {
  const [, part = ''] = /\n## Las tablas\n(.+?)\n## /s.exec(page) ?? []
  for (const type of columnTypeNames) {
    const row = part.split('\n').find((line) => line.startsWith(`| \`${type}\` |`))
    const written = [...(row?.split('|')[2] ?? '').matchAll(/`(\w+)`/g)].map(([, property]) => property)
    const own = Object.keys(columnSchemas[type].properties).filter(
      (name) => !['required', 'type'].includes(name),
    )
    expect(own, type).toEqual(expect.arrayContaining(written))
    expect(['id', 'label', ...written], type).toEqual(expect.arrayContaining(own))
  }
  const [, example = ''] = /```json\n(.+?)\n```/s.exec(part) ?? []
  const form = { schemaVersion: 1, language: 'es', title: 'Viaje', pages: [page1(example)] }
  expect(readForm(form)).toEqual({ form })
  expect(reviewForm(form as unknown as Form)).toEqual([])
})

test('the documentation has all that can be chosen of the look', () => {
  const [, part = ''] = /\n## El aspecto\n(.+?)\n## /s.exec(page) ?? []
  const { banner, logo, background, ...rest } = FormLook.properties
  const properties = [{ banner, logo, background, ...rest }, banner.properties, logo.properties]
  for (const property of properties.flatMap((each) => Object.keys(each)))
    expect(part).toContain(`\n| \`${property}\` |`)
  for (const name of [...themes, ...covers, ...backdrops, ...focuses]) expect(part).toContain(`\`${name}\``)
})

test('the documentation has all that a letter can have, and all that can be put in it', () => {
  const [, part = ''] = /\n## Los documentos con los datos puestos\n(.+?)\n## /s.exec(page) ?? []
  for (const property of Object.keys(Letter.properties)) expect(part).toContain(`\n| \`${property}\` |`)
  for (const datum of submissionData) expect(part).toContain(`\`{$${datum}}\``)
  const [, example = ''] = /```json\n(.+?)\n```/s.exec(part) ?? []
  const questions = ['name', 'city', 'phone'].map((id) => ({ id, type: 'text', label: id }))
  const blocks = [{ id: 'trip', questions: [...questions, { id: 'day', type: 'date', label: 'day' }] }]
  const form = {
    schemaVersion: 1,
    language: 'es',
    title: 'Salidas',
    request: true,
    pages: [{ id: 'one', title: '', blocks }],
    ...JSON.parse(example),
  }
  expect(readForm(form)).toEqual({ form })
  expect(reviewForm(form as unknown as Form)).toEqual([])
})
