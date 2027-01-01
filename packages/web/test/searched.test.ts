import type { Option } from '@kaduforms/core'
import { expect, test } from 'vitest'
import { meant, searched } from '../src/fill/searched.ts'

const options: Option[] = [
  { id: 'algebra', label: 'Álgebra lineal', description: 'Grado en Matemáticas' },
  { id: 'lineal', label: 'Programación lineal', description: 'Grado en Informática' },
  { id: 'naval', label: 'Arquitectura naval' },
  { id: 'art', label: 'Historia del arte' },
  { id: 'heart', label: 'Cirugía del corazón (heart)' },
  { id: 'other', label: 'Otra', asksWhich: true },
  { id: 'none', label: 'Ninguna', above: 'none' },
]
const idsOf = (query: string) => searched(options, query).map(({ id }) => id)

test.each([
  ['', ['algebra', 'lineal', 'naval', 'art', 'heart']],
  ['algebra', ['algebra']],
  ['  ÁLGEBRA ', ['algebra']],
  // In any order, and also in what is said of each one.
  ['lineal algebra', ['algebra']],
  ['informática', ['lineal']],
  ['grado', ['algebra', 'lineal']],
  // First the ones that begin in that way, then the ones with a word that does, and then the others.
  ['ar', ['naval', 'art', 'heart']],
  ['zoología', []],
])('looking for %j', (query, found) => {
  expect(idsOf(query)).toEqual([...found, 'other', 'none'])
})

test.each([
  ['historia del arte', 'art'],
  ['cirug', 'heart'],
  ['otra', 'other'],
  ['grado', undefined],
  ['zoología', undefined],
])('to leave %j there is to choose %s', (query, option) => {
  expect(meant(options, query)?.id).toBe(option)
})
