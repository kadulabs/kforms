import { expect, test } from 'vitest'
import { readEmails } from '../src/index.ts'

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
  ['the same one twice', 'Ana@example.org, ana@example.org', ['Ana@example.org']],
  ['nothing', ' \n ', []],
])('the addresses of a text: %s', (_, text, expected) => {
  expect(readEmails(text)).toEqual({ emails: expected, wrong: [] })
})

test.each([
  ['a name', 'ana@example.org, Luis Gil', ['Luis Gil']],
  ['one that is not finished', 'ana@example.org luis@example', ['luis@example']],
  ['the titles of a spreadsheet', 'Nombre\tCorreo\nAna\tana@example.org', ['Nombre\tCorreo']],
])('what is not an address is said: %s', (_, text, expected) => {
  expect(readEmails(text)).toEqual({ emails: ['ana@example.org'], wrong: expected })
})
