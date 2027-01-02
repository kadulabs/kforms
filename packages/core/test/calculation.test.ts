import { describe, expect, test } from 'vitest'
import {
  calculate,
  calculationOf,
  canScore,
  change,
  checkAnswer,
  checkAnswers,
  compareForms,
  duplicate,
  faultIn,
  type Form,
  functionNames,
  mistakeText,
  newForm,
  newQuestion,
  onDay,
  proposalOf,
  type Question,
  type QuestionTypeName,
  questionsOf,
  readForm,
  readPrefill,
  reviewForm,
  seenWith,
  tokensOf,
} from '../src/index.ts'

const ask = (type: QuestionTypeName, id: string, more: object = {}) =>
  ({ ...newQuestion(type), id, label: id, ...more }) as Question
const options = (...ids: string[]) => ({ options: ids.map((id) => ({ id, label: id.toUpperCase() })) })

const before = [
  ask('number', 'nights'),
  ask('number', 'price', { decimals: 2, unit: '€' }),
  ask('date', 'from'),
  ask('date', 'to'),
  ask('time', 'start'),
  ask('time', 'end'),
  ask('text', 'name'),
  ask('yes-no', 'car'),
  ask('consent', 'rules', { required: false }),
  ask('choice', 'room', options('single', 'double')),
  ask('choices', 'extras', options('lunch', 'dinner')),
  ask('rating', 'stars'),
  ask('file', 'papers'),
  ask('ranking', 'order', options('a', 'b')),
]
const pick = (option: string) => ({ option })
const given: Record<string, unknown> = {
  nights: 3,
  price: 40.5,
  from: '2027-01-31',
  to: '2027-03-15',
  start: '09:30',
  end: '11:00',
  name: 'Inés',
  car: true,
  rules: true,
  room: pick('double'),
  extras: [pick('lunch')],
  stars: 4,
}
const find = (values: Record<string, unknown>) => (id: string) => {
  const question = before.find((each) => each.id === id)
  return question && { question, answer: values[id] }
}
/** What comes out. Nothing, if it cannot be known. */
const result = (type: QuestionTypeName, formula: string, values = given, more: object = {}) =>
  calculate(formula, ask(type, 'total', { decimals: 6, ...more }), {
    find: find(values),
    today: '2027-03-10',
  }).value
const number = (formula: string, values = given) => result('number', formula, values)

const yearsTo = (from: string, to: string) => number('yearsBetween({from}, {to})', { from, to })

