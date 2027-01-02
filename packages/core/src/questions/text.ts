import { type Static, Type } from 'typebox'
import { guide, keyed } from './answer-key.ts'
import { calculated } from './calculation.ts'
import { cleanText, lengthOf } from './clean.ts'
import { pattern, patternProblem, reviewPattern, withoutGroups } from './pattern.ts'
import { defineType, Label, greaterThan, questionSchema, type Reading } from './type.ts'

/** The most that is accepted when the question does not say another thing. */
export const longestText = 10_000

const schema = questionSchema('text', {
  ...calculated,
  /** Several lines. To change it does not affect what is already answered. */
  multiline: Type.Optional(Type.Boolean()),
  minLength: Type.Optional(Type.Integer({ minimum: 1, maximum: longestText })),
  maxLength: Type.Optional(Type.Integer({ minimum: 1, maximum: longestText })),
  pattern,
  ...keyed({
    /** Each way in which it can be written. Without this, somebody reads the answer; if it is blank, they are still to be written. */
    right: Type.Optional(Type.Array(Label)),
    /** It is enough that one of them is in what is written. */
    inside: Type.Optional(Type.Boolean()),
    ...guide,
  }),
})
type Text = Static<typeof schema>

export const text = defineType({
  schema,
  review: (question) => [
    ...greaterThan(question, 'minLength', 'maxLength'),
    ...reviewPattern(question.pattern),
  ],
  read,
  lines: (answer) => [answer],
  written: (answer) => answer,
  scoring: {
    right: ({ answerKey: { right = [] } = {} }) => right.map(cleanText).filter(Boolean),
    isAnyRight: true,
    isByHand: ({ multiline = false, answerKey }) => multiline || !answerKey?.right,
    isPossible(question) {
      const { right = [], inside = false } = question.answerKey ?? {}
      const ways = right.map(cleanText).filter(Boolean)
      return ways.length === 0 || inside || ways.some((way) => 'answer' in read(way, question)!)
    },
    gist: withoutDetails,
    share(answer, { answerKey: { right = [], inside } = {} }) {
      const said = withoutDetails(answer)
      const ways = right.map(withoutDetails).filter(Boolean)
      return Number(ways.some((way) => (inside ? hasWords(said, way) : said === way)))
    },
  },
})

function read(
  value: unknown,
  { multiline, minLength = 1, maxLength = longestText, pattern: asked }: Text,
): Reading<string> | undefined {
  if (typeof value !== 'string') return { problem: { code: 'wrong-kind' } }
  const written = multiline ? cleanText(value) : inOneLine(cleanText(value))
  if (written === '') return undefined
  const answer = asked?.rule === 'digits' ? withoutGroups(written) : written
  const code = patternProblem(answer, asked)
  if (code) return { problem: { code } }
  if (lengthOf(answer) < minLength) return { problem: { code: 'too-short', limit: minLength } }
  if (lengthOf(answer) > maxLength) return { problem: { code: 'too-long', limit: maxLength } }
  return { answer }
}

/** Without an expression for the spaces around each end of line: with many of them, it would take longer than anybody can wait. */
const inOneLine = (value: string): string =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' ')

/** What does not matter to say the same: capital letters, accents, spaces, and the signs around it. */
function withoutDetails(value: string): string {
  const letters = cleanText(value)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[‘’´`]/g, "'")
    .replace(/[‐-―−]/g, '-')
    // An «ñ» or a «ç» are other letters, and not one with an accent.
    .normalize('NFD')
    .replace(/[\u0300-\u0302\u0308]/g, '')
    .normalize('NFC')
  return withoutEnds(letters) || letters
}

/** One by one, for the same reason as in `inOneLine`. */
function withoutEnds(value: string): string {
  let from = 0
  let to = value.length
  while (from < to && /[\s"'«»“”¿¡(]/.test(value[from]!)) from++
  while (to > from && /[\s"'«»“”.,;:!?…)]/.test(value[to - 1]!)) to--
  return value.slice(from, to)
}

/** As whole words: «sal» is not in «salir». */
function hasWords(said: string, words: string): boolean {
  for (let at = said.indexOf(words); at >= 0; at = said.indexOf(words, at + 1))
    if (!isInWord(said[at - 1]) && !isInWord(said[at + words.length])) return true
  return false
}
const isInWord = (sign = ' ') => /[\p{L}\p{N}]/u.test(sign)
