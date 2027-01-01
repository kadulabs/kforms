import type { Question } from '@kaduforms/core'
import { expect, test } from 'vitest'
import { shapeOf } from '../src/fill/width.ts'

const options = (total: number, length: number) =>
  Array.from({ length: total }, (_, index) => ({ id: `o${index}`, label: 'x'.repeat(length) }))
const video = { url: 'https://video.example.org/a', title: 'Un paseo' }
const image = { sha256: 'a'.repeat(64), width: 800, height: 600, alt: 'Un plano' }
/** The last one has none. */
const withImages = (total: number) =>
  options(total, 10).map((option, index) => (index < total - 1 ? { ...option, image } : option))
const label = 'Mostrador'
const date = (title: number, help?: number) =>
  shapeOf({
    id: 'one',
    type: 'date',
    label: 'x'.repeat(title),
    ...(help !== undefined && { help: 'x'.repeat(help) }),
  })

test.each<[string, Omit<Question, 'id'>, string, string?]>([
  ['a long text', { type: 'text', label, multiline: true }, 'full'],
  ['a text', { type: 'text', label }, 'half'],
  ['a very short text', { type: 'text', label, maxLength: 20 }, 'quarter'],
  ['an email', { type: 'email', label }, 'half'],
  ['a document', { type: 'identity', label }, 'quarter'],
  ['a bank account', { type: 'iban', label }, 'half'],
  ['a number', { type: 'number', label }, 'quarter'],
  [
    'a formula, that is shorter than how it is read',
    {
      type: 'number',
      label: 'x'.repeat(200),
      format: { label: [{ from: 0, to: 200, math: '\\sqrt{x+1}' }] },
    },
    'quarter',
  ],
  [
    'a formula in its own line',
    { type: 'number', label, format: { label: [{ from: 0, to: 4, math: 'x', ownLine: true }] } },
    'full',
  ],
  ['a date', { type: 'date', label }, 'quarter'],
  ['yes or no', { type: 'yes-no', label }, 'quarter'],
  ['a short list', { type: 'choice', label, dropdown: true, options: options(9, 26) }, 'quarter'],
  ['a long list', { type: 'choice', label, dropdown: true, options: options(9, 27) }, 'half'],
  ['several of a short list', { type: 'choices', label, dropdown: true, options: options(20, 9) }, 'half'],
  ['two short options', { type: 'choice', label, options: options(2, 30) }, 'half', 'short'],
  ['three short options', { type: 'choice', label, options: options(3, 30) }, 'wide', 'short'],
  ['four short options', { type: 'choices', label, options: options(4, 30) }, 'half', 'short'],
  ['seven short options', { type: 'choices', label, options: options(7, 30) }, 'full', 'short'],
  ['options of a certain length', { type: 'choice', label, options: options(2, 31) }, 'wide', 'medium'],
  ['long options', { type: 'choice', label, options: options(2, 51) }, 'full', 'long'],
  ['a scale by rows', { type: 'matrix', label, rows: options(3, 20), options: options(5, 10) }, 'full'],
  ['a file', { type: 'file', label }, 'half'],
  ['two images to choose from', { type: 'choice', label, options: withImages(2) }, 'half', 'images'],
  ['three images', { type: 'choices', label, options: withImages(3) }, 'wide', 'images'],
  ['four images', { type: 'choice', label, options: withImages(4) }, 'full', 'images'],
  ['images that are not seen', { type: 'choice', label, dropdown: true, options: withImages(4) }, 'quarter'],
  ['yes or no with an image', { type: 'yes-no', label, image }, 'half'],
  ['yes or no with a document', { type: 'yes-no', label, documents: [] }, 'half'],
  ['yes or no with a video', { type: 'yes-no', label, video }, 'half'],
  ['a wide image', { type: 'date', label, image: { ...image, wide: true } }, 'full'],
  ['something to put in order', { type: 'ranking', label, options: options(4, 20) }, 'half'],
])('%s', (_, question, width, size) => {
  expect(shapeOf({ id: 'one', ...question } as Question)).toEqual({
    width,
    ...(size && { options: size }),
    isHelpBeside: false,
  })
})

test('a title that does not fit takes more room', () => {
  expect([37, 38, 76, 77].map((title) => date(title).width)).toEqual(['quarter', 'half', 'half', 'full'])
})

test('the help goes beside the title if both fit in half a line', () => {
  expect(date(20, 16)).toEqual({ width: 'quarter', isHelpBeside: true })
  expect(date(20, 17)).toEqual({ width: 'half', isHelpBeside: true })
  // Then it goes under the title, on as many lines as it needs.
  expect(date(20, 56)).toEqual({ width: 'quarter', isHelpBeside: false })
})
