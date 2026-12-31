import { describe, expect, test } from 'vitest'
import {
  type Block,
  canJump,
  change,
  checkAnswers,
  duplicate,
  findPart,
  type Form,
  newForm,
  newQuestion,
  outcomesOf,
  type Page,
  type Question,
  questionsOf,
  readForm,
  reviewForm,
  routeOf,
  seenWith,
} from '../src/index.ts'

const text = (id: string, more: Partial<Question> = {}) =>
  ({ id, type: 'text', label: id, ...more }) as Question
const yesNo = (id: string, more: object = {}) => ({ id, type: 'yes-no', label: id, ...more }) as Question
const choice = (id: string, options: string[], more: object = {}) =>
  ({
    id,
    type: 'choice',
    label: id,
    options: options.map((each) => ({ id: each, label: each })),
    ...more,
  }) as Question
const block = (id: string, questions: Question[], more: Partial<Block> = {}): Block => ({
  id,
  questions,
  ...more,
})
const page = (id: string, blocks: Block[], more: Partial<Page> = {}): Page => ({
  id,
  title: id,
  blocks,
  ...more,
})
const formOf = (...pages: Page[]): Form => ({ ...newForm('Prueba'), pages })
const when = (question: string, ...answers: string[]) => ({ showIf: { question, answers } })

const seen = (form: Form, values: Record<string, unknown>) =>
  seenWith(form, values)
    .pages.map(({ id, blocks }) => [
      id,
      ...blocks.flatMap(({ questions }) => questions.map((each) => each.id)),
    ])
    .map((each) => each.join(' '))
const mistakesOf = (form: Form) => reviewForm(form).map(({ path, code }) => `${path} ${code}`)

describe('something that only appears with an answer', () => {
  const form = formOf(
    page('trip', [
      block('b1', [yesNo('travels'), text('where', { ...when('travels', 'yes'), required: true })]),
      block('b2', [text('visa')], when('travels', 'yes')),
      block('b3', [text('notes')]),
    ]),
    page('hotel', [block('b4', [text('nights')])], when('travels', 'yes')),
    page('end', [block('b5', [text('bye')])]),
  )

  test('it is a form as any other', () => {
    expect(readForm(form)).toEqual({ form })
    expect(reviewForm(form)).toEqual([])
  })

  test('a question, a block and a page', () => {
    expect(seen(form, {})).toEqual(['trip travels notes', 'end bye'])
    expect(seen(form, { travels: false })).toEqual(['trip travels notes', 'end bye'])
    expect(seen(form, { travels: true })).toEqual([
      'trip travels where visa notes',
      'hotel nights',
      'end bye',
    ])
  })

  test('what does not appear is not asked for, nor kept', () => {
    expect(checkAnswers(form, { travels: false, where: 'Lugo' })).toEqual({
      answers: { travels: false },
      problems: [],
    })
    expect(checkAnswers(form, { travels: true }).problems).toEqual([{ question: 'where', code: 'missing' }])
    expect(checkAnswers(form, { travels: true, where: 'Lugo' }).answers).toEqual({
      travels: true,
      where: 'Lugo',
    })
  })

  test('what depends on something that does not appear does not appear either', () => {
    const chain = formOf(
      page('one', [
        block('b', [
          yesNo('a'),
          yesNo('b2', when('a', 'yes')),
          text('c', when('b2', 'yes')),
          text('d', when('b2', 'no')),
        ]),
      ]),
    )
    expect(seen(chain, { a: true, b2: true })).toEqual(['one a b2 c'])
    expect(seen(chain, { a: false, b2: true })).toEqual(['one a'])
    expect(checkAnswers(chain, { a: false, b2: true, c: 'x' }).answers).toEqual({ a: false })
  })

  test('a page or a block without any of its questions does not appear, and one that is only to read does', () => {
    const only = formOf(
      page('one', [block('b1', [yesNo('a')]), block('b2', [text('x', when('a', 'yes'))])]),
      page('two', [block('b3', [text('y', when('a', 'yes'))])]),
      page('three', [block('b4', [], { description: 'Para leer.' })]),
    )
    expect(seenWith(only, {}).pages.map(({ id, blocks }) => [id, blocks.length])).toEqual([
      ['one', 1],
      ['three', 1],
    ])
  })

  test('with any of the answers, and with several at once', () => {
    const several: Question = {
      ...choice('needs', ['camera', 'light', 'none']),
      type: 'choices',
    } as Question
    const options = formOf(page('one', [block('b', [several, text('x', when('needs', 'camera', 'light'))])]))
    const has = (...ids: string[]) => seen(options, { needs: ids.map((option) => ({ option })) })
    expect(has('none')).toEqual(['one needs'])
    expect(has('light')).toEqual(['one needs x'])
    expect(has('none', 'camera')).toEqual(['one needs x'])
  })

  test('with a level', () => {
    const nps = { ...newQuestion('nps'), id: 'nps', label: 'nps' }
    const scale = formOf(page('one', [block('b', [nps, text('why', when('nps', '0', '1', '2'))])]))
    expect(seen(scale, { nps: 0 })).toEqual(['one nps why'])
    expect(seen(scale, { nps: 9 })).toEqual(['one nps'])
  })
})

