import type { ManagedForm, Role } from '@kforms/api'
import { expect, test } from 'vitest'
import { findForms, kindsOf, readFormsView, writeFormsView } from '../src/manage/my-forms-view.ts'

const form = (title: string, role: Role, owner = 'Inés Robledo') =>
  ({ title, slug: title.toLowerCase().replaceAll(' ', '-'), role, owner }) as ManagedForm
const mine = form('Salida al jardín', 'owner', 'Marcos Vidal')
const forms = [mine, form('Encuesta', 'editor'), form('Reserva de aulas', 'editor'), form('Notas', 'viewer')]
const titles = (view: Parameters<typeof findForms>[1]) => findForms(forms, view).map(({ title }) => title)

test('what is seen is in the address, and what is not understood is ignored', () => {
  for (const view of [{}, { role: 'editor' }, { search: 'aulas' }, { role: 'viewer', search: 'ñ' }] as const)
    expect(readFormsView(new URLSearchParams(writeFormsView(view)))).toEqual(view)
  expect(writeFormsView({})).toBe('')
  expect(readFormsView(new URLSearchParams('?role=queen&search=%20'))).toEqual({})
})

test('the kinds are only there if there are several, and only the ones that have some', () => {
  expect(kindsOf([mine])).toEqual([])
  expect(kindsOf(forms.slice(0, 3))).toEqual([
    { role: undefined, total: 3 },
    { role: 'owner', total: 1 },
    { role: 'editor', total: 2 },
  ])
})

test('a form is found by its title, its address or whose it is', () => {
  expect(titles({})).toHaveLength(4)
  expect(titles({ role: 'editor' })).toEqual(['Encuesta', 'Reserva de aulas'])
  expect(titles({ search: 'JARDIN' })).toEqual(['Salida al jardín'])
  expect(titles({ search: '/reserva-de' })).toEqual(['Reserva de aulas'])
  expect(titles({ search: 'inés', role: 'viewer' })).toEqual(['Notas'])
  // Its own name is in all of the ones that it has made: it would say nothing.
  expect(titles({ search: 'marcos' })).toEqual([])
})
