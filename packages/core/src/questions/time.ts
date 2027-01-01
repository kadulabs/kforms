import { Type } from 'typebox'
import { calculated } from './calculation.ts'
import { fixedOf, limit, reviewLimits } from './limits.ts'
import { summarizeTimes } from './summary.ts'
import { defineType, questionSchema } from './type.ts'

/** Hours and minutes, from 00:00 to 23:59, without time zone: it is the one of the clock of where it is. */
export const Time = Type.String({ pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' })

export const time = defineType({
  schema: questionSchema('time', {
    ...calculated,
    min: limit(Time),
    max: limit(Time),
  }),
  kind: 'time',
  review: reviewLimits,
  read(value, question) {
    if (value === '') return undefined
    const [, hour, minutes] =
      (typeof value === 'string' && /^(\d|[01]\d|2[0-3])[:.]([0-5]\d)$/.exec(value)) || []
    if (!hour) return { problem: { code: 'not-a-time' } }
    const answer = `${hour.padStart(2, '0')}:${minutes}`
    const [min, max] = [fixedOf(question.min), fixedOf(question.max)]
    // Written in this way, the order of the text is the order of the day.
    if (min !== undefined && answer < min) return { problem: { code: 'before-time', limit: min } }
    if (max !== undefined && answer > max) return { problem: { code: 'after-time', limit: max } }
    return { answer }
  },
  // In all the languages in the same way: with 24 hours nobody has to ask whether it is in the afternoon.
  lines: (answer) => [answer],
  summarize: summarizeTimes,
})