describe('to go to another page', () => {
  const form = formOf(
    page('who', [
      block('b1', [
        choice('role', ['student', 'staff', 'nobody'], { goTo: { staff: 'staff', nobody: '#end' } }),
      ]),
    ]),
    page('student', [block('b2', [text('degree', { required: true })])], { goTo: 'end' }),
    page('staff', [block('b3', [text('office')])]),
    page('end', [block('b4', [text('bye')])]),
  )
  const as = (option: string) => seen(form, { role: { option } })

  test('with an answer, and at the end of a page', () => {
    expect(readForm(form)).toEqual({ form })
    expect(reviewForm(form)).toEqual([])
    expect(as('student')).toEqual(['who role', 'student degree', 'end bye'])
    expect(as('staff')).toEqual(['who role', 'staff office', 'end bye'])
    expect(as('nobody')).toEqual(['who role'])
    expect(checkAnswers(form, { role: { option: 'nobody' }, bye: 'x' })).toEqual({
      answers: { role: { option: 'nobody' } },
      problems: [],
    })
  })

  test('with two in the same page it is not known which one decides', () => {
    const two = formOf(
      page('one', [
        block('b1', [yesNo('a', { goTo: { yes: 'three' } }), yesNo('b', { goTo: { yes: '#end' } })]),
      ]),
      page('two', [block('b2', [text('x')])]),
      page('three', [block('b3', [text('y')])]),
    )
    expect(mistakesOf(two)).toEqual(['pages[0].blocks[0].questions[1].goTo two-deciders'])
  })

  test('to a page that does not appear, it goes on from there', () => {
    const hidden = formOf(
      page('one', [block('b1', [yesNo('a')])], { goTo: 'three' }),
      page('two', [block('b2', [text('x')])]),
      page('three', [block('b3', [text('y')])], when('a', 'yes')),
      page('four', [block('b4', [text('z')])]),
    )
    expect(seen(hidden, { a: false })).toEqual(['one a', 'four z'])
  })

  test('only with the questions that have one answer of a few', () => {
    const types = [
      'choice',
      'choices',
      'yes-no',
      'rating',
      'nps',
      'text',
      'number',
      'matrix',
      'ranking',
    ] as const
    expect(types.filter((type) => canJump(newQuestion(type)))).toEqual(['choice', 'yes-no', 'rating', 'nps'])
    expect(types.filter((type) => outcomesOf(newQuestion(type)).length > 0)).toEqual([
      'choice',
      'choices',
      'yes-no',
      'rating',
      'nps',
    ])
  })
})

const base = formOf(
  page('one', [block('b1', [yesNo('a'), text('b')]), block('b2', [choice('c', ['x', 'y'])])]),
  page('two', [block('b3', [text('d')])]),
)
const withPart = (write: (form: Form) => void) => {
  const form = structuredClone(base)
  write(form)
  return form
}
const inFirst = (more: object) => withPart((form) => Object.assign(questionsOf(form.pages)[1]!, more))
const shuffledWith = (fixed: string[]) =>
  withPart(({ pages: [one] }) => {
    const questions = [text('z'), yesNo('a'), text('b', when('a', 'yes'))]
    one!.blocks[0] = block(
      'b1',
      questions.map((each) => (fixed.includes(each.id) ? { ...each, fixed: true } : each)),
      { shuffle: true },
    )
  })
const read = (written: unknown) => {
  const result = readForm(written)
  return 'mistakes' in result ? result.mistakes.map(({ path, code }) => `${path} ${code}`) : []
}