describe('a formula', () => {
  test.each([
    ['2 + 3 * 4', 14],
    ['(2 + 3) * 4', 20],
    ['10 - 2 - 3', 5],
    ['-3 + 5', 2],
    ['2 * -3', -6],
    ['--2', 2],
    ['8 / 4 / 2', 1],
    ['0.1 + 0.2', 0.3],
    ['200 * 21%', 42],
    ['{nights} * {price}', 121.5],
    ['{stars} * 2', 8],
    ['sum(1, 2, 3)', 6],
    ['average(1, 2, 6)', 3],
    ['min(3, 1, 2)', 1],
    ['max(3, 1, 2)', 3],
    ['round(2.5)', 3],
    ['round(-2.5)', -3],
    ['round(1.005, 2)', 1.01],
    ['round(1.25, 1)', 1.3],
    ['roundUp(2.01)', 3],
    ['roundUp(0.1 * 30)', 3],
    ['roundDown(2.99)', 2],
    ['round(-0.2)', 0],
    ['count({extras})', 1],
    ['if(1 < 2, 10, 20)', 10],
    ['if({nights} > 7, 30, {nights} > 2, 40, 50)', 40],
    ['if({car}, 5, 0)', 5],
    ['if({room:double}, 60, 40)', 60],
    ['if({extras:dinner}, 20, 0) + if({extras:lunch}, 12, 0)', 12],
    ['if(and({car}, {nights} = 3), 1, 0)', 1],
    ['if(or(not({car}), {nights} <> 3), 1, 0)', 0],
    ['if("a" = "a", 1, 0)', 1],
    ['if({rules}, 1, 0)', 1],
  ])('%s is %d', (formula, value) => {
    expect(number(formula)).toBe(value)
  })

  test.each([
    ['daysBetween({from}, {to})', 43],
    ['{to} - {from}', 43],
    ['daysBetween({to}, {from})', -43],
    ['yearsBetween({from}, {to})', 0],
    ['year({to}) * 100 + month({to})', 202703],
    // It is a Monday.
    ['weekday({to})', 1],
    ['weekday({from})', 7],
    ['minutesBetween({start}, {end})', 90],
    ['hoursBetween({start}, {end})', 1.5],
    ['hoursBetween({end}, {start})', -1.5],
    ['daysBetween(today(), {to})', 5],
  ])('with days and times, %s is %d', (formula, value) => {
    expect(number(formula)).toBe(value)
  })

  test('an age is of whole years', () => {
    expect(yearsTo('2009-03-15', '2027-03-14')).toBe(17)
    expect(yearsTo('2009-03-15', '2027-03-15')).toBe(18)
    expect(yearsTo('2008-02-29', '2026-02-28')).toBe(17)
    expect(yearsTo('2008-02-29', '2026-03-01')).toBe(18)
    expect(yearsTo('2027-03-15', '2009-03-15')).toBe(-18)
  })

  test.each([
    ['addDays({from}, 1)', '2027-02-01'],
    ['{from} + 1', '2027-02-01'],
    ['{from} - 31', '2026-12-31'],
    ['addMonths({from}, 1)', '2027-02-28'],
    ['addMonths({from}, -2)', '2026-11-30'],
    ['addMonths({from}, 24)', '2029-01-31'],
    ['today()', '2027-03-10'],
    ['max({from}, {to})', '2027-03-15'],
    ['if({car}, {from}, {to})', '2027-01-31'],
  ])('%s is the day %s', (formula, day) => {
    expect(result('date', formula)).toBe(day)
  })

  test('a time does not go on to the next day', () => {
    expect(result('time', 'addMinutes({start}, 90)')).toBe('11:00')
    expect(result('time', 'addMinutes({start}, 900)')).toBeUndefined()
    expect(result('time', 'addMinutes({start}, -600)')).toBeUndefined()
  })

  test.each([
    ['"Reserva de " & {name}', 'Reserva de Inés'],
    ['{nights} & " noches a " & {price}', '3 noches a 40,50\u00a0€'],
    ['"Del " & {from} & " al " & {to}', 'Del 31/01/2027 al 15/03/2027'],
    ['{room} & ", " & {extras}', 'DOUBLE, LUNCH'],
    ['upper({name})', 'INÉS'],
    ['lower("ABC")', 'abc'],
    ['{car}', 'Sí'],
    ['{nights} * 0.5', '1,5'],
    ['if({nights} > 2, "Larga", "Corta")', 'Larga'],
    ['"Dice ""hola"""', 'Dice "hola"'],
  ])('%s says «%s»', (formula, text) => {
    expect(result('text', formula)).toBe(text)
  })
})

describe('without all the answers', () => {
  const some = { nights: 3 }
  test.each([
    // What is not bought does not count.
    ['{nights} + {price}', 3],
    ['sum({nights}, {price}, 1)', 4],
    ['{nights} - {price}', 3],
    ['{nights} * 2 + {price} * 5', 6],
    ['min({nights}, {price})', 3],
    ['min({nights}, {price}, 2)', 2],
    ['min(ifBlank({price}, 0), 20)', 0],
    ['min(count({extras}) * 5, 20)', 0],
    ['ifBlank({price}, 10) * {nights}', 30],
    ['if(isBlank({price}), 1, 2)', 1],
    ['if(isBlank({nights}), 1, 2)', 2],
    ['if(isBlank({extras}), 1, 2)', 1],
    // To choose none of several is an answer.
    ['if({extras:lunch}, 12, 0)', 0],
    ['count({extras})', 0],
    ['if({rules}, 1, 0)', 0],
    // One is enough.
    ['if(or({nights} = 3, {price} > 1), 1, 0)', 1],
    ['if(and({nights} = 4, {price} > 1), 1, 0)', 0],
  ])('%s is %d', (formula, value) => {
    expect(number(formula, some)).toBe(value)
  })

  test.each([
    '{price}',
    '{nights} * {price}',
    '{price} - {nights}',
    '{price} + {price}',
    'if({price} > 10, 1, 2)',
    'if({room:double}, 60, 40)',
    'if({car}, 1, 0)',
    'if(not({car}), 1, 0)',
    'daysBetween({from}, {to})',
    // A limit is not what somebody has answered.
    'min({price}, 600)',
    'max({price} - 100, 0)',
    'min({price}, 20 * 30)',
    // It is not a number.
    '1 / 0',
    '0 / 0',
    '-1 / (2 - 2)',
  ])('%s gives nothing', (formula) => {
    expect(number(formula, some)).toBeUndefined()
  })

  test('a text needs all of its parts', () => {
    expect(result('text', '"Reserva de " & {name}', some)).toBeUndefined()
    expect(result('text', '"Reserva de " & ifBlank({name}, "nadie")', some)).toBe('Reserva de nadie')
  })
})

