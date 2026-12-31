import {
  addAfter,
  addLanguage,
  change,
  type Form,
  newForm,
  newPage,
  newQuestion,
  remove,
} from '@kaduforms/core'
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
const others = (from: Form, id: string, help: string): Action => ({
  type: 'receive',
  from,
  form: change(from, id, { help }),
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

describe('what others do', () => {
  test('is not a step, and to undo does not take it away', () => {
    const mine = run([write('Uno')])
    const both = edit(mine, others(mine.form, 'q2', 'De otra persona'))
    expect([labelOf(both), both.done]).toEqual(['Uno', mine.done])
    const undone = edit(both, { type: 'undo' })
    expect(undone.form).toEqual(change(form, 'q2', { help: 'De otra persona' }))
    expect(edit(undone, { type: 'redo' }).form).toEqual(both.form)
  })

  test('something can have been changed here in the meantime', () => {
    const state = edit(run([write('Uno')]), others(form, 'q2', 'De otra persona'))
    expect(labelOf(state)).toBe('Uno')
    expect(state.form.pages[0]!.blocks[0]!.questions[1]).toHaveProperty('help', 'De otra persona')
  })

  test('what is written in a field after that is another step', () => {
    const mine = run([write('Uno')])
    const both = edit(mine, others(mine.form, 'q2', 'De otra persona'))
    const next: Action = {
      type: 'change',
      form: change(both.form, 'q1', { label: 'Dos' }),
      field: 'q1.label',
    }
    const state = edit(both, next)
    expect(state.done).toHaveLength(2)
    expect(edit(state, { type: 'undo' }).form).toEqual(both.form)
  })

  test('if they remove what is chosen, what is chosen is where it was', () => {
    const state = run([{ type: 'select', part: 'q1' }])
    const without = (id: string) => edit(state, { type: 'receive', from: form, form: remove(form, id) })
    expect(without('q1').selected).toBe(form.pages[0]!.blocks[0]!.id)
    expect(without(form.pages[0]!.blocks[0]!.id).selected).toBe('one')
    expect(without('one').selected).toBeUndefined()
    expect(without('q2').selected).toBe('q1')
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
