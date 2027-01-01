import { type Static, Type } from 'typebox'
import { canBeInWords } from './in-words.ts'
import { type DatumWay, formatOf, LetterMark, linesOf, type Mark } from './questions/format.ts'
import type { Condition } from './questions/branches.ts'
import type { Question } from './questions/index.ts'
import { Id } from './questions/id.ts'
import { Label, LongText } from './questions/type.ts'

// What a form writes with the answers of each submission, such as an authorization or a certificate. Inside its text, `{centre}` is
// what has been answered to that question, and `{$number}` something of the submission.

export const mostLetters = 10
export const mostPassages = 200

/** What of the text is only written for some submissions. The marks of the text say where it is, also in each language. */
export const Passage = Type.Object(
  {
    id: Id,
    /** What there is in it is checked apart. */
    showIf: Type.Unsafe<Condition>(Type.Object({})),
  },
  { additionalProperties: false },
)
export type Passage = Static<typeof Passage>

export const Letter = Type.Object(
  {
    id: Id,
    title: Label,
    /** With the data between braces. */
    text: Type.Optional(LongText),
    format: formatOf(['text'], LetterMark),
    passages: Type.Optional(Type.Array(Passage, { maxItems: mostPassages })),
    /** Who has sent it does not read it, nor knows that it is there. */
    onlyTeam: Type.Optional(Type.Boolean()),
    /** In a request, only once it is in one of these states. Without any, always. */
    forStates: Type.Optional(Type.Array(Id)),
  },
  { additionalProperties: false },
)
export type Letter = Static<typeof Letter>

/** What can be said of the submission itself. `answers` is all that has been answered. */
export const submissionData = ['number', 'sent', 'person', 'email', 'state', 'since', 'answers'] as const
export type SubmissionDatum = (typeof submissionData)[number]
/** Without a request there are no states. */
export const onlyInRequests: readonly SubmissionDatum[] = ['state', 'since']

/** Something that is written in the text: a question, by its identifier, or something of the submission. */
export type Datum = { question: string } | { submission: string }

export const writeDatum = (datum: Datum): string =>
  'question' in datum ? `{${datum.question}}` : `{$${datum.submission}}`

const datum = /\{(\$?)([a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?)\}/g

/** A text in pieces, in order: what is written in it, and the data. */
export function piecesOf(text: string): (string | Datum)[] {
  const pieces: (string | Datum)[] = []
  let done = 0
  for (const { 0: whole, 1: sign, 2: name = '', index } of text.matchAll(datum)) {
    if (index > done) pieces.push(text.slice(done, index))
    pieces.push(sign ? { submission: name } : { question: name })
    done = index + whole.length
  }
  if (done < text.length) pieces.push(text.slice(done))
  return pieces
}

/** Each one once. What is between the braces of a formula is not a datum. */
export function dataIn({ text = '', format }: Pick<Letter, 'text' | 'format'>): Datum[] {
  const pieces = linesOf(text, format?.text)
    .flatMap(({ runs }) => runs)
    .flatMap((run) => (run.math === undefined ? piecesOf(run.text) : []))
  const data = pieces.filter((piece) => typeof piece !== 'string')
  return [...new Map(data.map((each) => [writeDatum(each), each])).values()]
}

/** Each one once, by their identifiers. */
export const passagesIn = (marks: readonly Mark[] = []): string[] => [
  ...new Set(marks.flatMap(({ passage }) => (passage === undefined ? [] : [passage]))),
]

/** In how many ways it can be written, besides the one of always. */
export const waysOfSubmission = (name: SubmissionDatum): DatumWay[] =>
  name === 'sent' || name === 'since'
    ? ['short', 'weekday']
    : name === 'person' || name === 'state'
      ? ['capitals']
      : []

/** More boxes than these are not read one by one. */
const mostBoxes = 12

export function waysOfAnswer(question: Question): DatumWay[] {
  switch (question.type) {
    case 'date':
      return ['short', 'weekday']
    case 'number':
      return [
        ...(question.unit ? ['plain' as const] : []),
        ...(canBeInWords(question.unit) ? ['words' as const] : []),
      ]
    case 'yes-no':
      return ['boxes']
    case 'choice':
    case 'choices':
      return [...(question.options.length <= mostBoxes ? ['boxes' as const] : []), 'capitals']
    case 'text':
      return question.multiline ? [] : ['capitals']
    default:
      return []
  }
}

export const isSubmissionDatum = (name: string): name is SubmissionDatum =>
  submissionData.some((each) => each === name)