test('there is a test of each function', () => {
  const written = [
    'sum average min max round roundUp roundDown count today daysBetween yearsBetween addDays addMonths year month weekday',
    'minutesBetween hoursBetween addMinutes upper lower if and or not isBlank ifBlank',
  ]
  expect([...functionNames]).toEqual(written.join(' ').split(' '))
})

test('its pieces are all of it, also when it is not well written', () => {
  for (const formula of [
    '{nights}*40 ',
    'sum( {a:b} ,2.5)',
    '[Otra cosa] + "sin cerrar',
    '¿?;€ {Mal}',
    '[sin',
  ])
    expect(
      tokensOf(formula)
        .map(({ text }) => text)
        .join(''),
    ).toBe(formula)
})

/** With the total at the end. */
function trip(formula: string, more: object = {}, type: QuestionTypeName = 'number'): Form {
  const form = newForm('Una estancia')
  const [page] = form.pages
  page!.title = 'La estancia'
  page!.blocks[0]!.questions = [
    ...structuredClone(before.slice(0, 4)),
    ask('yes-no', 'car'),
    ask('choice', 'room', options('single', 'double')),
    ask('ranking', 'order', options('a', 'b')),
    ask(type, 'total', { calculation: { formula }, ...(type === 'number' && { decimals: 2 }), ...more }),
    ask('text', 'why', { showIf: { question: 'total', min: 100 } }),
  ]
  if (type !== 'number') page!.blocks[0]!.questions.pop()
  return form
}
const mistakesOf = (form: Form) => reviewForm(form).map(({ path, ...mistake }) => ({ ...mistake, path }))
const faultOf = (formula: string, type?: QuestionTypeName) => {
  const [mistake] = mistakesOf(trip(formula, {}, type))
  return mistake && [mistake.code, mistake.detail, mistake.other].filter(Boolean).join(' ')
}

const read = (calculation: object) => {
  const form = trip('1') as unknown as { pages: { blocks: { questions: object[] }[] }[] }
  Object.assign(form.pages[0]!.blocks[0]!.questions[7]!, { calculation })
  const found = readForm(form)
  return 'mistakes' in found ? found.mistakes.map(({ code }) => code) : []
}
const idsIn = (form: Form, values: object) =>
  questionsOf(seenWith(form, { ...values }).pages).map(({ id }) => id)
const formulaIn = (form: Form, page: number) =>
  questionsOf([form.pages[page]!]).flatMap((each) => calculationOf(each)?.formula ?? [])[0]

