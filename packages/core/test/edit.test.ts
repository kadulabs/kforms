import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import {
  addAfter,
  addInside,
  change,
  changeForm,
  duplicate,
  findPart,
  type Form,
  isSlug,
  move,
  moveInside,
  newForm,
  newOption,
  newPage,
  newQuestion,
  type Question,
  questionsOf,
  type QuestionTypeName,
  questionTypes,
  readForm,
  remove,
  reviewForm,
  slugFrom,
} from '../src/index.ts'

const example = JSON.parse(
  readFileSync(new URL('../../../examples/material-audiovisual.json', import.meta.url), 'utf8'),
) as Form

/** Two pages, with what each test needs to see. */
const question = (id: string): Question => ({ id, type: 'email', label: id.toUpperCase() })
const form: Form = {
  ...newForm('Título'),
  pages: [
    {
      id: 'one',
      title: 'Uno',
      blocks: [
        { id: 'a', questions: [question('q1'), question('q2'), question('q3')] },
        { id: 'b', title: 'B', questions: [] },
      ],
    },
    { id: 'two', title: 'Dos', blocks: [{ id: 'c', questions: [question('q4')] }] },
  ],
}
/** `one(a(q1 q2 q3) b()) two(c(q4))` */
const outline = ({ pages }: Form) =>
  pages
    .map(
      ({ id, blocks }) =>
        `${id}(${blocks.map((block) => `${block.id}(${block.questions.map((each) => each.id).join(' ')})`).join(' ')})`,
    )
    .join(' ')
const idsOf = (each: Form) => [...outline(each).matchAll(/[\w-]+/g)].map(([id]) => id)
const withoutIds = (value: unknown) =>
  JSON.stringify(value, (key, each: unknown) => (key === 'id' ? undefined : each))
/** The one that is not in the other form. */
const added = (next: Form, before = form) => idsOf(next).filter((id) => !idsOf(before).includes(id))

describe('a form that is just created', () => {
  test('it is a form that can be read, and only questions are missing', () => {
    const created = newForm('Solicitud de aulas')
    expect(readForm(created)).toEqual({ form: created })
    expect(reviewForm(created).map(({ code }) => code)).toEqual(['no-questions', 'empty-page'])
  })

  test.each(Object.keys(questionTypes) as QuestionTypeName[])(
    'a new question of type %s can be read',
    (type) => {
      const created = newForm('Título')
      const next = addInside(created, created.pages[0]!.blocks[0]!.id, newQuestion(type))
      expect(questionsOf(next.pages)).toMatchObject([{ type, label: '' }])
      expect(readForm(next)).toEqual({ form: next })
    },
  )

  test('the ones where something is chosen start with two options without text', () => {
    for (const type of ['choice', 'choices'] as const) {
      const created = newQuestion(type)
      const labels = 'options' in created && created.options.map(({ label }) => label)
      expect(labels).toEqual(['', ''])
    }
  })

  test('the identifiers are never the same', () => {
    const ids = Array.from({ length: 2000 }, () => newQuestion('text').id)
    expect(new Set(ids).size).toBe(2000)
    expect(ids[0]).toMatch(/^q-[a-z0-9]{8}$/)
  })
})

describe('to find a part', () => {
  test('it says what it is, where it is and between which others', () => {
    expect(findPart(form, 'two')).toMatchObject({ kind: 'page', index: 1, total: 2, page: { id: 'two' } })
    expect(findPart(form, 'b')).toMatchObject({ kind: 'block', index: 1, total: 2, page: { id: 'one' } })
    expect(findPart(form, 'q2')).toMatchObject({
      kind: 'question',
      part: { id: 'q2' },
      index: 1,
      total: 3,
      page: { id: 'one' },
      block: { id: 'a' },
    })
    expect(findPart(form, 'nothing')).toBeUndefined()
  })
})

