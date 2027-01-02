import type { FormList } from '@kaduforms/api'
import { describe, expect, test, vi } from 'vitest'
import { groupForms } from '../src/pages/home-groups.ts'

vi.stubGlobal('navigator', { languages: ['es'] })

const formsOf = (section: string | undefined, titles: string[]): FormList['forms'] =>
  titles.map((title, index) => ({
    slug: `${section ?? 'none'}-${index}`,
    language: 'es',
    title,
    ...(section && { section }),
  }))
const spaces = { slug: 'espacios', name: 'Servicio de Espacios' }
const travel = { slug: 'movilidad', name: 'Movilidad' }
const list: FormList = {
  forms: [
    ...formsOf('espacios', ['Mudanza', 'Aula 10', 'Aula 2', 'Avería', 'Llaves', 'Salón', 'Zaguán']),
    ...formsOf(undefined, ['Movilidad sostenible', 'Comedor']),
    ...formsOf('movilidad', ['Beca']),
  ],
  sections: [travel, spaces],
}
const seen = (groups: ReturnType<typeof groupForms>) =>
  groups.map(({ section, forms, total }) => [section?.name, forms.map(({ title }) => title), total])

describe('the home page', () => {
  test('has each section with its first ones, and at the end the ones without it', () => {
    expect(seen(groupForms(list, '', 'es'))).toEqual([
      ['Movilidad', ['Beca'], 1],
      ['Servicio de Espacios', ['Aula 2', 'Aula 10', 'Avería', 'Llaves', 'Mudanza'], 7],
      [undefined, ['Comedor', 'Movilidad sostenible'], 2],
    ])
  })

  test('shows six of a section rather than saying that there is one more', () => {
    const forms = formsOf('espacios', ['A', 'B', 'C', 'D', 'E', 'F'])
    expect(seen(groupForms({ forms, sections: [spaces] }, '', 'es'))).toEqual([
      ['Servicio de Espacios', ['A', 'B', 'C', 'D', 'E', 'F'], 6],
    ])
  })

  test('finds by the name of the section too, and all that is found is seen', () => {
    expect(seen(groupForms(list, ' MOVILIDÁD ', 'es'))).toEqual([
      ['Movilidad', ['Beca'], 1],
      [undefined, ['Movilidad sostenible'], 1],
    ])
    expect(seen(groupForms(list, 'espacios', 'es'))[0]![1]).toHaveLength(7)
    expect(seen(groupForms(list, 'espacios aula', 'es'))).toEqual([
      ['Servicio de Espacios', ['Aula 2', 'Aula 10'], 2],
    ])
    expect(groupForms(list, 'zzz', 'es')).toEqual([])
  })
})
