import {
  type Block,
  type Form,
  newBlock,
  newForm,
  newOption,
  newQuestion,
  newRow,
  type Question,
} from '@kaduforms/core'
import { bare, passport } from './words.ts'

/** What can be chosen for something of the document. A text is short or long, and the last one is not asked. */
export const kinds = [
  'text',
  'long-text',
  'number',
  'date',
  'time',
  'email',
  'phone',
  'web',
  'identity',
  'postcode',
  'iban',
  'choice',
  'choices',
  'yes-no',
  'consent',
  'rating',
  'nps',
  'matrix',
  'ranking',
  'file',
  'note',
] as const
export type Kind = (typeof kinds)[number]

export interface GuessedOption {
  label: string
  /** There is room to say which one. */
  asksWhich?: boolean
}

/** Such as «from 1, not at all, to 5, a lot». */
export interface Scale {
  min: number
  max: number
  low?: string
  high?: string
}

/** Why it is worth looking at it. */
export type Doubt =
  /** It does not say whether several options can be marked. */
  | 'several'
  | 'table'
  /** Several sentences with the same scale, that were not in a table. */
  | 'rows'
  | 'two-questions'
  /** It is not written as a question, but it seems that something has to be written. */
  | 'label'
  /** It is asked as something of yes or no, and there are no answers. */
  | 'no-answers'
  /** Only for who has answered something before. */
  | 'condition'

/** Something of the document, and what it seems. To change its kind does not lose what the other ones need. */
export interface Guess {
  kind: Kind
  label: string
  help?: string
  isRequired?: boolean
  /** The ones of a list, or the columns of a table. */
  options?: GuessedOption[]
  /** The sentences of a table. */
  rows?: string[]
  scale?: Scale
  /** The most that can be marked. */
  most?: number
  doubt?: Doubt
}

export interface Part {
  title: string
  guesses: Guess[]
}

export interface Understood {
  title: string
  /** What goes before the questions. */
  description?: string
  parts: Part[]
}

const longestLabel = 500
const longestText = 10_000

/** What is asked, without what is only read. */
export const questionsIn = (parts: Part[]): Guess[] =>
  parts.flatMap(({ guesses }) => guesses.filter(({ kind }) => kind !== 'note'))

/** Each title begins a block, and also what is only read, if there is something before. */
export function toForm({ title, description, parts }: Understood): Form {
  const blocks = parts.flatMap(({ title: name, guesses }) => {
    const own: Block[] = [blockWith({ title: name })]
    for (const guess of guesses) {
      const last = own.at(-1)!
      if (guess.kind !== 'note') last.questions.push(toQuestion(guess))
      else if (last.questions.length > 0) own.push(blockWith({ description: guess.label }))
      else
        last.description = [last.description, guess.label].filter(Boolean).join('\n\n').slice(0, longestText)
    }
    return own.filter((block) => block.title || block.description || block.questions.length > 0)
  })
  const form = newForm(title.slice(0, longestLabel))
  const [page] = form.pages
  return {
    ...form,
    ...(description && { description: description.slice(0, longestText) }),
    pages: [{ ...page!, blocks: blocks.length > 0 ? blocks : page!.blocks }],
  }
}

const blockWith = ({ title, description }: { title?: string; description?: string }): Block => ({
  ...newBlock(),
  ...(title && { title: title.slice(0, longestLabel) }),
  ...(description && { description: description.slice(0, longestText) }),
})

function toQuestion(guess: Guess): Question {
  const { kind, isRequired } = guess
  const type = kind === 'long-text' ? 'text' : (kind as Exclude<Kind, 'note' | 'long-text'>)
  const { label, help } = cut(guess)
  return {
    ...newQuestion(type),
    label,
    ...(help && { help: help.slice(0, longestText) }),
    ...(isRequired && { required: true }),
    ...ownOf(guess),
  } as Question
}

/** What each kind has besides its text. What the document does not say stays as in any new question. */
function ownOf(guess: Guess): object {
  const { kind, options = [], rows = [], scale, most } = guess
  if (kind === 'long-text') return { multiline: true }
  // A new one is, and here it is what the document says.
  if (kind === 'consent') return { required: guess.isRequired ?? false }
  if (kind === 'identity' && passport.test(bare(guess.label))) return { passport: true }
  if (kind === 'number' && scale) return { min: scale.min, max: scale.max }
  if (kind === 'rating' && scale && scale.min === 1 && scale.max >= 2 && scale.max <= 10)
    return { levels: scale.max, symbol: 'number', ...ends(scale) }
  if (kind === 'nps' && scale) return ends(scale)
  if (options.length === 0) return kind === 'matrix' && rows.length > 0 ? { rows: rows.map(newRow) } : {}
  if (kind === 'choice' || kind === 'choices')
    return {
      options: options.map(({ label, asksWhich }) => ({
        ...newOption(label.slice(0, longestLabel)),
        ...(asksWhich && { asksWhich }),
      })),
      ...(kind === 'choices' && most && most < options.length && { maxChoices: most }),
    }
  if (kind === 'ranking')
    return { options: options.map(({ label }) => newOption(label.slice(0, longestLabel))) }
  if (kind === 'matrix')
    return {
      ...(rows.length > 0 && { rows: rows.map((row) => newRow(row.slice(0, longestLabel))) }),
      options: options.map(({ label }) => newOption(label.slice(0, longestLabel))),
    }
  return {}
}

const ends = ({ low, high }: Scale) => ({ ...(low && { lowLabel: low }), ...(high && { highLabel: high }) })

/** The text of a question has a limit. What does not fit goes under it. */
function cut({ label, help }: Guess): { label: string; help?: string } {
  if (label.length <= longestLabel) return { label, ...(help && { help }) }
  const question = /[^.!?\n]*\?\s*$/.exec(label)?.[0].trim()
  const isEnough = !!question && question.length <= longestLabel
  const short = isEnough ? question : `${label.slice(0, longestLabel - 1).replace(/\s+\S*$/, '')}…`
  return {
    label: short,
    help: [isEnough ? label.slice(0, -question.length).trim() : label, help].filter(Boolean).join('\n\n'),
  }
}
