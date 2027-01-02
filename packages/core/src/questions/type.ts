import { type Static, type TProperties, type TSchema, Type } from 'typebox'
import { requiredIf, showIf } from './branches.ts'
import { formatOf } from './format.ts'
import { Id } from './id.ts'
import { Documents, type FormDocument, mostDocuments } from './document.ts'
import { Image } from './image.ts'
import type { Summary } from './summary.ts'
import type { CellProblem } from './table.ts'
import { Video, videoSourceOf } from './video.ts'

/** Something that is wrong with an answer. It never has what the person wrote: it can end in a log. */
export interface Problem {
  code: ProblemCode
  /** The limit that was passed: a number, a date or a time. */
  limit?: number | string
  /** What is wrong in each field of a table, or of a schedule. */
  cells?: CellProblem[]
}
export type ProblemCode =
  | 'missing'
  | 'wrong-kind'
  | 'too-short'
  | 'too-long'
  | 'not-digits'
  | 'other-start'
  | 'other-end'
  | 'without-text'
  | 'with-text'
  | 'not-a-number'
  | 'too-many-decimals'
  | 'too-small'
  | 'too-big'
  | 'not-a-date'
  | 'too-early'
  | 'too-late'
  | 'not-a-time'
  | 'before-time'
  | 'after-time'
  | 'not-an-email'
  | 'not-a-phone'
  | 'not-a-web'
  | 'not-an-identity'
  | 'not-a-passport'
  | 'wrong-letter'
  | 'not-a-postcode'
  | 'not-an-iban'
  | 'not-an-option'
  | 'full'
  | 'missing-text'
  | 'too-few'
  | 'too-many'
  | 'not-together'
  | 'missing-rows'
  | 'wrong-rows'
  | 'too-few-rows'
  | 'too-many-rows'
  | 'ends-before'
  | 'overlap'
  | 'longer-than-a-year'
  | 'no-sessions'
  | 'too-many-files'
  | 'program'
  | 'other-kind-of-file'
  | 'empty-file'
  | 'too-heavy'

/** Something that has to be corrected in a form, and where: `path` is like `pages[0].blocks[1].id`. */
export interface Mistake {
  path: string
  code: MistakeCode
  detail?: string
  /** The other place, when the mistake is between two. */
  other?: string
}
export type MistakeCode =
  | 'newer-version'
  | 'missing-property'
  | 'unknown-property'
  | 'wrong-value'
  | 'below-minimum'
  | 'above-maximum'
  | 'longer-than'
  | 'unknown-type'
  | 'unknown-column'
  | 'repeated-id'
  | 'usual-state'
  | 'no-pages'
  | 'no-text'
  | 'no-questions'
  | 'empty-page'
  | 'empty-team'
  | 'empty-letter'
  | 'unknown-datum'
  | 'no-passage'
  | 'other-passages'
  | 'not-for-team'
  | 'no-state'
  | 'no-options'
  | 'repeated-label'
  | 'greater-than'
  | 'more-than-options'
  | 'too-many-options'
  | 'no-day'
  | 'no-columns'
  | 'too-many-columns'
  | 'no-source'
  | 'source-not-before'
  | 'source-moves'
  | 'source-of-other-type'
  | 'no-answers'
  | 'unknown-answer'
  | 'never-true'
  | 'no-target'
  | 'target-not-after'
  | 'two-deciders'
  | 'unreachable'
  | 'stops-everybody'
  | 'never-offered'
  | 'no-formula'
  | 'only-calculated'
  | 'wrong-formula'
  | 'no-image-text'
  | 'no-image-file'
  | 'no-video'
  | 'no-video-title'
  | 'no-document-title'
  | 'too-many-documents'
  | 'no-document-file'
  | 'no-points'
  | 'quiz-and-request'
  | 'right-not-possible'

/** An answer that can be named: the option, a level, yes or no. */
export interface Outcome {
  id: string
  label: string
}

/** When it is only half done, it has both: what is right, and what is missing. */
export type Reading<Answer> = { answer: Answer } | { problem: Problem; answer?: Answer }

