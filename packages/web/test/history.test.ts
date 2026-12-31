import { addAfter, addLanguage, change, type Form, newForm, newPage, newQuestion, remove } from '@kforms/core'
import { describe, expect, test } from 'vitest'
import {
  type Action,
  edit,
  type Editing,
  languageOf,
  pageOf,
  placeOfLanguage,
  startEditing,
  theLanguages,
} from '../src/edit/history.ts'

const question = (id: string) => ({ ...newQuestion('text'), id })
const form: Form = {
  ...newForm('Título'),
  pages: [
    { id: 'one', title: '', blocks: [{ id: 'a', questions: [question('q1'), question('q2')] }] },
    { id: 'two', title: '', blocks: [{ id: 'b', questions: [question('q3')] }] },
  ],
}
const run = (actions: Action[], from: Editing = startEditing(form)) => actions.reduce(edit, from)
const write = (label: string, from: Form = form): Action => ({
  type: 'change',
  form: change(from, 'q1', { label }),
  field: 'q1.label',
})
const labelOf = ({ form: each }: Editing) => each.pages[0]!.blocks[0]!.questions[0]!.label

describe('to undo and to redo', () => {
  test('each change is one step, with what was chosen then', () => {
    const changed = run([
      { type: 'select', part: 'q3' },
      { type: 'change', form: remove(form, 'q3'), select: 'b' },
      { type: 'select', part: 'q1' },
    ])
    expect(pageOf(changed).id).toBe('one')
    const undone = edit(changed, { type: 'undo' })
    expect(undone.form).toBe(form)
    // What has come back is seen.
    expect([undone.selected, pageOf(undone).id]).toEqual(['q3', 'two'])
    const again = edit(undone, { type: 'redo' })
    expect(again.form).toBe(changed.form)
    expect(again.selected).toBe('b')
  })

  test('what is written in the same field is one step', () => {
    const written = run([{ type: 'select', part: 'q1' }, write('N'), write('No'), write('Nom')])
    expect(labelOf(written)).toBe('Nom')
    expect(edit(written, { type: 'undo' }).form).toBe(form)
  })

  test('but not after doing another thing', () => {
    const first = run([write('Uno')])
    const written = run([{ type: 'select', part: 'q2' }, write('Dos', first.form)], first)
    expect(labelOf(edit(written, { type: 'undo' }))).toBe('Uno')
    const back = run([{ type: 'undo' }, write('Tres', first.form)], written)
    expect(labelOf(edit(back, { type: 'undo' }))).toBe('Uno')
  })

  test('a new change forgets what was undone, and at the ends nothing happens', () => {
    const undone = run([write('Uno'), { type: 'undo' }])
    expect(undone.undone).toHaveLength(1)
    expect(edit(undone, write('Dos')).undone).toEqual([])
    const start = startEditing(form)
    expect(edit(start, { type: 'undo' })).toBe(start)
    expect(edit(start, { type: 'redo' })).toBe(start)
  })

  test('what comes later is written in what there is then', () => {
    const state = run([
      write('Uno'),
      { type: 'update', next: (each) => change(each, 'q2', { help: 'Tarde' }) },
    ])
    expect(labelOf(state)).toBe('Uno')
    expect(state.form.pages[0]!.blocks[0]!.questions[1]).toHaveProperty('help', 'Tarde')
    expect(edit(state, { type: 'undo' }).form).toEqual(run([write('Uno')]).form)
  })

  test('it does not grow without end', () => {
    let state = startEditing(form)
    for (let step = 0; step < 300; step++)
      state = edit(state, { type: 'change', form: change(form, 'q1', { label: `${step}` }) })
    expect(state.done).toHaveLength(200)
  })
})

describe('the places that are of the whole form', () => {
  test('a language is one of them only while the form has it', () => {
    const place = placeOfLanguage('en')
    expect([languageOf(place), languageOf(theLanguages), languageOf('q1')]).toEqual([
      'en',
      undefined,
      undefined,
    ])
    expect(startEditing(form, place).selected).toBeUndefined()
    expect(startEditing(form, theLanguages).selected).toBe(theLanguages)

    const added = run([
      { type: 'select', part: theLanguages },
      { type: 'change', form: addLanguage(form, 'en'), select: place },
    ])
    expect(added.selected).toBe(place)
    const undone = edit(added, { type: 'undo' })
    expect(undone.selected).toBe(theLanguages)
    expect(edit(undone, { type: 'redo' }).selected).toBe(place)
    // Another window can have removed it.
    expect(edit(added, { type: 'change', form }).selected).toBeUndefined()
  })
})

describe('the page that is seen', () => {
  test('it is the one of what is chosen. With the data of the form, the last one', () => {
    const state = run([{ type: 'select', part: 'q3' }])
    expect(pageOf(state).id).toBe('two')
    expect(pageOf(edit(state, { type: 'select', part: undefined })).id).toBe('two')
    expect(pageOf(startEditing(form)).id).toBe('one')
  })

  test('if it is removed, there is another one', () => {
    const page = newPage()
    const state = run([
      { type: 'change', form: addAfter(form, 'two', page), select: page.id },
      { type: 'select', part: undefined },
      { type: 'undo' },
    ])
    expect(pageOf(state).id).toBe('one')
  })
})
