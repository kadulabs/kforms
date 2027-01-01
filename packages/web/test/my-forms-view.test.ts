import type { Collection, ManagedForm, Role } from '@kaduforms/api'
import { expect, test } from 'vitest'
import { findForms, kindsOf, readFormsView, writeFormsView } from '../src/manage/my-forms-view.ts'

const form = (title: string, role: Role, owner = 'Inés Robledo') =>
  ({ title, slug: title.toLowerCase().replaceAll(' ', '-'), role, owner }) as ManagedForm
const mine = form('Salida al jardín', 'owner', 'Marcos Vidal')
const forms = [mine, form('Encuesta', 'editor'), form('Reserva de aulas', 'editor'), form('Notas', 'viewer')]
const id = '0b9f3a52-5c1e-4c0f-9d53-0a4f4c1b7e11'
const course: Collection = { id, name: 'Curso', forms: ['notas', 'encuesta', 'one-that-is-gone'] }
const titles = (view: Parameters<typeof findForms>[1], opened?: Collection) =>
  findForms(forms, view, opened).map(({ title }) => title)

test('what is seen is in the address, and what is not understood is ignored', () => {
  for (const view of [
    {},
    { role: 'editor' },
    { search: 'aulas' },
    { role: 'viewer', search: 'ñ' },
    { collection: id, search: 'a' },
  ] as const)
    expect(readFormsView(new URLSearchParams(writeFormsView(view)))).toEqual(view)
  expect(writeFormsView({})).toBe('')
  for (const address of ['?role=queen&search=%20', '?collection=curso'])
    expect(readFormsView(new URLSearchParams(address))).toEqual({})
  expect(readFormsView(new URLSearchParams(`?role=owner&collection=${id}`))).toEqual({ collection: id })
})

test('the kinds are only there if there are several, and only the ones that have some', () => {
  expect(kindsOf([mine])).toEqual([{ role: undefined, total: 1 }])
  expect(kindsOf(forms.slice(0, 3))).toEqual([
    { role: undefined, total: 3 },
    { role: 'owner', total: 1 },
    { role: 'editor', total: 2 },
  ])
})

test('to see some of the submissions is there as to see all of them', () => {
  const some = form('Cambio de grupo', 'partial')
  expect(kindsOf([mine, some])).toContainEqual({ role: 'viewer', total: 1 })
  expect(findForms([mine, some], { role: 'viewer' })).toEqual([some])
})

test('a form is found by its title, its address or whose it is', () => {
  expect(titles({})).toHaveLength(4)
  expect(titles({ role: 'editor' })).toEqual(['Encuesta', 'Reserva de aulas'])
  expect(titles({ search: 'JARDIN' })).toEqual(['Salida al jardín'])
  expect(titles({ search: '/reserva-de' })).toEqual(['Reserva de aulas'])
  expect(titles({ search: 'inés' })).toHaveLength(3)
  // Its own name is in all of the ones that it has made: it would say nothing.
  expect(titles({ search: 'marcos' })).toEqual([])
})

test('a collection has its forms, in the order of the list, and what is looked for is looked for in all of them', () => {
  expect(titles({ collection: id }, course)).toEqual(['Encuesta', 'Notas'])
  expect(titles({ collection: id, search: 'aulas' }, course)).toEqual(['Reserva de aulas'])
  expect(titles({ role: 'viewer', search: 'aulas' })).toEqual(['Reserva de aulas'])
})
