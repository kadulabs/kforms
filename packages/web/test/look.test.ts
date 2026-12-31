import {
  canWrite,
  colourOf,
  type Form,
  newForm,
  over,
  readColour,
  themeColours,
  themes,
  toWrite,
} from '@kaduforms/core'
import { readFile } from 'node:fs/promises'
import { describe, expect, test } from 'vitest'
import { classesOf, cropOf } from '../src/look/apply.ts'
import { edit, startEditing, theLook } from '../src/edit/history.ts'
import { changesOf } from '../src/publish/changes.ts'
import { toCorrect } from '../src/publish/mistakes.ts'

describe('the colours', () => {
  test('of the themes, the same ones as in the styles', async () => {
    const styles = await readFile(new URL('../src/styles/look.css', import.meta.url), 'utf8')
    for (const theme of themes)
      expect(styles).toContain(`:root:root.theme--${theme}) {\n  --brand: ${themeColours[theme]};`)
    expect(colourOf()).toBe('#2b50ec')
    expect(colourOf({ theme: 'sun' }, '#7b1e3a')).toBe('#f5b81c')
    expect(colourOf({}, '#7b1e3a')).toBe('#7b1e3a')
    expect(colourOf({ theme: 'own', color: '#ffd400' })).toBe('#ffd400')
    expect(['#f5b81c', '#2b50ec'].map(over)).toEqual(['#000000', '#ffffff'])
  })

  test('one that is written, in any way that it is understood', () => {
    expect(['#2b50ec', ' 2B50EC ', '#2B50ec'].map(readColour)).toEqual(['#2b50ec', '#2b50ec', '#2b50ec'])
    expect(['', '#25e', 'azul', '#2b50eg', '#2b50ec0'].map(readColour)).toEqual(Array(5).fill(undefined))
  })

  test('with one that is too light another one is used to write, of the same hue', () => {
    expect(['#ffd400', '#ffffff', '#4fc3f7'].map(canWrite)).toEqual([false, false, false])
    expect(['#00695c', '#000000', '#c2185b'].map(canWrite)).toEqual([true, true, true])
    expect(toWrite('#ffd400')).toBe('#776100')
    expect(canWrite(toWrite('#ffd400'))).toBe(true)
    // One that is dark stays as it is.
    expect(toWrite('#00695c')).toBe('#00695c')
  })
})

test('what the styles look at', () => {
  expect(classesOf({})).toEqual([])
  expect(classesOf({ theme: 'sea' })).toEqual(['themed', 'theme--sea'])
  expect(classesOf({ theme: 'own', color: '#ffd400', backdrop: 'soft' })).toEqual(['themed', 'theme--own'])
  expect(classesOf({ theme: 'own', color: '#ffd400', backdrop: 'deep' })).toEqual([
    'themed',
    'theme--own',
    'backdrop--deep',
  ])
  // Its colour is still not chosen.
  expect(classesOf({ theme: 'own' })).toEqual([])
  expect(themes).toHaveLength(8)
  expect([cropOf({}), cropOf({ focus: 'top' }), cropOf({ focus: 'bottom-right' })]).toEqual([
    '',
    'crop--top',
    'crop--bottom crop--right',
  ])
})

describe('in the editor', () => {
  const banner = { sha256: 'a'.repeat(64), width: 1600, height: 1000 }
  const form: Form = { ...newForm('Las jornadas'), look: { banner } }

  test('it is selected as if it was a part, and it is still selected after a change', () => {
    const selected = edit(startEditing(form), { type: 'select', part: theLook })
    expect(selected.selected).toBe(theLook)
    const changed = edit(selected, { type: 'change', form: { ...form, look: { theme: 'sea' } } })
    expect(changed.selected).toBe(theLook)
    expect(edit(changed, { type: 'undo' })).toMatchObject({ selected: theLook, form })
    expect(startEditing(form, theLook).selected).toBe(theLook)
  })

  test('what is missing of it says where it is', () => {
    expect(toCorrect(form)[0]).toEqual({
      what: 'No dice qué se ve en la imagen de cabecera',
      where: 'Aspecto',
      part: theLook,
      field: 'image-alt',
    })
  })

  test('before it is published, it is told that it changes', () => {
    const { look: _, ...before } = form
    expect(changesOf(before, form, 3)).toEqual([
      { id: 'look', kind: 'Cambia', name: 'Su aspecto', detail: '' },
    ])
  })
})
