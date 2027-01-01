import { describe, expect, test } from 'vitest'
import {
  checkAnswer,
  newForm,
  type Pattern,
  problemText,
  type Question,
  readForm,
  readPrefill,
  reviewForm,
  wordLanguages,
} from '../src/index.ts'

const text = (pattern: Pattern, more: object = {}) =>
  ({ id: 'q', type: 'text', label: 'Pregunta', pattern, ...more }) as Question
const email = (...texts: string[]) =>
  ({ id: 'q', type: 'email', label: 'Correo', pattern: { rule: 'ends', texts } }) as Question
const saidOf = (question: Question, value: unknown, language?: string) => {
  const { problem } = checkAnswer(question, value)
  return problem && problemText(problem, question, language)
}
const formWith = (question: Question) => {
  const form = newForm('Prueba')
  form.pages[0]!.blocks[0]!.questions = [question]
  return form
}

const codesOf = (question: Question) =>
  reviewForm(formWith(question)).map(({ path, code }) => [path.split('questions[0].')[1], code])
const isRefused = (question: object) => 'mistakes' in readForm(formWith(question as Question))
const given = (question: Question, value: string) => readPrefill(formWith(question), [['q', value]])
const quizWith = (right: string[], more: object = {}) => ({
  ...formWith(text({ rule: 'digits' }, { points: 1, answerKey: { right, ...more } })),
  quiz: true,
})

const quizCodes = (...args: Parameters<typeof quizWith>) =>
  reviewForm(quizWith(...args)).map(({ code }) => code)

describe('what a text has to be like', () => {
  test.each<[string, Question, string, string]>([
    ['begins with one of them', text({ rule: 'starts', texts: ['TFG-', 'TFM-'] }), 'tfm-2027', 'tfm-2027'],
    ['ends with one of them', text({ rule: 'ends', texts: ['.pdf'] }), 'Memoria.PDF', 'Memoria.PDF'],
    [
      'has it in the middle',
      text({ rule: 'has', texts: ['orcid.org'] }),
      'https://orcid.org/0',
      'https://orcid.org/0',
    ],
    ['does not have it', text({ rule: 'lacks', texts: ['http'] }), 'Una página', 'Una página'],
    [
      'with the same letter, written in two ways',
      text({ rule: 'has', texts: ['mari\u0301a'] }),
      'MARÍA',
      'MARÍA',
    ],
    ['only digits, and the zeros stay', text({ rule: 'digits' }), ' 007 123.456-7 ', '0071234567'],
    [
      'how many digits, without what is between them',
      text({ rule: 'digits' }, { maxLength: 9 }),
      '100 123 456',
      '100123456',
    ],
    ['nothing is asked while it is not said with what', text({ rule: 'ends', texts: [' '] }), 'Hola', 'Hola'],
  ])('%s', (_, question, value, answer) => {
    expect(checkAnswer(question, value)).toEqual({ answer })
    expect(checkAnswer(question, answer)).toEqual({ answer })
  })

  test.each<[string, Question, string, string]>([
    ['letters', text({ rule: 'digits' }), '12B', 'Escribe sólo cifras.'],
    ['only signs', text({ rule: 'digits' }), '---', 'Escribe sólo cifras.'],
    [
      'another beginning',
      text({ rule: 'starts', texts: ['TFG-', 'TFM-'] }),
      'Mi TFG-1',
      'Tiene que empezar por «TFG-» o «TFM-».',
    ],
    ['another end', text({ rule: 'ends', texts: ['.pdf'] }), 'memoria.docx', 'Tiene que acabar en «.pdf».'],
    ['without it', text({ rule: 'has', texts: [' sí '] }), 'No', 'Tiene que llevar «sí».'],
    [
      'with one of them',
      text({ rule: 'lacks', texts: ['http', 'www'] }),
      'Mira WWW.example.org',
      'No puede llevar «http» o «www».',
    ],
    [
      'with its own message',
      text({ rule: 'digits' }, { message: 'Son las 7 cifras de tu carné.' }),
      'A-1',
      'Son las 7 cifras de tu carné.',
    ],
    ['too few digits', text({ rule: 'digits' }, { minLength: 9 }), '1 2 3', 'Escribe al menos 9 caracteres.'],
  ])('is not accepted: %s', (_, question, value, message) => {
    expect(saidOf(question, value)).toBe(message)
  })

  test.each(wordLanguages)('is said in %s', (language) => {
    const said = (['digits', 'starts', 'ends', 'has', 'lacks'] as const).map((rule) =>
      saidOf(text({ rule, texts: ['ab', 'cd'] }), rule === 'lacks' ? 'xabx' : 'x', language),
    )
    expect(said).toMatchSnapshot(language)
  })
})

describe('whose an address is', () => {
  test.each([
    [['@example.org'], 'ana@example.org', true],
    [['@example.org'], 'ana@Example.ORG', true],
    [['@example.org'], 'ana@students.example.org', false],
    // Without the @, also the ones that are inside of it, but not the one of somebody else.
    [['example.org'], 'ana@example.org', true],
    [['example.org'], 'ana@students.example.org', true],
    [['example.org'], 'ana@another-example.org', false],
    [['.org'], 'ana@another-example.org', true],
    [['example.com', 'example.org'], 'ana@example.org', true],
    [['office@example.org'], 'office@example.org', true],
    [['office@example.org'], 'post-office@example.org', false],
  ])('with %j, %s', (texts, address, isAccepted) => {
    expect(saidOf(email(...texts), address) === undefined).toBe(isAccepted)
  })

  test('is said, and that it is not an address is said before', () => {
    expect(saidOf(email('example.org'), 'ana@example.com')).toBe('Tiene que acabar en «example.org».')
    expect(saidOf(email('example.org'), 'ana')).toContain('Escribe un correo completo')
  })
})

describe('in a form', () => {
  test('a rule that does not say with what cannot be published', () => {
    expect(codesOf(text({ rule: 'starts', texts: ['', ' '] }))).toEqual([['pattern.texts', 'no-text']])
    expect(codesOf(text({ rule: 'has' }))).toEqual([['pattern.texts', 'no-text']])
    expect(codesOf(email())).toEqual([['pattern.texts', 'no-text']])
    expect(codesOf(text({ rule: 'digits' }))).toEqual([])
    expect(codesOf(email('example.org'))).toEqual([])
  })

  test('only the rules that there are, and in an address only how it ends', () => {
    expect(isRefused(text({ rule: 'digits' }))).toBe(false)
    expect(isRefused(text({ rule: 'sounds', texts: ['a'] } as unknown as Pattern))).toBe(true)
    expect(isRefused({ ...email('a'), pattern: { rule: 'has', texts: ['a'] } })).toBe(true)
  })

  test('in a link comes what can be finished, and nothing that has to be written again', () => {
    expect(given(text({ rule: 'ends', texts: ['-2027'] }), 'TFG')).toEqual({ q: 'TFG' })
    expect(given(text({ rule: 'digits' }), 'TFG')).toEqual({})
    expect(given(email('example.org'), 'ana@example.com')).toEqual({})
  })

  test('the right answer of a questionnaire has to be one that can be written', () => {
    expect(quizCodes(['cuatro'])).toEqual(['right-not-possible'])
    expect(quizCodes(['cuatro', '4'])).toEqual([])
    expect(quizCodes(['cuatro'], { inside: true })).toEqual([])
  })
})
