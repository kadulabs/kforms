import { type Answers, answerLines } from './answers.ts'
import { type Sent, teamWith } from './branching.ts'
import { type Block, type Form, type Page, questionsOf } from './form.ts'
import { formatLongDay } from './format.ts'
import { type Datum, type Letter, piecesOf } from './letter.ts'
import { type Line, linesOf, type Paragraph, paragraphsIn, type Run } from './questions/format.ts'
import { type Answer, type Question } from './questions/index.ts'
import { cellText, type Row } from './questions/table.ts'
import { stateName, type NamedState } from './request.ts'
import { everyFilled } from './team.ts'
import { translated } from './translations.ts'
import { wordsOf } from './words/index.ts'
import { emailIn } from './written-email.ts'

/** All that is needed to write a letter of a submission. */
export interface ToWrite {
  /** The one that has the letter, and what the unit fills in. Both forms are already in the language in which it is read. */
  form: Form
  sent: Sent
  filled: Answers
  number: string
  /** The days, such as `2027-03-15`, in the time zone of the university. */
  sentOn: string
  state?: (NamedState & { id: string }) | undefined
  since?: string | undefined
  /** Of who has sent it, if it is known. */
  name?: string | undefined
  /** Without it, what it has written where the form asks for one. */
  email?: string | undefined
  /** Then what is for other states is not read: it can still be decided. */
  isForPerson: boolean
}

/** What has been answered, as it is read. */
export interface AnsweredPart {
  title: string
  answers: { label: string; lines: string[] }[]
}

/** What a letter is made of, one after another. */
export type LetterPart =
  | ({ kind: 'text' | 'dots' | 'numbers' } & Omit<Paragraph, 'kind'>)
  | { kind: 'table'; label: string; columns: { label: string; isNumber: boolean }[]; rows: string[][] }
  | { kind: 'answers'; parts: AnsweredPart[] }

/** Something that takes the place of a datum. What takes more than a line, only if it is alone in its own. */
type Said = { text: string; part?: Exclude<LetterPart, Paragraph> }

/** All that is read of a letter in a language, whatever the one of the forms is. */
export function letterIn(
  letter: Letter,
  language: string,
  { form, sent, ...data }: ToWrite,
): { title: string; formTitle: string; parts: LetterPart[] } {
  const inLanguage = translated(form, language)
  const its = inLanguage.letters?.find(({ id }) => id === letter.id) ?? letter
  const parts = writeLetter(its, {
    ...data,
    form: inLanguage,
    sent: { ...sent, form: translated(sent.form, language) },
  })
  return { title: its.title, formTitle: inLanguage.title, parts }
}

/** The letter with its data. What takes more than a line separates what goes before it from what goes after. */
export function writeLetter(letter: Letter, data: ToWrite): LetterPart[] {
  const parts: LetterPart[] = []
  let lines: Line[] = []
  const close = () => {
    parts.push(...paragraphsIn(lines))
    lines = []
  }
  for (const written of writtenLines(letter, sayingWith(data))) {
    if ('runs' in written) {
      lines.push(written)
      continue
    }
    close()
    parts.push(written)
  }
  close()
  return parts
}

type Written = Line | NonNullable<Said['part']>
/**
 * A line whose data are all blank is not there: «Notes: » would say nothing. In a list, the numbers of the next ones are then one
 * less.
 */
function writtenLines({ text = '', format }: Letter, say: (datum: Datum) => Said): Written[] {
  let [removed, last] = [0, 'text']
  return linesOf(text, format?.text).flatMap(({ kind, number, runs }): Written[] => {
    if (kind !== last) removed = 0
    last = kind
    const said = runs.map((run) => ({
      run,
      pieces: run.math === undefined ? piecesOf(run.text).map((piece) => sayPiece(piece, say)) : [run.text],
    }))
    const all = said.flatMap(({ pieces }) => pieces)
    const data = all.filter((piece) => typeof piece !== 'string')
    if (data.length > 0 && data.every((each) => each.text === '' && !each.part)) {
      removed++
      return []
    }
    const [only] = data
    if (only?.part && all.every((each) => each === only || isBlank(each))) return [only.part]
    return [
      {
        kind,
        number: number - removed,
        runs: said.map(({ run, pieces }): Run => ({
          ...run,
          text: pieces.map((piece) => (typeof piece === 'string' ? piece : piece.text)).join(''),
        })),
      },
    ]
  })
}

const isBlank = (piece: string | Said) => typeof piece === 'string' && piece.trim() === ''
const sayPiece = (piece: string | Datum, say: (datum: Datum) => Said): string | Said =>
  typeof piece === 'string' ? piece : say(piece)