describe('what cannot be', () => {
  test.each([
    ['a question that is not there', when('gone', 'yes'), 'no-source'],
    ['one without answers to choose', when('d', 'yes'), 'no-source'],
    ['one that goes after', when('c', 'x'), 'source-not-before'],
    ['itself', when('b', 'x'), 'no-source'],
    ['no answers', when('a'), 'no-answers'],
    ['an answer that is not there', when('a', 'yes', 'maybe'), 'unknown-answer'],
  ])('a question that depends on %s', (_, showIf, code) => {
    expect(mistakesOf(inFirst(showIf))).toEqual([`pages[0].blocks[0].questions[1].showIf ${code}`])
  })

  test('a block or a page that depends on what it has inside', () => {
    const form = withPart(({ pages: [one, two] }) => {
      Object.assign(one!, when('a', 'yes'))
      Object.assign(one!.blocks[1]!, when('c', 'x'))
      Object.assign(two!, when('c', 'x'))
    })
    expect(mistakesOf(form)).toEqual([
      'pages[0].showIf source-not-before',
      'pages[0].blocks[1].showIf source-not-before',
    ])
  })

  test('to go back, or to nowhere', () => {
    const form = withPart(({ pages: [one, two] }) => {
      one!.goTo = 'three'
      two!.goTo = 'one'
      Object.assign(one!.blocks[1]!.questions[0]!, { goTo: { x: 'one', y: 'two', z: 'two' } })
    })
    expect(mistakesOf(form)).toEqual([
      'pages[0].goTo no-target',
      'pages[0].blocks[1].questions[0].goTo.x target-not-after',
      'pages[0].blocks[1].questions[0].goTo.z unknown-answer',
      'pages[1].goTo target-not-after',
    ])
  })

  test('in a block that is shuffled, one that could be seen before', () => {
    const mistake = ['pages[0].blocks[0].questions[2].showIf source-moves']
    expect(mistakesOf(shuffledWith([]))).toEqual(mistake)
    expect(mistakesOf(shuffledWith(['a']))).toEqual(mistake)
    expect(mistakesOf(shuffledWith(['a', 'b']))).toEqual([])
    expect(mistakesOf(shuffledWith(['z', 'a']))).toEqual([])
  })

  test('while it is a draft, it is as if it was not there', () => {
    const form = withPart(({ pages: [one, two] }) => {
      Object.assign(one!, when('c', 'x'), { goTo: 'gone' })
      Object.assign(one!.blocks[0]!.questions[1]!, when('a'))
      two!.goTo = 'one'
    })
    expect(seen(form, {})).toEqual(['one a b c', 'two d'])
  })

  test('a file that is written by hand', () => {
    expect(read(withPart(({ pages }) => (pages[0]!.goTo = 'La segunda')))).toEqual([
      'pages[0].goTo wrong-value',
    ])
    expect(read(inFirst({ goTo: { yes: 'two' } }))).toEqual([
      'pages[0].blocks[0].questions[1].goTo unknown-property',
    ])
    expect(read(inFirst({ showIf: { question: 'a' } }))).toEqual([
      'pages[0].blocks[0].questions[1].showIf.answers missing-property',
    ])
  })
})

describe('what is known of the way while somebody answers', () => {
  const form = formOf(
    page('visit', [
      block('b1', [
        choice('comes', ['bus', 'alone', 'no'], { goTo: { alone: 'alone', no: '#end' }, required: true }),
      ]),
      block('b2', [yesNo('eats', when('comes', 'bus', 'alone'))]),
    ]),
    page('bus', [block('b3', [text('stop')])], { goTo: 'food' }),
    page('alone', [block('b4', [text('how')])]),
    page('food', [block('b5', [text('menu')])], when('eats', 'yes')),
    page('talks', [block('b6', [text('talk')])]),
  )
  const route = (values: Record<string, unknown>, current?: string) =>
    routeOf(form, values, current).map((each) => each ?? '?')

  test('until the answer that decides, nothing after its page', () => {
    expect(reviewForm(form)).toEqual([])
    expect(route({}, 'visit')).toEqual(['visit', '?'])
    expect(route({ comes: { option: 'no' } }, 'visit')).toEqual(['visit'])
  })

  test('a page that is not known is between the others', () => {
    const comes = { option: 'bus' }
    expect(route({ comes }, 'visit')).toEqual(['visit', 'bus', '?', 'talks'])
    expect(route({ comes, eats: true }, 'visit')).toEqual(['visit', 'bus', 'food', 'talks'])
    expect(route({ comes, eats: false }, 'visit')).toEqual(['visit', 'bus', 'talks'])
  })

  test('what is left blank is decided when its page has gone', () => {
    expect(route({ comes: { option: 'bus' } }, 'bus')).toEqual(['visit', 'bus', 'talks'])
    expect(route({ comes: { option: 'bus' } })).toEqual(['visit', 'bus', 'talks'])
  })

  test('after one that is not known, and that goes to another, neither is the rest', () => {
    const jumps = formOf(
      page('one', [block('b1', [yesNo('a')])]),
      page('two', [block('b2', [text('x')])], { ...when('a', 'yes'), goTo: '#end' }),
      page('three', [block('b3', [text('y')])]),
    )
    expect(routeOf(jumps, {}, 'one')).toEqual(['one', undefined])
    expect(routeOf(jumps, { a: false }, 'one')).toEqual(['one', 'three'])
    expect(routeOf(jumps, { a: true }, 'one')).toEqual(['one', 'two'])
  })
})

