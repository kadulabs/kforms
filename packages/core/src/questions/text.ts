import { Type } from 'typebox'
import { guide, keyed } from './answer-key.ts'
import { defineType, Label, greaterThan, questionSchema } from './type.ts'

/** The most that is accepted when the question does not say another thing. */
export const longestText = 10_000

export const text = defineType({
  schema: questionSchema('text', {
    /** Several lines. To change it does not affect what is already answered. */
    multiline: Type.Optional(Type.Boolean()),
    minLength: Type.Optional(Type.Integer({ minimum: 1, maximum: longestText })),
    maxLength: Type.Optional(Type.Integer({ minimum: 1, maximum: longestText })),
    ...keyed({
      /** Each way in which it can be written. Without this, somebody reads the answer; if it is blank, they are still to be written. */
      right: Type.Optional(Type.Array(Label)),
      /** It is enough that one of them is in what is written. */
      inside: Type.Optional(Type.Boolean()),
      ...guide,
    }),
  }),
  review: (question) => greaterThan(question, 'minLength', 'maxLength'),
  read(value, { multiline, minLength = 1, maxLength = longestText }) {
    if (typeof value !== 'string') return { problem: { code: 'wrong-kind' } }
    const answer = multiline ? cleanText(value) : cleanText(value).replace(/\s*\n\s*/g, ' ')
    if (answer === '') return undefined
    if (lengthOf(answer) < minLength) return { problem: { code: 'too-short', limit: minLength } }
    if (lengthOf(answer) > maxLength) return { problem: { code: 'too-long', limit: maxLength } }
    return { answer }
  },
  lines: (answer) => [answer],
  written: (answer) => answer,
  scoring: {
    right: ({ answerKey: { right = [] } = {} }) => right.map(cleanText).filter(Boolean),
    isAnyRight: true,
    isByHand: ({ multiline = false, answerKey }) => multiline || !answerKey?.right,
  },
})

/** As people count: an emoji or an accent is one, and not two. The counter of the browser uses it too. */
export const lengthOf = (value: string) => [...value].length

/** One way to write the same thing, without what PostgreSQL refuses inside a document. */
export function cleanText(value: string): string {
  return (
    value
      .toWellFormed()
      .replace(/\r\n?/g, '\n')
      // oxlint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
      // After the previous one: without what was between them, a letter and its accent are together.
      .normalize('NFC')
      .trim()
  )
}
