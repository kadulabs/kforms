import { type TSchema, Type } from 'typebox'
import { Id, idPattern } from './id.ts'

/** In place of a page, to go to the end of the form. It cannot be the identifier of any. */
export const theEnd = '#end'

/** What has to be true of what is answered to a question of before. Without anything but the question, it is half done. */
export interface Check {
  question: string
  /** For the ones with a few answers. With one of these it is enough. */
  answers?: string[]
  /** For an amount, a day or a time: from this one on. It is written as in an answer. */
  min?: number | string
  /** And until this one. */
  max?: number | string
  /** Whether there is an answer, whatever it is. */
  answered?: boolean
}

/** What has to be true for something to appear. If there are several, all of them or any of them. */
export type Condition = Check | { all: Check[] } | { any: Check[] }

/** A condition with more than these is not understood by anybody. */
export const mostChecks = 10

const strict = { additionalProperties: false }
const Limit = Type.Optional(Type.Unsafe<number | string>({ type: ['number', 'string'] }))
const ofAnswers = Type.Object({ question: Id, answers: Type.Array(Id) }, strict)
const ofAnswered = Type.Object({ question: Id, answered: Type.Boolean() }, strict)
const ofLimits = Type.Object({ question: Id, min: Limit, max: Limit }, strict)
const several = (name: string) =>
  Type.Object({ [name]: Type.Array(Type.Object({}), { maxItems: mostChecks }) }, strict)

/**
 * What can be written in a condition, by what there is in it: with only one schema for all, what is wrong in it would be said
 * once for each one that it is not.
 */
export const schemaOfCondition = (condition: object): TSchema => {
  const name = ['all', 'any'].find((each) => each in condition)
  return name ? several(name) : schemaOfCheck(condition)
}
export const schemaOfCheck = (check: object): TSchema =>
  'answers' in check ? ofAnswers : 'answered' in check ? ofAnswered : ofLimits

/** In the schema it is only an object: what there is in it is checked apart. */
const AnyCondition = Type.Optional(Type.Unsafe<Condition>(Type.Object({})))
export const showIf = AnyCondition
export const requiredIf = AnyCondition

/** What a condition can decide of a part: whether it appears, and whether it has to be answered. */
export const conditionNames = ['showIf', 'requiredIf'] as const
export type ConditionName = (typeof conditionNames)[number]
type WithConditions = { [Name in ConditionName]?: Condition }

/** With what a question has to be answered. Nothing, if it is always so: then it does not count. */
export const requiredIfOf = (question: {
  required?: boolean
  requiredIf?: Condition
}): Condition | undefined => (question.required ? undefined : question.requiredIf)

export const checksOf = (condition: Condition | undefined): Check[] =>
  !condition ? [] : 'all' in condition ? condition.all : 'any' in condition ? condition.any : [condition]
/** Whether it is enough with one of its checks. */
export const isAnyEnough = (condition: Condition | undefined): boolean =>
  condition !== undefined && 'any' in condition
/** The same part, with the checks of its conditions changed. */
export const withChecks = <Each extends WithConditions>(part: Each, change: (check: Check) => Check): Each =>
  conditionNames.reduce((each, name) => {
    const had = each[name]
    return had ? { ...each, [name]: conditionWith(checksOf(had).map(change), isAnyEnough(had))! } : each
  }, part)
/** The only way to write each condition: with a single check, there is nothing to put together. */
export const conditionWith = (checks: Check[], isOneEnough: boolean): Condition | undefined =>
  checks.length < 2 ? checks[0] : isOneEnough ? { any: checks } : { all: checks }

/** The page that is seen after this one, in place of the next one. */
export const Target = Type.String({ pattern: `^#end$|${idPattern}` })

/** For the questions that have only one answer of a few: where each one goes when its page ends. */
export const jumps = { goTo: Type.Optional(Type.Record(Type.String(), Target)) }
