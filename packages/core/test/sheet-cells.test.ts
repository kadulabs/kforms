import { describe, expect, test } from 'vitest'
import { type Answers, type Form, readSheetRow, type SheetCell, teamColumnsOf } from '../src/index.ts'

const options = (...labels: string[]) => labels.map((label, index) => ({ id: `o${index + 1}`, label }))

const form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Ayudas de viaje',
  pages: [
    {
      id: 'p',
      title: '',
      blocks: [{ id: 'b', questions: [{ id: 'nights', type: 'number', label: 'Noches' }] }],
    },
  ],
  team: {
    id: 'team',
    title: '',
    blocks: [
      {
        id: 'unit',
        questions: [
          { id: 'file', type: 'text', label: 'Expediente' },
          { id: 'amount', type: 'number', label: 'Importe', unit: '€', decimals: 2, told: true },
          { id: 'paid', type: 'date', label: 'Pagada' },
          { id: 'at', type: 'time', label: 'Cita' },
          { id: 'ok', type: 'yes-no', label: 'Está todo' },
          {
            id: 'why',
            type: 'choice',
            label: 'Motivo',
            options: [
              ...options('Congreso', 'Estancia, larga'),
              { id: 'other', label: 'Otro', asksWhich: true },
            ],
          },
          {
            id: 'papers',
            type: 'choices',
            label: 'Papeles',
            options: [
              ...options('Factura', 'Billete, de ida', 'Billete'),
              { id: 'other', label: 'Otro', asksWhich: true },
            ],
          },
          {
            id: 'opinion',
            type: 'matrix',
            label: 'Valoración',
            rows: [
              { id: 'r1', label: 'Interés' },
              { id: 'r2', label: 'Coste' },
            ],
            options: options('Bajo', 'Alto'),
          },
          { id: 'code', type: 'postcode', label: 'Código postal' },
          { id: 'level', type: 'rating', label: 'Prioridad' },
          { id: 'order', type: 'ranking', label: 'Orden', options: options('A', 'B') },
          { id: 'total', type: 'number', label: 'Total', calculation: { formula: '{nights} * 2' } },
          {
            id: 'rows',
            type: 'table',
            label: 'Gastos',
            columns: [{ id: 'c', type: 'text', label: 'Concepto' }],
          },
          { id: 'reason', type: 'text', label: 'Por qué no', showIf: { question: 'ok', answers: ['no'] } },
        ],
      },
    ],
  },
} as unknown as Form
const sent = { form, answers: { nights: 2 } }

const read = (cells: Record<string, SheetCell>, before: Answers = {}) =>
  readSheetRow(form, sent, before, cells)
const valueOf = (column: string, cell: SheetCell, before: Answers = {}) =>
  read({ [column]: cell }, before)?.values[column.split('.')[0]!]

test('there is a column for what somebody can write in a cell', () => {
  expect(teamColumnsOf(form).map(({ id }) => id)).toEqual([
    'file',
    'amount',
    'paid',
    'at',
    'ok',
    'why',
    'papers',
    'opinion.r1',
    'opinion.r2',
    'code',
    'level',
    'reason',
  ])
  expect(
    teamColumnsOf(form)
      .filter(({ isTold }) => isTold)
      .map(({ id }) => id),
  ).toEqual(['amount'])
})

describe('what is read in a cell', () => {
  test.each<[string, SheetCell, unknown]>([
    ['file', '2027/014', '2027/014'],
    ['file', 2027014, '2027014'],
    ['file', true, 'Sí'],
    ['amount', 300, 300],
    ['amount', 0.1 + 0.2, 0.3],
    ['amount', '1.500,50', 1500.5],
    ['amount', '300 €', 300],
    ['amount', 'mil', 'mil'],
    ['paid', '2027-03-15', '2027-03-15'],
    ['paid', '2027-03-15 10:30', '2027-03-15'],
    ['paid', '15/3/2027', '2027-03-15'],
    ['paid', '15-03-2027', '2027-03-15'],
    ['paid', 'mañana', 'mañana'],
    ['at', '9:30', '9:30'],
    ['at', '09:30:00', '09:30'],
    ['ok', true, true],
    ['ok', 'Sí', true],
    ['ok', 'NO', false],
    ['ok', 'quizá', 'quizá'],
    ['why', 'congreso', { option: 'o1' }],
    ['why', 'Estancia, larga', { option: 'o2' }],
    ['why', 'Otro: una visita', { option: 'other', text: 'una visita' }],
    ['why', 'Vacaciones', 'Vacaciones'],
    ['papers', 'Factura, Billete', [{ option: 'o1' }, { option: 'o3' }]],
    ['papers', 'Billete, de ida; Factura', [{ option: 'o2' }, { option: 'o1' }]],
    [
      'papers',
      'Factura, Otro: un tique, firmado',
      [{ option: 'o1' }, { option: 'other', text: 'un tique, firmado' }],
    ],
    ['papers', 'Factura, Carta', ['Factura, Carta']],
    ['opinion.r2', 'alto', { r2: 'o2' }],
    ['opinion.r2', 'Medio', { r2: 'Medio' }],
    ['code', 8001, '08001'],
    ['code', '47001', '47001'],
    ['level', '4', 4],
  ])('of %s, %j', (column, cell, value) => {
    expect(valueOf(column, cell)).toEqual(value)
  })
})

test('names that are a part of others, many times', () => {
  const papers = { id: 'papers', type: 'choices', label: 'Papeles', options: options('A', 'A, A') } as const
  const long: Form = { ...form, team: { ...form.team!, blocks: [{ id: 'unit', questions: [papers] }] } }
  const cell = `${'A, '.repeat(90)}B`
  expect(readSheetRow(long, { form: long, answers: {} }, {}, { papers: cell })?.values).toEqual({
    papers: [cell],
  })
})

describe('what is not new', () => {
  const before: Answers = {
    file: 'A  1',
    amount: 300,
    paid: '2027-03-15',
    ok: true,
    why: { option: 'other', text: 'una visita' },
    papers: [{ option: 'o1' }, { option: 'o3' }],
    opinion: { r1: 'o1' },
  }

  test.each<[string, Record<string, SheetCell>]>([
    ['nothing', {}],
    ['blank cells', { file: '', amount: '  ' }],
    [
      'what was downloaded',
      {
        file: 'A 1',
        amount: 300,
        paid: '2027-03-15',
        ok: 'Sí',
        why: 'Otro: una visita',
        papers: 'Factura, Billete',
        'opinion.r1': 'Bajo',
        'opinion.r2': '',
      },
    ],
    ['the same in another way', { amount: '300,00 €', paid: '15/03/2027', ok: true }],
  ])('%s', (_what, cells) => {
    expect(read(cells, before)).toBeUndefined()
  })

  test('the rest stays as it was, also the other rows of a scale', () => {
    expect(read({ 'opinion.r2': 'Alto', amount: 250 }, before)?.values).toEqual({
      ...before,
      amount: 250,
      opinion: { r1: 'o1', r2: 'o2' },
    })
  })
})

test('what is not asked with the other answers', () => {
  expect(read({ reason: 'Falta la factura', ok: 'No' })?.notAsked).toEqual([])
  expect(read({ reason: 'Falta la factura' })?.notAsked).toEqual(['reason'])
  expect(read({ reason: 'Falta la factura' }, { ok: true })?.notAsked).toEqual(['reason'])
  expect(read({ file: '1' }, { ok: false })?.notAsked).toEqual([])
})