function sayingWith(data: ToWrite): (datum: Datum) => Said {
  const { form, sent, filled, number, sentOn, state, since, name, email, isForPerson } = data
  const { language } = form
  const team = teamWith(form, sent, filled)
  const ofSent = new Map(questionsOf(sent.form.pages).map((question) => [question.id, question]))
  const ofTeam = new Map(team ? questionsOf([team]).map((question) => [question.id, question]) : [])
  // What was filled in when a question was of another type cannot be read with it.
  const answersOfTeam = Object.fromEntries(
    everyFilled([form], filled).map(({ question, answer }) => [question.id, answer]),
  )
  const ofSubmission: Record<string, () => Said> = {
    number: () => ({ text: number }),
    sent: () => ({ text: formatLongDay(sentOn, language) }),
    person: () => ({ text: name ?? '' }),
    email: () => ({ text: email ?? emailIn(sent.form, sent.answers as Answers) ?? '' }),
    state: () => ({ text: state ? stateName(state, language) : '' }),
    since: () => ({ text: since ? formatLongDay(since, language) : '' }),
    answers: () => ({ text: '', part: { kind: 'answers', parts: answeredIn(sent, language) } }),
  }
  return (datum) => {
    if ('submission' in datum) return ofSubmission[datum.submission]?.() ?? { text: '' }
    const question = ofSent.get(datum.question)
    if (question) return sayAnswer(question, valueIn(sent.answers, question), language)
    const own = ofTeam.get(datum.question)
    if (!own || (isForPerson && isStillOpen(own, form, state?.id))) return { text: '' }
    const answer = valueIn(answersOfTeam, own)
    // The unit sees what it still has to fill in, and not a sentence with a hole.
    return answer === undefined && isToResolve(own, form) && !isForPerson
      ? { text: `[${own.label}]` }
      : sayAnswer(own, answer, language)
  }
}

/** It is filled in to put the request in some states. */
const isToResolve = ({ forStates = [] }: Question, { request }: Form) =>
  request === true && forStates.length > 0
/** What the unit decides in some states says nothing until then. */
const isStillOpen = (question: Question, form: Form, state: string | undefined) =>
  isToResolve(question, form) && !(state !== undefined && question.forStates!.includes(state))

const valueIn = (answers: Record<string, unknown>, { id }: Question) =>
  Object.hasOwn(answers, id) ? (answers[id] as Answer | undefined) : undefined

function sayAnswer(question: Question, answer: Answer | undefined, language: string): Said {
  if (answer === undefined) return { text: '' }
  if (question.type === 'date') return { text: formatLongDay(answer as string, language) }
  const lines = answerLines(question, answer, language)
  if (question.type === 'choices') return { text: wordsOf(language).and(lines) }
  const text = lines.join('; ')
  if (question.type !== 'table') return { text }
  const { label, columns } = question
  return {
    text,
    part: {
      kind: 'table',
      label,
      columns: columns.map((column) => ({
        label: column.label,
        isNumber: column.type === 'number',
      })),
      rows: (answer as Row[]).map((row) =>
        columns.map((column) => {
          const cell = row[column.id]
          return cell === undefined ? '' : cellText(cell, column, language)
        }),
      ),
    },
  }
}

/** By its blocks. What was not answered is not there. */
const answeredIn = ({ form, answers }: Sent, language: string): AnsweredPart[] =>
  form.pages.flatMap((page) =>
    page.blocks.flatMap((block) => {
      const found = block.questions.flatMap((question) => {
        const answer = valueIn(answers, question)
        return answer === undefined
          ? []
          : [{ label: question.label, lines: answerLines(question, answer, language) }]
      })
      return found.length > 0 ? [{ title: titleOf(page, block), answers: found }] : []
    }),
  )
const titleOf = (page: Page, block: Block) =>
  block.title?.trim() || (page.blocks.length === 1 ? page.title : '')

/** The ones that there are for a submission. Who has sent it only knows of the ones that it can already read. */
export const lettersFor = (
  { letters = [], request }: Pick<Form, 'letters' | 'request'>,
  state: string | undefined,
): (Letter & { isReady: boolean })[] =>
  letters.map((letter) => ({
    ...letter,
    isReady:
      !request || !letter.forStates?.length || (state !== undefined && letter.forStates.includes(state)),
  }))

/** In which language it is written: the one in which the form was answered, if the letter is in it. */
export const languageOfLetter = (
  { id, onlyTeam }: Letter,
  { language, translations }: Pick<Form, 'language' | 'translations'>,
  chosen: string | null | undefined,
): string => (chosen && !onlyTeam && translations?.[chosen]?.texts[`letters.${id}.text`] ? chosen : language)

/** Who has sent it has something to read, now or later. */
export const hasLettersForPerson = ({ letters = [] }: Pick<Form, 'letters'>): boolean =>
  letters.some(({ onlyTeam }) => !onlyTeam)
