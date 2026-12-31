import { describe, expect, test } from 'vitest'
import {
  acceptedText,
  answerLines,
  formatNumber,
  formatSize,
  problemText,
  type Question,
  wordLanguageOf,
  wordLanguages,
} from '../src/index.ts'
import type { ProblemCode } from '../src/questions/type.ts'

const files: Extract<Question, { type: 'file' }> = {
  id: 'files',
  type: 'file',
  label: 'Los ficheros',
  kinds: ['pdf', 'image'],
}
const date: Question = { id: 'day', type: 'date', label: 'El día' }

const problems: { code: ProblemCode; limit?: number | string }[] = [
  { code: 'missing' },
  { code: 'too-short', limit: 1 },
  { code: 'too-short', limit: 20 },
  { code: 'too-long', limit: 1500 },
  { code: 'not-a-number' },
  { code: 'too-many-decimals', limit: 0 },
  { code: 'too-many-decimals', limit: 1 },
  { code: 'too-many-decimals', limit: 2 },
  { code: 'too-small', limit: 1.5 },
  { code: 'too-big', limit: 12_000 },
  { code: 'not-a-date' },
  { code: 'too-early', limit: '2027-03-05' },
  { code: 'too-late', limit: '2027-03-15' },
  { code: 'not-a-time' },
  { code: 'before-time', limit: '09:00' },
  { code: 'after-time', limit: '18:30' },
  { code: 'not-an-email' },
  { code: 'not-a-phone' },
  { code: 'not-a-web' },
  { code: 'not-an-identity' },
  { code: 'not-a-passport' },
  { code: 'wrong-letter' },
  { code: 'not-a-postcode' },
  { code: 'not-an-iban' },
  { code: 'not-an-option' },
  { code: 'missing-text' },
  { code: 'too-few', limit: 2 },
  { code: 'too-many', limit: 3 },
  { code: 'not-together' },
  { code: 'missing-rows' },
  { code: 'too-many-files', limit: 1 },
  { code: 'program' },
  { code: 'empty-file' },
  { code: 'too-heavy', limit: 10 },
]

describe.each(wordLanguages)('in %s', (language) => {
  test('what is said to who answers', () => {
    const said = problems.map((problem) => problemText(problem, undefined, language))
    for (const text of said) expect(text).toMatch(/^\S.*[.]$/)
    expect(new Set(said).size).toBe(said.length)
    expect(said).toMatchSnapshot()
  })

  test('what a question of files takes', () => {
    const said = [
      acceptedText(files, undefined, language),
      acceptedText({ ...files, maxFiles: 3 }, undefined, language),
      acceptedText({ ...files, kinds: ['image'], maxFiles: 3 }, undefined, language),
      acceptedText({ ...files, kinds: [] }, undefined, language),
      acceptedText({ ...files, kinds: [], maxFiles: 3, maxSize: 50 }, undefined, language),
      problemText({ code: 'other-kind-of-file' }, files, language),
      problemText({ code: 'missing' }, files, language),
      problemText({ code: 'missing' }, { id: 'o', type: 'ranking', label: '', options: [] }, language),
    ]
    expect(new Set(said).size).toBe(said.length)
    expect(said).toMatchSnapshot()
  })

  test('what somebody has answered', () => {
    const lines = [
      answerLines({ id: 'n', type: 'number', label: '' }, 12_345.5, language),
      answerLines(date, '2027-03-05', language),
      answerLines({ id: 'y', type: 'yes-no', label: '' }, true, language),
      answerLines({ id: 'r', type: 'rating', label: '' }, 4, language),
      [formatSize(1_234_567, language), formatSize(900, language)],
    ]
    expect(lines).toMatchSnapshot()
  })
})

test('without a language, or in one without its words, it is in Spanish', () => {
  expect(formatNumber(1234.5, 'fr')).toBe(formatNumber(1234.5, 'es'))
  expect(problemText({ code: 'missing' })).toBe('Falta responder esta pregunta.')
  expect(wordLanguageOf('en-US')).toBe('en')
  expect(wordLanguageOf('ca-valencia')).toBe('ca')
  // The buttons of a form in French that was written in English are in English.
  expect(wordLanguageOf('fr', 'en')).toBe('en')
  expect(wordLanguageOf('fr', 'de')).toBe('es')
})
