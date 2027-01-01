import {
  type Form,
  functionNames,
  newForm,
  type Question,
  type TableColumn,
  writeForm,
} from '@kaduforms/core'
import { describe, expect, test } from 'vitest'
import { branchProblems, calculatedBy } from '../src/edit/branches.ts'
import { faultText, formulaNames, functionGroups, type Table, usedIn } from '../src/edit/formula-names.ts'

const rooms = [
  { id: 'single', label: 'Individual' },
  { id: 'double', label: 'Doble' },
]
const questions: Question[] = [
  { id: 'nights', type: 'number', label: '¿Cuántas noches?' },
  { id: 'room', type: 'choice', label: '¿Qué habitación?', options: rooms },
  { id: 'from', type: 'date', label: 'Primer día' },
  { id: 'price', type: 'number', label: 'Precio [por noche]' },
  { id: 'price-too', type: 'number', label: 'Precio [por noche]' },
]
const total = (formula: string): Question => ({
  id: 'total',
  type: 'number',
  label: 'Importe',
  decimals: 2,
  calculation: { formula },
})
const withQuestions = (...all: Question[]): Form => ({
  ...newForm('Viaje'),
  pages: [{ id: 'p1', title: 'El viaje', blocks: [{ id: 'b1', questions: all }] }],
})
const form = withQuestions(...questions)
const names = formulaNames(form)
const wrong = (formula: string, after: Question[] = []) => {
  const whole = withQuestions(...questions, total(formula), ...after)
  return branchProblems(whole).get('total')
}

describe('a formula, as who writes it reads it', () => {
  test.each([
    ['{nights} * 60.5', '[¿Cuántas noches?] * 60,5'],
    ['if({room:double}, 1, 0)', 'SI([¿Qué habitación?: Doble]; 1; 0)'],
    ['daysBetween({from}, today()) + 1', 'DÍAS.ENTRE([Primer día]; HOY()) + 1'],
    ['"Del " & {from} & ", ""fuera"""', '"Del " & [Primer día] & ", ""fuera"""'],
    // A name cannot have another pair of brackets inside, and two cannot be the same one.
    ['{price} + {price-too}', '[Precio (por noche)] + [Precio (por noche) (2)]'],
    ['{nights} <>\n  3', '[¿Cuántas noches?] <>\n  3'],
  ])('%s', (kept, shown) => {
    expect(names.shown(kept)).toBe(shown)
    expect(names.kept(shown)).toBe(kept)
  })

  test.each([
    // Without the signs, the capital letters or the accents that it takes longer to write.
    ['[cuantas noches] * 60,5', '{nights} * 60.5'],
    ['si([que habitacion : doble]; 1; 0)', 'if({room:double}, 1, 0)'],
    ['dias.entre([PRIMER DÍA]; hoy())', 'daysBetween({from}, today())'],
    // As it comes from another program.
    ['1.250,5 × 2 ÷ 4 − 1', '1250.5 * 2 / 4 - 1'],
    ['1.5 + 2', '1.5 + 2'],
    ['«hola» & “adiós”', '"hola" & "adiós"'],
    ['[noches] ≥ 3', '[noches] >= 3'],
  ])('what is written by hand: %s', (written, kept) => {
    expect(names.kept(written)).toBe(kept)
  })

  test('what is half written stays as it is', () => {
    for (const written of ['[¿Cuántas', 'SI(', '"sin cerrar', '2 *', '[noches] *', '@', ''])
      expect(names.shown(names.kept(written))).toBe(written)
  })

  test('a name that is too long is cut, and is still of one question', () => {
    const label = 'Número total de horas que dedicarías a la semana a este proyecto si te lo conceden'
    const { shown, kept } = formulaNames(
      withQuestions({ id: 'hours', type: 'number', label }, { id: 'other', type: 'number', label }),
    )
    expect(shown('{other}')).toMatch(/^\[Número total .*… \(2\)\]$/)
    expect(kept(shown('{other}'))).toBe('{other}')
  })

  test('an answer of a question that is gone', () => {
    expect(names.shown('{gone} + 1')).toBe('[pregunta que ya no existe] + 1')
  })
})

describe('the columns of a table', () => {
  const columns: TableColumn[] = [
    { id: 'what', type: 'text', label: 'Concepto' },
    { id: 'amount', type: 'number', label: 'Importe' },
    { id: 'blank', type: 'date', label: '' },
  ]
  const costs = { id: 'costs', type: 'table', label: 'Gastos', columns } as Question
  const faultOf = (formula: string) => {
    const question = total(formula)
    return faultText(withQuestions(costs, question), question)
  }

  test('are named after it, as the options', () => {
    const { shown, kept } = formulaNames(withQuestions(costs))
    expect(shown('sum({costs:amount}) / count({costs})')).toBe('SUMA([Gastos: Importe]) / CONTAR([Gastos])')
    expect(shown('max({costs:blank})')).toBe('MAX([Gastos: Columna sin nombre])')
    expect(kept('suma([gastos:importe])')).toBe('sum({costs:amount})')
  })

  test.each([
    ['sum({costs:amount})', undefined],
    [
      '{costs:amount} * 2',
      'Ahí hay un número en cada fila. Júntalo con una función: SUMA, PROMEDIO, MIN, MAX o CONTAR',
    ],
    [
      '{costs:amount}',
      'Ahí hay un número en cada fila. Júntalo con una función: SUMA, PROMEDIO, MIN, MAX o CONTAR',
    ],
    ['sum({costs:what})', 'Con SUMA hace falta un número, y hay un texto en cada fila'],
    ['sum({costs})', 'Con SUMA hace falta un número, y hay las filas de una tabla'],
    ['sum({costs:gone})', '«Gastos» ya no tiene una de las opciones o de las columnas que usa'],
  ])('%s', (formula, what) => {
    expect(faultOf(formula)).toBe(what)
  })
})

