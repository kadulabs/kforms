import { type Static, type TProperties, Type } from 'typebox'
import { formatOf } from './format.ts'
import { Id, idPattern } from './id.ts'
import { Label, LongText } from './type.ts'

// What a question has in a questionnaire. Who answers sees its points. All that is in `answerKey` says which one is the right
// answer, so it never goes out of the server while somebody can still answer: see `withoutKeys`.

/** The most that a question can be worth. */
export const mostPoints = 1000

/** For the types that can be worth points: what each one adds to its key. */
export const keyed = <Properties extends TProperties>(properties: Properties) => ({
  /** Without them, it does not count for the score. */
  points: Type.Optional(Type.Number({ minimum: 0, maximum: mostPoints })),
  answerKey: Type.Optional(
    Type.Object(
      {
        ...properties,
        /** Why that one is the right one. */
        explanation: Type.Optional(LongText),
        format: formatOf(['explanation']),
      },
      { additionalProperties: false },
    ),
  ),
})

/** The ones that are right, by the identifier of each answer, and what is said to who chooses each one. */
export const amongOutcomes = {
  right: Type.Optional(Type.Array(Id)),
  messages: Type.Optional(
    Type.Unsafe<Record<string, string>>(
      Type.Record(Type.String({ pattern: idPattern }), Label, { additionalProperties: false }),
    ),
  ),
}

/** All the points or none. If not, each part that is right has its own. */
export const whole = { whole: Type.Optional(Type.Boolean()) }

/** What to look at to correct it, only for who corrects it. */
export const guide = { guide: Type.Optional(LongText) }

type Outcomes = { [Name in keyof typeof amongOutcomes]?: Static<(typeof amongOutcomes)[Name]> }

/** The names of the ones that are right. What is no longer in the question does not count. */
export const rightAmong = (outcomes: { id: string; label: string }[], { right = [] }: Outcomes = {}) =>
  outcomes.filter(({ id }) => right.includes(id)).map(({ label }) => label)
/** For the ones that only have one: any of the ones that are right. */
export const isRight = (chosen: string, { right = [] }: Outcomes = {}) => (right.includes(chosen) ? 1 : 0)

/** Each part that is right has its own points, or all of them have to be right. */
export function shareOf(parts: Record<string, boolean>, key: { whole?: boolean } = {}): number {
  const all = Object.values(parts)
  const hits = all.filter(Boolean).length
  return key.whole ? Number(hits === all.length) : hits / all.length
}