describe('to change a form', () => {
  test('the one that there was stays as it was', () => {
    const before = structuredClone(form)
    change(form, 'q2', { label: 'Otra' })
    remove(form, 'a')
    move(form, 'q2', 1)
    duplicate(form, 'one')
    expect(form).toEqual(before)
  })

  test('only what is changed is other', () => {
    const next = change(form, 'q2', { label: 'Otra', help: 'Ayuda' })
    expect(findPart(next, 'q2')!.part).toEqual({ id: 'q2', type: 'email', label: 'Otra', help: 'Ayuda' })
    expect(outline(next)).toBe(outline(form))
  })

  test('without a value, the property goes away: blank and nothing are the same document', () => {
    const next = change(change(form, 'q2', { help: 'Ayuda' }), 'q2', { help: undefined })
    expect(next).toEqual(form)
    expect(Object.keys(findPart(next, 'q2')!.part)).not.toContain('help')
    expect(changeForm(changeForm(form, { contact: 'a@example.org' }), { contact: undefined })).toEqual(form)
  })

  test('to add after something of the same kind, or inside', () => {
    expect(outline(addAfter(form, 'q1', question('new')))).toBe('one(a(q1 new q2 q3) b()) two(c(q4))')
    expect(outline(addAfter(form, 'one', { ...newPage(), id: 'new', blocks: [] }))).toBe(
      'one(a(q1 q2 q3) b()) new() two(c(q4))',
    )
    expect(outline(addInside(form, 'b', question('new')))).toBe('one(a(q1 q2 q3) b(new)) two(c(q4))')
    expect(outline(addInside(form, 'two', { id: 'new', questions: [] }))).toBe(
      'one(a(q1 q2 q3) b()) two(c(q4) new())',
    )
  })

  test('to move among its own, and at the ends nothing happens', () => {
    expect(outline(move(form, 'q1', 1))).toBe('one(a(q2 q1 q3) b()) two(c(q4))')
    expect(outline(move(form, 'q3', -1))).toBe('one(a(q1 q3 q2) b()) two(c(q4))')
    expect(outline(move(form, 'two', -1))).toBe('two(c(q4)) one(a(q1 q2 q3) b())')
    expect(outline(move(form, 'q1', -1))).toBe(outline(form))
    expect(outline(move(form, 'q3', 1))).toBe(outline(form))
  })

  test('to move to another place, at the end', () => {
    expect(outline(moveInside(form, 'q1', 'c'))).toBe('one(a(q2 q3) b()) two(c(q4 q1))')
    expect(outline(moveInside(form, 'a', 'two'))).toBe('one(b()) two(c(q4) a(q1 q2 q3))')
  })

  test('to remove, but there is always a page', () => {
    expect(outline(remove(form, 'q2'))).toBe('one(a(q1 q3) b()) two(c(q4))')
    expect(outline(remove(form, 'a'))).toBe('one(b()) two(c(q4))')
    const last = remove(form, 'one')
    expect(outline(last)).toBe('two(c(q4))')
    expect(remove(last, 'two')).toBe(last)
  })

  test('something that is not there changes nothing', () => {
    expect(change(form, 'nothing', { title: 'x' })).toEqual(form)
    expect(duplicate(form, 'nothing')).toEqual(form)
  })
})

describe('to duplicate', () => {
  test('the copy goes after, says the same, and all in it has another identifier', () => {
    const next = duplicate(example, example.pages[1]!.id)
    const [, original, copy] = next.pages
    expect(next.pages).toHaveLength(example.pages.length + 1)
    expect(readForm(next)).toEqual({ form: next })
    expect(withoutIds(copy)).toBe(withoutIds(original))
    const ids = [original!, copy!].map((page) => questionsOf([page]).map(({ id }) => id))
    expect(ids[0]!.filter((id) => ids[1]!.includes(id))).toEqual([])
  })

  test('the options keep theirs, that only have to be different in their question', () => {
    const options = [newOption('A'), newOption('B')]
    const next = duplicate(change(form, 'q1', { type: 'choice', options }), 'q1')
    const copy = findPart(next, added(next)[0]!)!.part
    expect(copy).toMatchObject({ options })
  })
})

describe('the address that is proposed', () => {
  test.each([
    ['Encuesta', 'encuesta'],
    ['Petición de aulas (2.º curso)', 'peticion-de-aulas-2-o-curso'],
    ['  ¿Qué opinas del COMEDOR?  ', 'que-opinas-del-comedor'],
    ['Año nuevo · 2027/28', 'ano-nuevo-2027-28'],
    ['🙂', 'formulario'],
    ['', 'formulario'],
  ])('«%s» is %s', (title, slug) => {
    expect(slugFrom(title)).toBe(slug)
  })

  test('a long title is cut between two words, and there is room to add a number', () => {
    const slug = slugFrom('Solicitud de reconocimiento de créditos por actividades culturales y deportivas')
    expect(slug).toBe('solicitud-de-reconocimiento-de-creditos-por-actividades')
    expect(isSlug(`${slugFrom('a'.repeat(500))}-999`)).toBe(true)
  })

  test('the pages of the application are never one', () => {
    expect(['new', 'api', 'manage'].filter(isSlug)).toEqual([])
  })
})