describe('a formula that is wrong', () => {
  test.each([
    ['', 'no-formula'],
    ['  ', 'no-formula'],
    ['{nights} *', 'wrong-formula unfinished'],
    ['({nights} * 2', 'wrong-formula unfinished'],
    ['sum(1, 2', 'wrong-formula unfinished'],
    ['{nights} 2', 'wrong-formula unexpected 2'],
    ['{nights} * 2)', 'wrong-formula unexpected )'],
    ['1 < 2 < 3', 'wrong-formula unexpected <'],
    ['sum(1, , 2)', 'wrong-formula unexpected ,'],
    ['hola', 'wrong-formula unexpected hola'],
    ['"sin cerrar', 'wrong-formula unexpected "sin cerrar'],
    ['[Noches] * 2', 'wrong-formula unknown-name [Noches]'],
    ['constructor(1)', 'wrong-formula unknown-function constructor'],
    ['toString(1)', 'wrong-formula unknown-function toString'],
    ['round(1, 2, 3)', 'wrong-formula wrong-count round'],
    ['if({car}, 1)', 'wrong-formula wrong-count if'],
    ['sum()', 'wrong-formula wrong-count sum'],
    ['daysBetween({nights}, {from})', 'wrong-formula wrong-kind daysBetween'],
    ['"a" + 1', 'wrong-formula wrong-kind +'],
    ['if({nights}, 1, 2)', 'wrong-formula wrong-kind if'],
    // The text of an option is not the same in all the languages.
    ['if({room} = "Doble", 1, 2)', 'wrong-formula wrong-kind ='],
    ['{room:triple}', 'wrong-formula unknown-option room'],
    ['{order}', 'wrong-formula not-usable order'],
    ['{from}', 'wrong-formula other-result'],
    ['{car}', 'wrong-formula other-result'],
    ['{other} * 2', 'no-source other'],
    ['{why} * 2', 'source-not-before why'],
    ['{total} + 1', 'source-not-before total'],
    [`${'('.repeat(60)}1${')'.repeat(60)}`, 'wrong-formula too-deep'],
    [`${'-'.repeat(60)}1`, 'wrong-formula too-deep'],
  ])('%s', (formula, mistake) => {
    expect(faultOf(formula)).toBe(mistake)
  })

  test('the result has to be of its question', () => {
    expect(faultOf('{nights} + 1', 'date')).toBe('wrong-formula other-result')
    expect(faultOf('{from} + 1', 'date')).toBeUndefined()
    expect(faultOf('{nights} + 1', 'text')).toBeUndefined()
    expect(faultOf('"10:00"', 'time')).toBe('wrong-formula other-result')
  })

  test('is said to who writes the form', () => {
    const [mistake] = reviewForm(trip('suma(1)'))
    expect(mistakeText(mistake!)).toContain(
      'pages[0].blocks[0].questions[7].calculation.formula: no hay ninguna función «suma»',
    )
  })

  test('does not stop anything in a draft', () => {
    const form = trip('{nights} *')
    expect(checkAnswers(form, { nights: 3 })).toEqual({ answers: { nights: 3 }, problems: [] })
  })

  test('is not too long, nor says anything else', () => {
    expect(read({ formula: '1' })).toEqual([])
    expect(read({ formula: '1'.repeat(2001) })).toEqual(['longer-than'])
    expect(read({ formula: '1', result: { answer: 1 } })).toEqual(['unknown-property'])
    expect(read({})).toEqual(['missing-property'])
  })
})

describe('a question that is calculated', () => {
  const form = trip('{nights} * {price}', { required: true, unit: '€' })
  const answersWith = (values: Record<string, unknown>, of = form) => checkAnswers(of, values)

  test('has its answer as the others', () => {
    expect(mistakesOf(form)).toEqual([])
    expect(readForm(form)).toEqual({ form })
    expect(answersWith({ nights: 3, price: 40.55 })).toEqual({
      answers: { nights: 3, price: 40.55, total: 121.65 },
      problems: [],
    })
  })

  test('nobody can say another thing', () => {
    expect(answersWith({ nights: 3, price: 40, total: 1 }).answers).toMatchObject({ total: 120 })
    expect(answersWith({ total: 1 })).toEqual({ answers: {}, problems: [] })
  })

  test('has the decimals that it says', () => {
    expect(answersWith({ nights: 1 }, trip('{nights} / 3')).answers).toMatchObject({ total: 0.33 })
    expect(answersWith({ nights: 1 }, trip('{nights} / 3', { decimals: undefined })).answers).toMatchObject({
      total: 0,
    })
  })

  test('its limits are for who answers', () => {
    const limited = trip('{nights} * {price}', { max: 100 })
    expect(answersWith({ nights: 3, price: 40 }, limited).problems).toEqual([
      { question: 'total', code: 'too-big', limit: 100 },
    ])
  })

  test('other things can depend on it', () => {
    expect(idsIn(form, { nights: 3, price: 40 })).toContain('why')
    expect(idsIn(form, { nights: 2, price: 40 })).not.toContain('why')
  })

  test('another one can be calculated with it', () => {
    const more = structuredClone(form)
    more.pages[0]!.blocks[0]!.questions.push(
      ask('number', 'tax', { decimals: 2, calculation: { formula: '{total} * 21%' } }),
    )
    expect(answersWith({ nights: 1, price: 10 }, more).answers).toMatchObject({ total: 10, tax: 2.1 })
  })

  test('without what is not seen', () => {
    const hidden = trip('{nights} * {price}')
    Object.assign(questionsOf(hidden.pages)[1]!, { showIf: { question: 'nights', min: 5 } })
    expect(answersWith({ nights: 3, price: 40 }, hidden).answers).not.toHaveProperty('total')
  })

  test('with the day when it is answered, and then it does not change', () => {
    const late = trip('daysBetween({from}, today())')
    const sent = checkAnswers(onDay(late, '2027-02-10'), { from: '2027-01-31' }).answers
    expect(sent).toEqual({ from: '2027-01-31', total: 10 })
    // A month later nobody says which day it is.
    expect(checkAnswers(late, sent).answers).toEqual(sent)
  })

  test('is not asked, nor worth points, nor comes in a link', () => {
    const total = questionsOf(form.pages)[7]!
    expect(canScore(total)).toBe(false)
    expect(canScore(before[0]!)).toBe(true)
    expect(
      readPrefill(form, [
        ['total', '5'],
        ['nights', '2'],
      ]),
    ).toEqual({ nights: 2 })
  })
})

