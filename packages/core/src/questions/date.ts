import { Type } from 'typebox'
import { formatDay } from '../format.ts'
import { keyed } from './answer-key.ts'
import { summarizeDays } from './summary.ts'
import { defineType, greaterThan, questionSchema } from './type.ts'

/** Year, month and day, without time zone: it is the same day for everybody. */
const Day = Type.String({ pattern: '^[1-9]\\d{3}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$' })

export const date = defineType({
  schema: questionSchema('date', {
    min: Type.Optional(Day),
    max: Type.Optional(Day),
    ...keyed({ right: Type.Optional(Day) }),
  }),
  kind: 'day',
  review: (question) => greaterThan(question, 'min', 'max'),
  read(value, { min, max }) {
    if (value === '') return undefined
    if (typeof value !== 'string' || !isDay(value)) return { problem: { code: 'not-a-date' } }
    // Written in this way, the order of the text is the order of the days.
    if (min !== undefined && value < min) return { problem: { code: 'too-early', limit: min } }
    if (max !== undefined && value > max) return { problem: { code: 'too-late', limit: max } }
    return { answer: value }
  },
  lines: (answer, _question, language) => [formatDay(answer, language)],
  summarize: summarizeDays,
  scoring: {
    right: ({ answerKey: { right } = {} }, language) => (right ? [formatDay(right, language)] : []),
    isPossible: ({ min, max, answerKey: { right } = {} }) =>
      !right || ((!min || right >= min) && (!max || right <= max)),
    share: (answer, { answerKey: { right } = {} }) => Number(answer === right),
  },
})

function isDay(value: string): boolean {
  if (!/^[1-9]\d{3}-\d\d-\d\d$/.test(value)) return false
  const day = new Date(`${value}T00:00:00Z`)
  // Some engines turn 30 February into 2 March.
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(value)
}