describe('a page where nobody can arrive', () => {
  const all = { yes: 'three', no: '#end' }
  const formWith = (decider: object, more: Partial<Page> = {}) =>
    formOf(
      page('one', [block('b1', [yesNo('a', { goTo: all, ...decider })])]),
      page('two', [block('b2', [text('x')])], more),
      page('three', [block('b3', [text('y')])]),
    )

  test('if all the answers go to other places', () => {
    expect(mistakesOf(formWith({ required: true }))).toEqual(['pages[1] unreachable'])
    expect(mistakesOf(formWith({}))).toEqual([])
    expect(mistakesOf(formWith({ required: true, goTo: { yes: 'three' } }))).toEqual([])
  })

  test('if the page of before always goes to another one', () => {
    const form = formWith({ goTo: undefined })
    form.pages[0]!.goTo = 'three'
    delete (questionsOf(form.pages)[0] as { goTo?: unknown }).goTo
    expect(mistakesOf(form)).toEqual(['pages[1] unreachable'])
  })
})

const partOf = (from: Form, id: string) => findPart(from, id)!.part as Question
type Choice = Extract<Question, { type: 'choice' }>

describe('when the form is changed', () => {
  const form = formOf(
    page('one', [
      block('b1', [choice('a', ['x', 'y'], { goTo: { x: 'two', y: '#end' } }), text('b', when('a', 'x'))]),
    ]),
    page('two', [block('b2', [text('c')])], when('a', 'x')),
  )
  test('an answer that goes away takes its jump with it', () => {
    const { options } = partOf(form, 'a') as Choice
    expect(partOf(change(form, 'a', { options: options.slice(0, 1) }), 'a')).toMatchObject({
      goTo: { x: 'two' },
    })
    expect(partOf(change(form, 'a', { options: [] }), 'a')).not.toHaveProperty('goTo')
  })

  test('nothing appears with an answer that has gone', () => {
    const { options } = partOf(form, 'a') as Choice
    const both = change(form, 'b', when('a', 'x', 'y'))
    const next = change(both, 'a', { options: options.slice(1) })
    expect(partOf(next, 'b').showIf).toEqual({ question: 'a', answers: ['y'] })
    expect(mistakesOf(next)).toEqual(['pages[1].showIf no-answers'])
  })

  test('in a copy, what depends on something that is copied depends on the copy', () => {
    const [, copy] = duplicate(form, 'one').pages
    const [a, b] = questionsOf([copy!])
    expect(a).toMatchObject({ goTo: { x: 'two', y: '#end' } })
    expect(a!.id).not.toBe('a')
    expect(b!.showIf).toEqual({ question: a!.id, answers: ['x'] })
  })

  test('the copy of a question does not decide, and depends on the same one', () => {
    const copyAfter = (id: string) => questionsOf(duplicate(form, id).pages)
    expect(copyAfter('a')[1]).not.toHaveProperty('goTo')
    expect(copyAfter('b')[2]!.showIf).toEqual({ question: 'a', answers: ['x'] })
    const blocks = duplicate(form, 'b1').pages[0]!.blocks
    expect(blocks[1]!.questions[0]).not.toHaveProperty('goTo')
    expect(blocks[1]!.questions[1]!.showIf!.question).toBe(blocks[1]!.questions[0]!.id)
  })
})
