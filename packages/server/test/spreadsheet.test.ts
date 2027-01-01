import { expect, test } from 'vitest'
import { sheetNames } from '../src/downloads/spreadsheet.ts'

test('a sheet is called as its question, without what it cannot have in its name', () => {
  expect(sheetNames(['¿En qué se ha gastado?', 'Autores: nombre/centro', "'Notas'", '[*]'], [])).toEqual([
    'En qué se ha gastado',
    'Autores nombre centro',
    'Notas',
    'Tabla',
  ])
})

test('the names are short, and none of them is twice', () => {
  const long = 'Asignaturas que se quieren cursar en la universidad de destino'
  const names = sheetNames(
    [long, long, 'GASTOS', 'Gastos', 'Gastos (2)', 'respuestas', 'History'],
    ['Respuestas'],
  )
  expect(names).toEqual([
    'Asignaturas que se quieren curs',
    'Asignaturas que se quieren (2)',
    'GASTOS',
    'Gastos (2)',
    'Gastos (2) (2)',
    'respuestas (2)',
    'History (2)',
  ])
  expect(names.every((name) => name.length <= 31)).toBe(true)
})
