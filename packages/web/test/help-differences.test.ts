import { expect, test } from 'vitest'
import { onlyDifferent } from '../src/publish/help-differences.tsx'

test('only the paragraphs that are not the same are read', () => {
  expect(onlyDifferent('Uno\n\nDos\n\nTres', 'Uno\n\nOtro\n\nTres')).toEqual({
    before: '… Dos …',
    after: '… Otro …',
  })
  expect(onlyDifferent('Uno', 'Uno\n\nDos')).toEqual({ before: '', after: '… Dos' })
  expect(onlyDifferent('Uno\nDos', 'Dos')).toEqual({ before: 'Uno …', after: '' })
})

test('what was not there says nothing', () => {
  expect(onlyDifferent(undefined, 'Uno')).toEqual({ before: '', after: 'Uno' })
  expect(onlyDifferent('Uno', undefined)).toEqual({ before: 'Uno', after: '' })
})

test('a paragraph that is repeated is not taken away twice', () => {
  expect(onlyDifferent('Uno\nUno', 'Uno')).toEqual({ before: '… Uno', after: '' })
  expect(onlyDifferent('Uno', 'Uno')).toEqual({ before: '', after: '' })
})
