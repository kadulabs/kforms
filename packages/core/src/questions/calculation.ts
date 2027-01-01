import { Type } from 'typebox'
import { longestFormula } from '../calculation/parse.ts'

/** What comes out instead of being answered. */
export interface Calculation {
  /** Such as `{nights} * 40`, with the questions that go before. */
  formula: string
  /** What comes out is only proposed: who answers can put another thing. */
  canChange?: boolean
  /** The day when it is answered. It is not written in a form: see `onDay`. */
  today?: string
  /** What comes out with what is answered, maybe nothing. It is not written in a form: see `seenWith`. */
  result?: { answer?: number | string }
}

/** For the types that can be calculated. */
export const calculated = {
  calculation: Type.Optional(
    Type.Unsafe<Calculation>(
      Type.Object(
        { formula: Type.String({ maxLength: longestFormula }), canChange: Type.Optional(Type.Boolean()) },
        { additionalProperties: false },
      ),
    ),
  ),
}

/** How it is calculated. Nothing, if it is only answered. */
export const calculationOf = (question: object): Calculation | undefined =>
  (question as { calculation?: Calculation }).calculation

/** Nobody answers it. The ones that only have a proposal are answered as any other. */
export function isCalculated(question: object): boolean {
  const calculation = calculationOf(question)
  return calculation !== undefined && !calculation.canChange
}
