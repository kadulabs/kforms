import { newColumn, newForm, newQuestion, type Form } from '@kaduforms/core'
import { expect, test } from 'vitest'
import { notSaidOf, personalIn } from '../src/publish/personal.ts'

const asking = (...questions: Form['pages'][number]['blocks'][number]['questions']): Form => {
  const form = newForm('Taller')
  form.pages[0]!.blocks[0]!.questions = questions
  return form
}
const text = (label: string) => ({ ...newQuestion('text'), label })

test('an address, what is in an official paper and a file are always of somebody', () => {
  const form = asking(
    { ...newQuestion('email'), label: 'Dónde te avisamos' },
    { ...newQuestion('identity'), label: 'Documento' },
    { ...newQuestion('iban'), label: 'Dónde te pagamos' },
    { ...newQuestion('file'), label: 'El impreso' },
    text('Qué te ha parecido'),
  )
  expect(personalIn(form)).toEqual(['Dónde te avisamos', 'Documento', 'Dónde te pagamos', 'El impreso'])
})

const table = (type: 'text' | 'phone', label: string) => ({
  ...newQuestion('table'),
  label: 'Quién viene',
  columns: [newColumn('number', 'Cuántos'), newColumn(type, label)],
})

test('a table is of somebody if one of its columns is', () => {
  expect(personalIn(asking(table('text', 'Grupo')))).toEqual([])
  expect(personalIn(asking(table('text', 'Nombre y apellidos')))).toEqual(['Quién viene'])
  expect(personalIn(asking(table('phone', 'Dónde llamar')))).toEqual(['Quién viene'])
})

test.each([
  'Nombre',
  'Tu nombre:',
  'Nombre y apellidos',
  'DNI o NIE',
  'Teléfono de contacto',
  'Fecha de nacimiento',
  'Edad',
  'Nom i cognoms',
  'Izen-abizenak',
  'Nome e apelidos',
  'Data de nacemento',
  'Full name',
  'Phone number',
  'Name',
])('«%s» asks for something of a person', (label) => {
  expect(personalIn(asking(text(label)))).toEqual([label])
})

test.each([
  'Nombre de la actividad',
  'Nombre del grupo de investigación',
  '¿Qué página web usas más?',
  'Cantidad de personas',
  'Dirección del edificio',
  'Universidad o centro de destino',
  'Idioma',
])('«%s» does not have to', (label) => {
  expect(personalIn(asking(text(label)))).toEqual([])
})

test('what is not said of the data', () => {
  expect(notSaidOf({})).toBe('both')
  expect(notSaidOf({ purpose: ' ', retention: 'Un año' })).toBe('purpose')
  expect(notSaidOf({ purpose: 'Avisarte' })).toBe('retention')
  expect(notSaidOf({ purpose: 'Avisarte', retention: 'Un año' })).toBeUndefined()
})