describe('what comes out, if it is only a proposal', () => {
  const calculation = { formula: '{nights} * {price}', canChange: true }
  const form = trip('', { calculation, max: 500 })
  const known = { nights: 3, price: 40 }
  const totalIn = (values: object, of = form) => {
    const total = questionsOf(seenWith(of, { ...values }).pages).find(({ id }) => id === 'total')!
    return { proposal: proposalOf(total), ...checkAnswer(total, (values as { total?: unknown }).total) }
  }

  test('is the answer, until somebody gives another one', () => {
    expect(readForm(form)).toEqual({ form })
    expect(totalIn(known)).toEqual({ proposal: 120, answer: 120 })
    expect(totalIn({ ...known, total: 99.5 })).toEqual({ proposal: 120, answer: 99.5 })
    expect(totalIn({ ...known, total: '' })).toEqual({ proposal: 120, answer: 120 })
  })

  test('is checked as any other answer', () => {
    expect(totalIn({ ...known, total: 501 }).problem).toMatchObject({ code: 'too-big' })
    expect(totalIn({ nights: 300, price: 40 })).toEqual({
      proposal: 12_000,
      problem: { code: 'too-big', limit: 500 },
    })
  })

  test('has to be answered if nothing comes out and it is required', () => {
    const required = trip('', { calculation, required: true })
    expect(totalIn({ nights: 3 }, required)).toEqual({ proposal: undefined, problem: { code: 'missing' } })
    expect(totalIn({ nights: 3, total: 70 }, required)).toMatchObject({ answer: 70 })
    expect(totalIn({ nights: 3 }, form)).toEqual({ proposal: undefined })
  })

  test('the others depend on what there is in the end', () => {
    expect(idsIn(form, known)).toContain('why')
    expect(idsIn(form, { ...known, total: 99 })).not.toContain('why')
  })

  test('there is none when it cannot be changed, nor without the day that it needs', () => {
    expect(totalIn(known, trip('{nights} * {price}')).proposal).toBeUndefined()
    const late = trip('', { calculation: { formula: 'daysBetween({from}, today())', canChange: true } })
    const sent = { from: '2027-01-31', total: 12 }
    expect(totalIn(sent, late)).toEqual({ proposal: undefined, answer: 12 })
    expect(totalIn(sent, onDay(late, '2027-02-10'))).toEqual({ proposal: 10, answer: 12 })
  })

  test('is still one in a copy, and to stop being one is a change', () => {
    const copy = duplicate(form, form.pages[0]!.id)
    expect(calculationOf(questionsOf([copy.pages[1]!])[7]!)).toMatchObject({ canChange: true })
    const fixed = trip('', { calculation: { formula: calculation.formula }, max: 500 })
    expect(compareForms(form, fixed).changed.map(({ different }) => different)).toEqual([['calculation']])
  })
})

