import { type Static, Type } from 'typebox'
import { cleanText } from './clean.ts'
import type { Mistake, ProblemCode } from './type.ts'

// What a text has to be like, besides how long it is: only digits, or that it begins, ends or has something in it.

export const mostPatternTexts = 20
export const longestPatternText = 100

const texts = Type.Optional(
  Type.Array(Type.String({ maxLength: longestPatternText }), { maxItems: mostPatternTexts }),
)
/** In all of them but `digits` and `lacks`, one of its `texts` is enough. */
export const pattern = Type.Optional(
  Type.Object(
    { rule: Type.Enum(['digits', 'starts', 'ends', 'has', 'lacks']), texts },
    { additionalProperties: false },
  ),
)
/** Of an address, only whose it is. */
export const endOfAddress = Type.Optional(
  Type.Object({ rule: Type.Enum(['ends']), texts }, { additionalProperties: false }),
)
export type Pattern = NonNullable<Static<typeof pattern>>
export type PatternRule = Pattern['rule']

/** The ones that say something. */
export const patternTexts = ({ texts: written = [] }: Pattern): string[] =>
  written.map(cleanText).filter((text) => text !== '')

const codes = {
  digits: 'not-digits',
  starts: 'other-start',
  ends: 'other-end',
  has: 'without-text',
  lacks: 'with-text',
} as const satisfies Record<PatternRule, ProblemCode>

/** Which rule was not followed, to say it. */
export const ruleOf = (code: string): PatternRule | undefined =>
  (Object.keys(codes) as PatternRule[]).find((rule) => codes[rule] === code)

/** People write a long number in groups. */
export const withoutGroups = (value: string) => value.replace(/[\s.-]/g, '')

/** What is wrong with an answer that is already clean. Capital letters do not matter. */
export function patternProblem(
  answer: string,
  asked: Pattern | undefined,
  isAddress = false,
): ProblemCode | undefined {
  if (!asked) return undefined
  const { rule } = asked
  if (rule === 'digits') return /^\d+$/.test(answer) ? undefined : codes.digits
  const said = answer.toLowerCase()
  const all = patternTexts(asked).map((text) => text.toLowerCase())
  if (all.length === 0) return undefined
  const isIn = {
    starts: (text: string) => said.startsWith(text),
    ends: (text: string) => said.endsWith(text) && (!isAddress || isWhole(said, text)),
    has: (text: string) => said.includes(text),
    lacks: (text: string) => said.includes(text),
  }[rule]
  return all.some(isIn) === (rule !== 'lacks') ? undefined : codes[rule]
}

/** With `example.org`, an address of `another-example.org` is of somebody else. */
function isWhole(address: string, end: string): boolean {
  const before = address.slice(0, -end.length)
  return before === '' || /^[@.]/.test(end) || /[@.]$/.test(before)
}

/** A rule that does not say with what. */
export const reviewPattern = (asked: Pattern | undefined): Mistake[] =>
  asked && asked.rule !== 'digits' && patternTexts(asked).length === 0
    ? [{ path: 'pattern.texts', code: 'no-text' }]
    : []
