import { describe, expect, test } from 'vitest'
import {
  addTeam,
  type Answers,
  bringAnswers,
  type Brought,
  canBring,
  type Filled,
  filledIn,
  type Form,
  newForm,
  ownNumber,
  proposeBrought,
  type Question,
  questionsToBring,
} from '../src/index.ts'

const formWith = (...questions: Question[]): Form => {
  const form = newForm('Ayudas de viaje')
  form.pages[0]!.blocks[0]!.questions = questions
  return form
}
const option = (id: string, label: string) => ({ id, label })
const faculty: Question = {
  id: 'faculty',
  type: 'choice',
  label: 'Facultad',
  options: [
    option('law', 'Derecho'),
    option('arts', 'Bellas Artes'),
    { ...option('o', 'Otra'), asksWhich: true },
  ],
}
const costs: Question = {
  id: 'costs',
  type: 'table',
  label: 'Gastos',
  columns: [
    { id: 'what', type: 'text', label: 'Concepto' },
    { id: 'amount', type: 'number', label: 'Importe', unit: '€', decimals: 2 },
    { id: 'kind', type: 'choice', label: 'Tipo', options: [option('a', 'Viaje'), option('b', 'Dieta')] },
  ],
}
const name: Question = { id: 'name', type: 'text', label: 'Nombre' }

const sent = (
  questions: Question[],
  answers: Answers,
): { number: string; filled: Filled[]; language: string } => ({
  number: 'K7QM-2VXD',
  filled: filledIn(questions, answers),
  language: 'es',
})
/** What a question begins with, if it is brought from another one that was answered. */
const brought = (to: Question, from: Question, answer: Answers[string]) =>
  bringAnswers(formWith(to), { [to.id]: from.id }, sent([from], { [from.id]: answer }))[to.id]

describe('what a question of another form can begin with', () => {
  test.each<[string, Question, Question, boolean]>([
    ['a text, with almost anything', name, { id: 'n', type: 'number', label: 'Importe' }, true],
    ['a text, but not with a table', name, costs, false],
    [
      'the same type',
      { id: 'd', type: 'date', label: 'Salida' },
      { id: 'e', type: 'date', label: 'Inicio' },
      true,
    ],
    ['another type', { id: 'd', type: 'date', label: 'Salida' }, name, false],
    [
      'an amount of something else',
      { id: 'a', type: 'number', label: 'Importe', unit: '€' },
      { id: 'b', type: 'number', label: 'Parte', unit: '%' },
      false,
    ],
    [
      'options without any in common',
      { id: 'f', type: 'choice', label: 'Campus', options: [option('n', 'Norte')] },
      faculty,
      false,
    ],
    [
      'something to accept',
      { id: 'c', type: 'consent', label: 'Acepto' },
      { id: 'c', type: 'consent', label: 'Acepto' },
      false,
    ],
    [
      'one that is calculated',
      { id: 't', type: 'number', label: 'Total', calculation: { formula: '1 + 1' } },
      { id: 't', type: 'number', label: 'Total' },
      false,
    ],
  ])('%s', (_what, to, from, can) => {
    expect(canBring(to, from)).toBe(can)
  })
})