/** A type of question. To add one is to write another of these, and to put it in the list of `index.ts`. */
export interface QuestionType<Schema extends TSchema = TSchema, Answer = unknown> {
  /** What can be written in the form. */
  schema: Schema
  /** If the answer itself is a number, a day or a time, to put several in order and for a spreadsheet. If not, or if it is a file, it is its text. */
  kind?: 'number' | 'day' | 'time' | 'file'
  /** Its answer says who somebody is, or how to find them: it is not for a wall, nor for anybody to read. */
  isOfSomebody?: true | ((question: Static<Schema>) => boolean | undefined)
  /** What people say together means nothing to others: it is there to be able to send the form, or it is only of who sends it. */
  isOnlyToSend?: true
  /** What a new question of this type has. Without it, only what all of them have. */
  start?(): Partial<Static<Schema>>
  /** What does not let anybody answer it well. The paths start in the question. */
  review?(question: Static<Schema>): Mistake[]
  /** The answer as it is kept, or what is wrong. Nothing, if it is blank. It can receive anything. */
  read(value: unknown, question: Static<Schema>): Reading<Answer> | undefined
  /** The answer as a person reads it, in its language. Several, if there are several. */
  lines(answer: Answer, question: Static<Schema>, language?: string): string[]
  /** Only for the ones with a few answers, that can decide what is seen later. */
  outcomes?: {
    all(question: Static<Schema>): Outcome[]
    /** The ones that an answer has. */
    of(answer: Answer): string[]
  }
  /** Only for the ones that take several columns of a table. Its identifiers are not the one of any question. */
  columns?(question: Static<Schema>): { id: string; label: string }[]
  /** What goes in each one of its `columns`. Blank, if it has no answer. */
  cells?(answer: Answer, question: Static<Schema>, language?: string): string[]
  /**
   * What several answers say together: at least one. `before` is the same question in the versions that are not the last one.
   * Without it, they are only read one by one.
   */
  summarize?(given: Answer[], question: Static<Schema>, before: Static<Schema>[]): Summary
  /** The answers with different ones cannot be counted together: 4 is not the same out of 5 as out of 10. */
  measure?(question: Static<Schema>): string
  /** What a person has written with its own words. */
  written?(answer: Answer, question: Static<Schema>): string | undefined
  /** Only for the ones that can be worth points in a questionnaire. The others are opinions, or say who somebody is. */
  scoring?: Scoring<Static<Schema>, Answer>
}

/** How it is known whether an answer is right. */
export interface Scoring<Question, Answer = unknown> {
  /** The right answer, as a person reads it. Nothing, if nobody has said which one it is, or only a part of it. */
  right(question: Question, language?: string): string[]
  /** With any of the ones of `right`. If not, they are the parts of only one answer. */
  isAnyRight?: true
  /** Somebody has to read the answer to know it. */
  isByHand?(question: Question): boolean
  /** Whether somebody could give the right answer: the limits of the question can leave it out. */
  isPossible?(question: Question): boolean
  /** How much of an answer is right, from 0 to 1. Only if nobody has to read it, and it is known which one is right. */
  share(answer: Answer, question: Question): number
  /** The same for all the ways to write the same thing. Without it, only the answers that are the same say the same. */
  gist?(answer: Answer): string
  /** Whether each part of an answer is right, by its row or its option. Only for the ones that have parts. */
  parts?(answer: Answer, question: Question): Record<string, boolean>
}

/** Only to have the types of each one. */
export const defineType = <const Schema extends TSchema, Answer>(type: QuestionType<Schema, Answer>) => type

/** A text that people read. A draft can have it blank. */
export const Label = Type.String({ maxLength: 500 })
export const LongText = Type.String({ maxLength: 10_000 })

export const questionSchema = <const Name extends string, Properties extends TProperties>(
  name: Name,
  properties: Properties,
) =>
  Type.Object(
    {
      id: Id,
      type: Type.Literal(name),
      label: Label,
      /** It is seen before answering, and says the limits. */
      help: Type.Optional(LongText),
      /** What only some need to know. It is closed until somebody asks for it. */
      moreHelp: Type.Optional(LongText),
      format: formatOf(['label', 'help', 'moreHelp']),
      image: Type.Optional(Image),
      video: Type.Optional(Video),
      documents: Type.Optional(Documents),
      required: Type.Optional(Type.Boolean()),
      /** If it is not always required, with which answers it is. */
      requiredIf,
      /** What is said when a limit is passed, in place of the usual text. */
      message: Type.Optional(Label),
      showIf,
      /** In a block that is shuffled, it stays in its place. */
      fixed: Type.Optional(Type.Boolean()),
      /** Only of what the unit fills in: who has sent it reads its answer. */
      told: Type.Optional(Type.Boolean()),
      /** The same, in a request: it is needed to put it in one of these, and its answer is not read before. */
      forStates: Type.Optional(Type.Array(Id)),
      ...properties,
    },
    { additionalProperties: false },
  )

/** Who does not see an image has to know what is in it, or that nothing is lost. */
export const needsAlt = ({ alt, decorative }: Pick<Image, 'alt' | 'decorative'>): boolean =>
  !decorative && !alt?.trim()

interface Media {
  id: string
  image?: Image
  video?: Video
  documents?: FormDocument[]
}

/** The image of a question or a block, and its video and its documents, that have to say what they are. */
export const reviewMedia = ({ image, video, documents = [] }: Media): Mistake[] => [
  ...(image && needsAlt(image) ? [{ path: 'image.alt', code: 'no-image-text' } as const] : []),
  ...(video && !videoSourceOf(video.url) ? [{ path: 'video.url', code: 'no-video' } as const] : []),
  ...(video && !video.title.trim() ? [{ path: 'video.title', code: 'no-video-title' } as const] : []),
  ...(documents.length > mostDocuments
    ? [{ path: 'documents', code: 'too-many-documents', detail: `${mostDocuments}` } as const]
    : []),
  ...documents.flatMap(({ title }, index) =>
    title.trim() ? [] : [{ path: `documents[${index}].title`, code: 'no-document-title' } as const],
  ),
]

/** For two limits that go together. */
export const greaterThan = <Name extends string>(
  question: { [name in Name]?: number | string },
  low: Name,
  high: Name,
): Mistake[] => {
  const [from, to] = [question[low], question[high]]
  return from !== undefined && to !== undefined && from > to
    ? [{ path: low, code: 'greater-than', detail: high }]
    : []
}
