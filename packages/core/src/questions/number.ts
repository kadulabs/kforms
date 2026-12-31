import { Type } from 'typebox'
import { formatNumber } from '../format.ts'
import { summarizeNumbers } from './summary.ts'
import { defineType, greaterThan, questionSchema } from './type.ts'

export const number = defineType({
  schema: questionSchema('number', {
    min: Type.Optional(Type.Number()),
    max: Type.Optional(Type.Number()),
    /** How many are accepted. If it is not said, none. */
    decimals: Type.Optional(Type.Integer({ minimum: 0, maximum: 6 })),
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
  lines: (answer, _question, language) => [formatNumber(answer, language)],
  summarize: summarizeNumbers,
})
