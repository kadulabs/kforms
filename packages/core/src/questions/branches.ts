import { type Static, Type } from 'typebox'
import { Id, idPattern } from './id.ts'

/** In place of a page, to go to the end of the form. It cannot be the identifier of any. */
export const theEnd = '#end'

/** What has to be answered to a question of before, for something to appear. With one of the answers it is enough. */
export const Condition = Type.Object(
  { question: Id, answers: Type.Array(Id) },
  { additionalProperties: false },
)
export type Condition = Static<typeof Condition>
export const showIf = Type.Optional(Condition)

/** The page that is seen after this one, in place of the next one. */
export const Target = Type.String({ pattern: `^#end$|${idPattern}` })

/** For the questions that have only one answer of a few: where each one goes when its page ends. */
export const jumps = { goTo: Type.Optional(Type.Record(Type.String(), Target)) }
