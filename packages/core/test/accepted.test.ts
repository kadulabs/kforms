import { describe, expect, test } from 'vitest'
import { acceptedIn, type Form, questionsOf, withAccepted, withoutAccepted } from '../src/index.ts'

// An answer that nobody had thought of when the question was written, and that is also right.

const sheet = { id: 'sheet', type: 'text', label: '¿Qué documento explica los peligros?', points: 1 } as const
const formWith = (question: object): Form => ({
  title: 'Seguridad en el laboratorio',
  quiz: true,
  pages: [
    {
      id: 'p',
      title: 'Página',
      blocks: [{ id: 'b', questions: [question as never, { ...sheet, id: 'other' } as never] }],
    },
  ],
})
const form = formWith({
  ...sheet,
  answerKey: { right: ['Ficha de seguridad', 'FDS'], feedback: 'La da quien fabrica' },
})
const keyOf = (changed: Form) => questionsOf(changed.pages)[0] as { answerKey?: unknown }

test('it is one more way of writing what is right, and the rest stays as it was', () => {
  const changed = withAccepted(form, 'sheet', '  hoja de seguridad ')
  expect(keyOf(changed).answerKey).toEqual({
    right: ['Ficha de seguridad', 'FDS', 'hoja de seguridad'],
    feedback: 'La da quien fabrica',
  })
  expect(questionsOf(changed.pages)[1]).toEqual(questionsOf(form.pages)[1])
})

test.each([
  ['what was already right', form, 'sheet', 'la ficha de seguridad'.slice(3)],
  ['what was already right, written in another way', form, 'sheet', 'FICHA DE SEGURIDAD.'],
  ['nothing', form, 'sheet', '  '],
  ['a question that is not there', form, 'gone', 'hoja de seguridad'],
  ['one that a person corrects', formWith(sheet), 'sheet', 'hoja de seguridad'],
  [
    'one with several lines',
    formWith({ ...sheet, multiline: true, answerKey: { right: ['FDS'] } }),
    'sheet',
    'hoja',
  ],
  ['another type of question', formWith({ ...sheet, type: 'number', answerKey: { right: 4 } }), 'sheet', '5'],
  [
    'what has the right words inside',
    formWith({ ...sheet, answerKey: { right: ['ficha'], inside: true } }),
    'sheet',
    'la ficha',
  ],
])('%s does not change anything', (_what, before, id, answer) => {
  expect(withAccepted(before, id, answer)).toBe(before)
})

describe('what is no longer right', () => {
  test('goes away in whatever way it is written', () => {
    const changed = withAccepted(form, 'sheet', 'hoja de seguridad')
    expect(withoutAccepted(changed, 'sheet', 'Hoja de Seguridad')).toEqual(form)
  })

  test('stays if there is no other one, because nobody would know which one is right', () => {
    const only = formWith({ ...sheet, answerKey: { right: ['FDS'] } })
    expect(withoutAccepted(only, 'sheet', 'fds')).toBe(only)
  })
})

test('it is known what has been accepted after a version was published', () => {
  const changed = withAccepted(form, 'sheet', 'Hoja de seguridad')
  expect(acceptedIn(changed, 'sheet', form)).toEqual(['hoja de seguridad'])
  expect(acceptedIn(form, 'sheet', form)).toEqual([])
  expect(acceptedIn(changed, 'other', form)).toEqual([])
})