describe('what it begins with', () => {
  test('the same answer, or how it is read if it goes to a text', () => {
    const amount: Question = { id: 'amount', type: 'number', label: 'Importe', unit: '€', decimals: 2 }
    expect(brought({ ...amount, id: 'granted' }, amount, 1200.5)).toBe(1200.5)
    expect(brought(name, amount, 1200.5)).toBe('1200,50\u00A0€')
    expect(brought(name, { id: 'd', type: 'date', label: 'Salida' }, '2027-03-15')).toBe('15/03/2027')
    const agrees: Question = { id: 'agrees', type: 'yes-no', label: '¿Vuelves?' }
    expect(brought({ ...agrees, id: 'back' }, agrees, false)).toBe(false)
  })

  test('the option with the same name, whatever its identifier is', () => {
    const other: Question = {
      id: 'centre',
      type: 'choice',
      label: 'Centro',
      options: [option('x1', 'bellas artes '), { ...option('x2', 'Otra'), asksWhich: true }],
    }
    expect(brought(other, faculty, { option: 'arts' })).toEqual({ option: 'x1' })
    expect(brought(other, faculty, { option: 'law' })).toBeUndefined()
    expect(brought(other, faculty, { option: 'o', text: 'Música' })).toEqual({ option: 'x2', text: 'Música' })
    const several: Question = { ...other, type: 'choices' }
    expect(brought(several, faculty, { option: 'arts' })).toEqual([{ option: 'x1' }])
    expect(brought(faculty, { ...faculty, type: 'choices' }, [{ option: 'law' }])).toEqual({ option: 'law' })
    // Of two it would not be known which one is the good one.
    expect(
      brought(faculty, { ...faculty, type: 'choices' }, [{ option: 'law' }, { option: 'arts' }]),
    ).toBeUndefined()
  })

  test('the rows of a table, with the columns that both have', () => {
    const justified: Question = {
      id: 'justified',
      type: 'table',
      label: 'Gastos justificados',
      columns: [
        { id: 'c1', type: 'text', label: 'concepto' },
        { id: 'c2', type: 'number', label: 'Importe', unit: '€', decimals: 2 },
        { id: 'c3', type: 'choice', label: 'Tipo', options: [option('t', 'viaje')] },
        { id: 'c4', type: 'text', label: 'Número de factura', required: true },
      ],
    }
    const rows = [
      { what: 'Tren', amount: 42.5, kind: { option: 'a' } },
      { what: 'Comida', kind: { option: 'b' } },
    ]
    expect(canBring(justified, costs)).toBe(true)
    // The number of each bill is still to be written.
    expect(brought(justified, costs, rows)).toEqual([
      { c1: 'Tren', c2: 42.5, c3: { option: 't' } },
      { c1: 'Comida' },
    ])
  })

  test('the number of what was sent', () => {
    expect(bringAnswers(formWith(name), { name: ownNumber }, sent([], {}))).toEqual({ name: 'K7QM-2VXD' })
  })

  test('nothing of what is no longer there, or is not accepted', () => {
    const chosen: Brought = { name: 'gone', long: 'name', constructor: 'name' }
    const long: Question = { id: 'long', type: 'text', label: 'Resumen', maxLength: 3 }
    expect(bringAnswers(formWith(name, long), chosen, sent([name], { name: 'Ana Ruiz' }))).not.toHaveProperty(
      'name',
    )
  })
})

describe('what is proposed', () => {
  test('what is called the same, what is the same question, and the email', () => {
    const email: Question = { id: 'e1', type: 'email', label: 'Correo' }
    const form = formWith(faculty, name, email, { id: 'notes', type: 'text', label: 'Observaciones' })
    const next = formWith(
      { id: 'who', type: 'text', label: 'nombre' },
      { id: 'notes', type: 'text', label: 'Notas' },
      { id: 'mail', type: 'email', label: 'Dónde te avisamos' },
      { id: 'bills', type: 'file', label: 'Facturas' },
      { id: 'reason', type: 'text', label: 'Motivo' },
    )
    expect(proposeBrought(form, next)).toEqual({ who: 'name', notes: 'notes', mail: 'e1' })
  })

  test('of two emails it is not known which one', () => {
    const emails: Question[] = ['yours', 'theirs'].map((id) => ({ id, type: 'email', label: id }))
    expect(
      proposeBrought(formWith(...emails), formWith({ id: 'mail', type: 'email', label: 'Correo' })),
    ).toEqual({})
  })

  test('of what the unit fills in, only what is read by who sent it', () => {
    const form = addTeam(formWith(name))
    form.team!.blocks[0]!.questions = [
      { id: 'granted', type: 'number', label: 'Importe concedido', told: true },
      { id: 'points', type: 'number', label: 'Puntos' },
    ]
    expect(questionsToBring(form).map(({ id }) => id)).toEqual(['name', 'granted'])
  })
})
