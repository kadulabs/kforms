import { expect, test } from 'vitest'
import { type FoundEmail, readEmails, withoutEmails } from '../src/index.ts'

const both = ['ana@example.org', 'luis@example.org']

test.each([
  ['one', 'ana@example.org', ['ana@example.org']],
  ['one in each line', 'ana@example.org\r\n\nluis@example.org\n', both],
  [
    'with commas and semicolons',
    'ana@example.org, luis@example.org;eva@example.org',
    [...both, 'eva@example.org'],
  ],
  ['with spaces', 'ana@example.org luis@example.org', both],
  ['as a program of email copies them', 'Ana García <ana@example.org>; "Gil, Luis" <luis@example.org>', both],
  ['the same, with commas', 'García, Ana <ana@example.org>, Luis Gil <luis@example.org>', both],
  ['two columns of a spreadsheet', 'Ana García\tana@example.org\nLuis Gil\tluis@example.org', both],
  ['nothing', ' \n ', []],
])('the addresses of a text: %s', (_, text, expected) => {
  expect(readEmails(text)).toEqual({ emails: expected, wrong: [], repeated: [] })
})

test.each([
  ['a name', 'ana@example.org, Luis Gil', 'Luis Gil'],
  ['one that is not finished', 'ana@example.org luis@example', 'luis@example'],
  ['the titles of a spreadsheet', 'Nombre\tCorreo\nAna\tana@example.org', 'Nombre\tCorreo'],
])('what is not an address is said: %s', (_, text, expected) => {
  expect(readEmails(text)).toEqual({
    emails: ['ana@example.org'],
    wrong: [{ written: expected, line: 1 }],
    repeated: [],
  })
})

const pasted = `ana@example.org
García, Luis <luis@example.org>; ANA@example.org

Luis Gil, eva@example.org, pedro@
Nombre\tCorreo
luis@example.org, sara@example.org`

test('where what is not an address is, and which ones are twice', () => {
  expect(readEmails(pasted)).toEqual({
    emails: ['ana@example.org', 'luis@example.org', 'eva@example.org', 'sara@example.org'],
    wrong: [
      { written: 'Luis Gil', line: 4 },
      { written: 'pedro@', line: 4 },
      { written: 'Nombre\tCorreo', line: 5 },
    ],
    repeated: ['ANA@example.org', 'luis@example.org'],
  })
})

test.each([
  [
    'the ones that are not an address',
    ({ email }: FoundEmail) => !email,
    'ana@example.org\nGarcía, Luis <luis@example.org>; ANA@example.org\n\neva@example.org\nluis@example.org, sara@example.org',
  ],
  [
    'the ones that are repeated',
    ({ isRepeated }: FoundEmail) => isRepeated,
    'ana@example.org\nGarcía, Luis <luis@example.org>\n\nLuis Gil, eva@example.org, pedro@\nNombre\tCorreo\nsara@example.org',
  ],
  [
    'one of them, everywhere',
    ({ email }: FoundEmail) => email === 'luis@example.org',
    'ana@example.org\nANA@example.org\n\nLuis Gil, eva@example.org, pedro@\nNombre\tCorreo\nsara@example.org',
  ],
  ['nothing', () => false, pasted],
])('to take out of the text %s', (_, goes, left) => {
  expect(withoutEmails(pasted, goes)).toBe(left)
})