describe('in a column of a table', () => {
  const columns = [
    { id: 'transport', type: 'choice', label: 'Transporte', options: [{ id: 'car', label: 'Coche' }] },
    { id: 'distance', type: 'number', label: 'Kilómetros' },
    { id: 'nights', type: 'number', label: 'Otras noches' },
    { id: 'cost', type: 'number', label: 'Importe', decimals: 2 },
    { id: 'last', type: 'text', label: '' },
  ] as TableColumn[]
  const tableWith = (formula: string): Table => ({
    id: 'trips',
    type: 'table',
    label: 'Viajes',
    columns: columns.with(3, { ...columns[3]!, calculation: { formula } } as TableColumn),
  })
  const problemOf = (formula: string) =>
    branchProblems(withQuestions(...questions, tableWith(formula))).get('trips')
  const inRow = formulaNames(withQuestions(...questions, tableWith('')), tableWith(''))

  test.each([
    ['if({transport:car}, {distance} * 0.26, 0)', 'SI([Transporte: Coche]; [Kilómetros] * 0,26; 0)'],
    // A question of before, and a column that is called in the same way inside the form.
    ['{distance} * {price}', '[Kilómetros] * [Precio (por noche)]'],
    ['{nights} + {cost} & {last}', '[Otras noches] + [Importe] & [Columna sin nombre]'],
  ])('%s', (kept, shown) => {
    expect(inRow.shown(kept)).toBe(shown)
    expect(inRow.kept(shown)).toBe(kept)
  })

  test('it can also be written as it is called out of its table', () => {
    expect(inRow.kept('[Viajes: Kilómetros] * 2')).toBe('{distance} * 2')
    expect(inRow.kept('[viajes: kilometros] * 2')).toBe('{distance} * 2')
  })

  test.each([
    ['{distance} *', 'Está sin terminar. Mira si falta algo al final, o cerrar un paréntesis'],
    ['[Millas] * 2', 'No hay ninguna columna ni ninguna pregunta que se llame «Millas»'],
    ['{last}', 'Usa una columna o una pregunta que está después'],
    ['{gone}', 'Usa una columna o una pregunta que ya no existe'],
    ['today()', 'Sale una fecha, y esta columna es para un número. Cambia qué se escribe en ella'],
  ])('what is wrong with %s', (formula, what) => {
    expect(problemOf(formula)).toMatchObject({
      what: `Columna «Importe». ${what}`,
      column: { id: 'cost', what },
    })
  })

  test('the question that it uses says it, and a column is not a question', () => {
    const whole = withQuestions(...questions, tableWith('{distance} * {price} + {nights}'))
    expect(calculatedBy(whole, 'price')).toEqual([{ id: 'trips', name: 'Viajes' }])
    expect(calculatedBy(whole, 'nights')).toEqual([])
    expect(problemOf('')).toBeUndefined()
  })
})

describe('what is wrong with a formula', () => {
  test.each([
    ['{nights} *', 'Está sin terminar. Mira si falta algo al final, o cerrar un paréntesis'],
    ['{nights} 3', 'No se entiende a partir de «3»'],
    ['[Nights] * 2', 'No hay ninguna pregunta que se llame «Nights»'],
    ['TOTAL({nights})', 'No hay ninguna función que se llame «TOTAL»'],
    ['daysBetween({from})', 'Le falta algo, o le sobra. Se escribe así: DÍAS.ENTRE(desde; hasta)'],
    ['{from} * 2', 'Con «*» hace falta un número, y hay una fecha'],
    ['year({nights})', 'Con AÑO hace falta una fecha, y hay un número'],
    [
      'if({room}, 1, 2)',
      'Para saber si se ha elegido una opción, añádela con su pregunta: [Habitación: Doble]',
    ],
    ['{room:triple}', '«¿Qué habitación?» ya no tiene una de las opciones o de las columnas que usa'],
    [
      'today()',
      'Sale una fecha, y esta pregunta es para un número. Marca «Se calcula» en una que sea para una fecha',
    ],
  ])('%s', (formula, what) => {
    expect(wrong(formula)).toEqual({ what, isFormula: true })
  })

  test('nothing, while it is blank: it has still to be written', () => {
    expect(wrong('')).toBeUndefined()
    expect(
      faultText(withQuestions(...questions, total('{nights} * 2')), total('{nights} * 2')),
    ).toBeUndefined()
  })

  test('a question that goes after it, or that is not there any more', () => {
    const after: Question[] = [{ id: 'people', type: 'number', label: '¿Cuántas personas?' }]
    expect(wrong('{people} * 2', after)).toMatchObject({ isFormula: true })
    expect(wrong('{gone} * 2')).toMatchObject({ isFormula: true })
  })
})

test('the questions that are used, and what is calculated with each one', () => {
  const whole = withQuestions(...questions, total('{nights} * if({room:double}, 60, 40)'))
  expect(usedIn(whole, total('{nights} * if({room:double}, 60, 40)'))).toEqual([
    '¿Cuántas noches?',
    '¿Qué habitación?',
  ])
  expect(calculatedBy(whole, 'nights')).toEqual([{ id: 'total', name: 'Importe' }])
  expect(calculatedBy(whole, 'from')).toEqual([])
  expect(writeForm(whole)).toContain('calculation')
})

test('all the functions are offered, and once', () => {
  expect(Object.values(functionGroups).flat().toSorted()).toEqual([...functionNames].toSorted())
})
