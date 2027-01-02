import { describe, expect, test } from 'vitest'
import { withRowResults } from '../src/calculation/rows.ts'
import { checkAnswers, type Form, mostRows, type Question } from '../src/index.ts'

// Anybody can send whatever it wants, also without the page. Nothing of it can take so long that nobody else is attended.

const formWith = (...questions: Question[]): Form => ({
  schemaVersion: 1,
  language: 'es',
  title: 'Encuesta',
  pages: [{ id: 'page', title: '', blocks: [{ id: 'block', questions }] }],
})
const many = 300_000
const longOnes = {
  spaces: `a${' '.repeat(many)}b`,
  lines: `a${' \n'.repeat(many)}b`,
  dots: `a${'.'.repeat(many)}b`,
  quotes: `${'"'.repeat(many)}b${'"'.repeat(many)}c`,
  letters: 'a'.repeat(many),
}
describe.each(Object.entries(longOnes))('a text with a lot of %s', (_name, value) => {
  test.each<Question>([
    { id: 'it', type: 'text', label: 'Nombre' },
    { id: 'it', type: 'text', label: 'Nombre', multiline: true },
    { id: 'it', type: 'text', label: 'Nombre', pattern: { rule: 'digits', length: 8 } },
    { id: 'it', type: 'email', label: 'Correo' },
    { id: 'it', type: 'phone', label: 'Teléfono' },
    { id: 'it', type: 'web', label: 'Página' },
    { id: 'it', type: 'identity', label: 'DNI' },
    { id: 'it', type: 'postcode', label: 'Código postal' },
    { id: 'it', type: 'iban', label: 'Cuenta' },
    { id: 'it', type: 'number', label: 'Número' },
    { id: 'it', type: 'date', label: 'Día' },
    { id: 'it', type: 'time', label: 'Hora' },
  ] as Question[])('is checked soon in $type', (question) => {
    const start = performance.now()
    checkAnswers(formWith(question), { it: value })
    expect(performance.now() - start).toBeLessThan(2000)
  })
})

test('a table with too many rows is not calculated', () => {
  const table: Extract<Question, { type: 'table' }> = {
    id: 'it',
    type: 'table',
    label: 'Gastos',
    columns: [
      { id: 'many', type: 'number', label: 'Cuántos' },
      { id: 'double', type: 'number', label: 'El doble', calculation: { formula: '{many} * 2' } },
    ],
  }
  const rows = Array.from({ length: mostRows + 1 }, () => ({ many: 1 }))
  const around = { find: () => undefined }
  expect(withRowResults(table, rows, around)).toBe(table)
  expect(withRowResults(table, rows.slice(1), around)).not.toBe(table)
})
