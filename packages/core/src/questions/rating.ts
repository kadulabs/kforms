import { Type } from 'typebox'
import type { Question } from './index.ts'
import { defineType, Label, questionSchema, type Reading } from './type.ts'

/** What one of each end means, such as «Nada claro» and «Muy claro». */
const ends = { lowLabel: Type.Optional(Label), highLabel: Type.Optional(Label) }

/** What a rating has if it does not say it. */
const usual = { levels: 5, symbol: 'star' } as const

export const rating = defineType({
  schema: questionSchema('rating', {
    levels: Type.Optional(Type.Integer({ minimum: 2, maximum: 10 })),
    /** What it is seen with. If it is not said, with stars. */
    symbol: Type.Optional(Type.Union([Type.Literal('star'), Type.Literal('heart'), Type.Literal('number')])),
    ...ends,
  }),
  kind: 'number',
  read: (value, { levels = usual.levels }) => readLevel(value, 1, levels),
  lines: (answer, { levels = usual.levels }) => [`${answer} de ${levels}`],
})

/** How likely somebody is to recommend something: https://en.wikipedia.org/wiki/Net_promoter_score */
export const nps = defineType({
  schema: questionSchema('nps', ends),
  kind: 'number',
  start: () => ({ lowLabel: 'Nada probable', highLabel: 'Muy probable' }),
  read: (value) => readLevel(value, 0, 10),
  lines: (answer) => [`${answer} de 10`],
})

function readLevel(value: unknown, first: number, last: number): Reading<number> | undefined {
  if (value === '') return undefined
  return typeof value === 'number' && Number.isInteger(value) && value >= first && value <= last
    ? { answer: value === 0 ? 0 : value }
    : { problem: { code: 'not-an-option' } }
}

export interface Scale {
  first: number
  last: number
  symbol: 'star' | 'heart' | 'number'
  lowLabel?: string | undefined
  highLabel?: string | undefined
}

/** What there is to choose from in a question that is answered with a level. Nothing in the others. */
export function scaleOf(question: Question): Scale | undefined {
  if (question.type !== 'rating' && question.type !== 'nps') return undefined
  const { lowLabel, highLabel } = question
  if (question.type === 'nps') return { first: 0, last: 10, symbol: 'number', lowLabel, highLabel }
  const { levels: last, symbol } = { ...usual, ...question }
  return { first: 1, last, symbol, lowLabel, highLabel }
}
