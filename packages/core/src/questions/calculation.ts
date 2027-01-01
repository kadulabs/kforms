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

/** What comes out in each row of a table, in one of its columns. */
export interface RowCalculation {
  /** Such as `{distance} * 0.26`, with the columns that go before, and with the questions that go before the table. */
  formula: string
  /** As in a question. */
  today?: string
  /** What comes out in each row, from 0. Nothing, where it is not known. It is not written in a form: see `seenWith`. */
  results?: ({ answer?: number | string } | undefined)[]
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

/** The same, for a column of a table. */
export const calculatedInRow = {
  calculation: Type.Optional(
    Type.Unsafe<RowCalculation>(
      Type.Object({ formula: Type.String({ maxLength: longestFormula }) }, { additionalProperties: false }),
    ),
  ),
}

/** How it is calculated. Nothing, if it is only answered. */
export const calculationOf = (question: object): Calculation | undefined =>
  (question as { calculation?: Calculation }).calculation
/** The same, of a column of a table. */
export const rowCalculationOf = (column: object): RowCalculation | undefined =>
  (column as { calculation?: RowCalculation }).calculation

/** Nobody answers it. The ones that only have a proposal are answered as any other. */
export function isCalculated(question: object): boolean {
  const calculation = calculationOf(question)
  return calculation !== undefined && !calculation.canChange
}
