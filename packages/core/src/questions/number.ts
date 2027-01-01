import { Type } from 'typebox'
import { formatAmount, formatNumber } from '../format.ts'
import { wordsOf } from '../words/index.ts'
import { keyed } from './answer-key.ts'
import { summarizeNumbers } from './summary.ts'
import { defineType, greaterThan, questionSchema } from './type.ts'

export const longestUnit = 20

export const number = defineType({
  schema: questionSchema('number', {
    min: Type.Optional(Type.Number()),
    max: Type.Optional(Type.Number()),
    /** How many are accepted. If it is not said, none. */
    decimals: Type.Optional(Type.Integer({ minimum: 0, maximum: 6 })),
    /** What it is of, such as €, % or «horas». It is read after the number, and it is not part of the answer. */
    unit: Type.Optional(Type.String({ maxLength: longestUnit })),
    ...keyed({
      right: Type.Optional(Type.Number()),
      /** What it can be away from the right one, up and down. */
      margin: Type.Optional(Type.Number({ minimum: 0 })),
    }),
  }),
  kind: 'number',
  review: (question) => greaterThan(question, 'min', 'max'),
  read(value, { min = -Infinity, max = Infinity, decimals = 0 }) {
    if (value === '') return undefined
    // The browser sends as it is what it cannot turn into a number.
    if (typeof value !== 'number' || !Number.isFinite(value)) return { problem: { code: 'not-a-number' } }
    if (Number(value.toFixed(decimals)) !== value)
      return { problem: { code: 'too-many-decimals', limit: decimals } }
    if (value < min) return { problem: { code: 'too-small', limit: min } }
    if (value > max) return { problem: { code: 'too-big', limit: max } }
    // JSON has no minus zero.
    return { answer: value === 0 ? 0 : value }
  },
  lines: (answer, { unit }, language) => [formatAmount(answer, unit, language)],
  summarize: summarizeNumbers,
  scoring: {
    right(question, language) {
      const range = rightRange(question)
      if (!range) return []
      const [from, to] = range
      const last = formatAmount(to, question.unit, language)
      return [from === to ? last : wordsOf(language).fromTo(formatNumber(from, language), last)]
    },
    isAnyRight: true,
    isPossible(question) {
      const [from, to] = rightRange(question) ?? []
      if (from === undefined || to === undefined) return true
      const { min = -Infinity, max = Infinity, decimals = 0 } = question
      const unit = 10 ** decimals
      // The first number that can be written from there on.
      return tidy(Math.ceil(tidy(Math.max(from, min) * unit)) / unit) <= Math.min(to, max)
    },
    share(answer, question) {
      const [from, to] = rightRange(question) ?? []
      return Number(from !== undefined && to !== undefined && from <= answer && answer <= to)
    },
  },
})

type WithKey = { answerKey?: { right?: number; margin?: number } }
/** From which one to which one it is right. */
export function rightRange({ answerKey: { right, margin = 0 } = {} }: WithKey): [number, number] | undefined {
  return right === undefined ? undefined : [tidy(right - margin), tidy(right + margin)]
}

/** Without what a computer adds: 4.2 - 0.1 is 4.1000000000000005 for it. */
const tidy = (value: number) => Number(value.toPrecision(14))