describe('with the rows of a table', () => {
  const columns = [
    { id: 'what', type: 'text', label: 'Concepto', required: true },
    { id: 'amount', type: 'number', label: 'Importe', decimals: 2, unit: '€' },
    { id: 'day', type: 'date', label: 'Fecha' },
    { id: 'hour', type: 'time', label: 'Hora' },
    { id: 'kind', type: 'choice', label: 'Tipo', options: [{ id: 'train', label: 'Tren' }] },
  ]
  const costs = ask('table', 'costs', { columns })
  const rows = [
    { what: 'Ida', amount: 45.1, day: '2027-03-11', hour: '09:30', kind: pick('train') },
    { what: 'Cena', day: '2027-03-09' },
    { what: 'Vuelta', amount: 45.2, kind: pick('train') },
  ]
  const of = (formula: string, type: QuestionTypeName, answer: object[] | undefined) =>
    calculate(formula, ask(type, 'total', type === 'number' ? { decimals: 6 } : {}), {
      find: (id) => (id === 'costs' ? { question: costs, answer } : undefined),
    }).value

  test.each([
    ['sum({costs:amount})', 90.3],
    ['sum({costs:amount}, 10, 0.7)', 101],
    ['average({costs:amount})', 45.15],
    ['max({costs:amount}) - min({costs:amount})', 0.1],
    ['daysBetween(min({costs:day}), max({costs:day}))', 2],
    // How many rows there are, and how many of them have something there.
    ['count({costs})', 3],
    ['count({costs:amount})', 2],
    ['count({costs:hour})', 1],
    ['if(isBlank({costs}), 1, 2)', 2],
  ])('%s is %j', (formula, value) => {
    expect(of(formula, 'number', rows)).toBe(value)
  })

  test('the first day, the last hour, and a list of what is written', () => {
    expect(of('min({costs:day})', 'date', rows)).toBe('2027-03-09')
    expect(of('max({costs:hour})', 'time', rows)).toBe('09:30')
    expect(of('"Gastos: " & {costs:what}', 'text', rows)).toBe('Gastos: Ida, Cena, Vuelta')
    expect(of('{costs:amount} & ""', 'text', rows)).toBe('45,10\u00a0€, 45,20\u00a0€')
  })

  test('without any row, there is nothing to add up, and they are none', () => {
    expect(of('sum({costs:amount})', 'number', undefined)).toBeUndefined()
    expect(of('sum({costs:amount}, 5)', 'number', undefined)).toBe(5)
    expect(of('count({costs})', 'number', undefined)).toBe(0)
    expect(of('if(isBlank({costs:amount}), 1, 2)', 'number', [{ what: 'Cena' }])).toBe(1)
  })

  test.each([
    ['{costs:amount} * 2', { code: 'wrong-kind', text: '*', wanted: 'number', got: 'numbers' }],
    ['{costs:amount}', { code: 'other-result', wanted: 'number', got: 'numbers' }],
    ['sum({costs:what})', { code: 'wrong-kind', text: 'sum', wanted: 'number', got: 'texts' }],
    ['sum({costs})', { code: 'wrong-kind', text: 'sum', wanted: 'number', got: 'rows' }],
    ['sum({costs:gone})', { code: 'unknown-option', text: 'costs' }],
  ])('%s cannot be calculated', (formula, fault) => {
    expect(faultIn(formula, ask('number', 'total'), () => ({ question: costs }))).toEqual(fault)
  })

  test('while somebody fills it in, the rows that are not right yet do not stop it', () => {
    const total = ask('number', 'total', { calculation: { formula: 'sum({costs:amount})' } })
    const why = ask('text', 'why', { showIf: { question: 'total', min: 100 } })
    const form = newForm('Gastos')
    form.pages[0]!.blocks[0]!.questions = [costs, total, why]
    const values = { costs: [{ what: 'Ida', amount: 60 }, { amount: 50 }, { amount: 'cien' }] }
    expect(questionsOf(seenWith(form, values).pages).map(({ id }) => id)).toEqual(['costs', 'total', 'why'])
    expect(checkAnswers(form, values)).toMatchObject({ answers: { total: 110 } })
    expect(checkAnswers(form, {}).answers).toEqual({})
  })
})

describe('when it is edited', () => {
  test('the copy of a page is calculated with its own questions', () => {
    const form = trip('sum({nights}, if({room:double}, 2, 1))')
    const copy = duplicate(form, form.pages[0]!.id)
    const ids = questionsOf([copy.pages[1]!]).map(({ id }) => id)
    expect(formulaIn(copy, 1)).toBe(`sum({${ids[0]}}, if({${ids[5]}:double}, 2, 1))`)
    expect(formulaIn(copy, 0)).toBe('sum({nights}, if({room:double}, 2, 1))')
  })

  test('without an option that it uses, it is said', () => {
    const form = change(trip('if({room:double}, 2, 1)'), 'room', options('single'))
    expect(mistakesOf(form)).toMatchObject([{ code: 'wrong-formula', detail: 'unknown-option' }])
  })

  test('what changes is how it is calculated', () => {
    const { changed } = compareForms(trip('{nights} * 2'), trip('{nights} * 3'))
    expect(changed.map(({ different }) => different)).toEqual([['calculation']])
  })
})
