import { describe, expect, test } from 'vitest'
import {
  type Block,
  checkAnswers,
  checkPage,
  type Form,
  newForm,
  newQuestion,
  type Page,
  type Question,
  readForm,
  reviewForm,
  seenWith,
} from '../src/index.ts'

const staff = { ...newQuestion('yes-no'), id: 'staff', label: '¿Trabajas aquí?' } as Question
const notStaff = { question: 'staff', answers: ['no'] }
const ask = (more: Partial<Block>): Block => ({
  id: 'notice',
  title: 'Son para el personal',
  questions: [],
  ...more,
})
const pageOf = (id: string, blocks: Block[], more: Partial<Page> = {}): Page => ({
  id,
  title: id,
  blocks,
  ...more,
})
const first = { id: 'first', questions: [staff] }
const formOf = (...pages: Page[]): Form => ({ ...newForm('Ayudas'), pages })
const withNotice = (more: Partial<Block>) => formOf(pageOf('one', [first, ask(more)]))
const mistakesOf = (form: Form) => reviewForm(form).map(({ path, code }) => `${path} ${code}`)
const stopsAll = (place: string) => [`${place}.notice stops-everybody`]
/** From the first page, with a yes, to another one. */
const going = (target: string) =>
  formOf(
    pageOf('one', [{ ...first, questions: [{ ...staff, goTo: { yes: target } } as Question] }]),
    pageOf('two', [ask({ notice: 'stop' })]),
    pageOf('three', [ask({ id: 'end', description: 'Gracias.' })]),
  )

describe('a block that warns', () => {
  test('lets anybody go on', () => {
    const form = withNotice({ notice: 'warning', showIf: notStaff })
    expect(mistakesOf(form)).toEqual([])
    expect(readForm(form)).toEqual({ form })
    expect(checkAnswers(form, { staff: false }).problems).toEqual([])
    // It can be for everybody.
    expect(mistakesOf(withNotice({ notice: 'warning' }))).toEqual([])
  })

  test('has something to say', () => {
    const silent = withNotice({ notice: 'warning', title: ' ' })
    expect(mistakesOf(silent)).toEqual(['pages[0].blocks[1].title no-text'])
    expect(mistakesOf(withNotice({ notice: 'warning', title: '', description: 'Ojo.' }))).toEqual([])
  })

  test('is one of the ones that there are', () => {
    const result = readForm(withNotice({ notice: 'danger' as 'stop' }))
    expect(result).toEqual({
      mistakes: [{ path: 'pages[0].blocks[1].notice', code: 'wrong-value', detail: 'notice' }],
    })
  })
})

describe('a block that does not let anybody go on', () => {
  const form = withNotice({ notice: 'stop', showIf: notStaff })

  test('is a problem only for who sees it', () => {
    expect(mistakesOf(form)).toEqual([])
    expect(checkAnswers(form, { staff: false }).problems).toEqual([{ block: 'notice', code: 'stopped' }])
    expect(checkAnswers(form, { staff: true }).problems).toEqual([])
    expect(checkAnswers(form, {}).problems).toEqual([])
  })

  test('in its page, so that the browser does not go on either', () => {
    for (const [isStaff, total] of [
      [false, 1],
      [true, 0],
    ] as const) {
      const values = { staff: isStaff }
      expect(checkPage(seenWith(form, values).pages[0]!, values).problems).toHaveLength(total)
    }
  })

  test('what there is in it is also checked', () => {
    const why = { ...newQuestion('text'), id: 'why', label: '¿Por qué?', required: true } as Question
    const withWhy = withNotice({ notice: 'stop', showIf: notStaff, questions: [why] })
    expect(checkAnswers(withWhy, { staff: false }).problems.map(({ code }) => code)).toEqual([
      'stopped',
      'missing',
    ])
  })

  test('cannot be for everybody', () => {
    const wall = ask({ notice: 'stop' })
    expect(mistakesOf(withNotice({ notice: 'stop' }))).toEqual(stopsAll('pages[0].blocks[1]'))
    expect(mistakesOf(formOf(pageOf('one', [first]), pageOf('two', [wall])))).toEqual(
      stopsAll('pages[1].blocks[0]'),
    )
    // The page has the condition.
    expect(mistakesOf(formOf(pageOf('one', [first]), pageOf('two', [wall], { showIf: notStaff })))).toEqual(
      [],
    )
  })

  test('can be in a page where not everybody goes', () => {
    expect(mistakesOf(going('three'))).toEqual([])
    expect(mistakesOf(going('#end'))).toEqual([])
    expect(mistakesOf(going('two'))).toEqual(stopsAll('pages[1].blocks[0]'))
  })
})
