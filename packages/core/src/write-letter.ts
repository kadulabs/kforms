import { type Answers, answerLines } from './answers.ts'
import { knownWith, type Sent } from './branching.ts'
import { type Block, type Form, type Page, questionsOf } from './form.ts'
import { formatAmount, formatDay, formatLongDay, formatWithWeekday, formatYesNo } from './format.ts'
import { inWords } from './in-words.ts'
import { type Datum, type Letter, piecesOf, waysOfAnswer } from './letter.ts'
import type { Condition } from './questions/branches.ts'
import {
  type DatumWay,
  type Line,
  linesOf,
  type Paragraph,
  paragraphsIn,
  type Run,
} from './questions/format.ts'
import { type Answer, type Question } from './questions/index.ts'
import { type Choice, choiceLine } from './questions/options.ts'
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
type Said = { text: string; part?: LetterPart }
type Say = (datum: Datum, as: DatumWay | undefined) => Said
interface Saying {
  say: Say
  /** Whether what is only for some submissions is for this one. */
  isSo: (condition: Condition) => boolean
}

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
 * A line whose data are all blank is not there: «Notes: » would say nothing. Nor is it if all that it had is for others. In a list,
 * the numbers of the next ones are then one less.
 */
function writtenLines({ text = '', format, passages = [] }: Letter, { say, isSo }: Saying): Written[] {
  const out = new Set(passages.filter(({ showIf }) => !isSo(showIf)).map(({ id }) => id))
  let [removed, last] = [0, 'text']
  return linesOf(text, format?.text).flatMap(({ kind, number, runs: all }): Written[] => {
    if (kind !== last) removed = 0
    last = kind
    const runs = withoutPassages(all, out)
    if (runs.length < all.length && runs.every((run) => run.text.trim() === '')) {
      removed++
      return []
    }
    const said = runs.map(({ as, passage: _passage, ...run }) => ({
      run,
      pieces:
        run.math === undefined
          ? piecesOf(run.text).map((piece) => (typeof piece === 'string' ? piece : say(piece, as)))
          : [run.text],
    }))
    const inLine = said.flatMap(({ pieces }) => pieces)
    const data = inLine.filter((piece) => typeof piece !== 'string')
    if (data.length > 0 && data.every((each) => each.text === '' && !each.part)) {
      removed++
      return []
    }
    const [only] = data
    if (only?.part && inLine.every((each) => each === only || isBlank(each))) return [only.part]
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

/** The space that there was before one is also of it, if there is another one after it, or what closes the sentence. */
function withoutPassages(runs: Run[], out: Set<string>): Run[] {
  const left: Run[] = []
  let isAfterOne = false
  for (const run of runs) {
    if (run.passage !== undefined && out.has(run.passage)) {
      isAfterOne = true
      continue
    }
    const last = left.at(-1)
    if (
      isAfterOne &&
      last &&
      last.math === undefined &&
      last.text.endsWith(' ') &&
      /^[\s.,;:)]/.test(run.text)
    )
      left[left.length - 1] = { ...last, text: last.text.slice(0, -1) }
    isAfterOne = false
    left.push(run)
  }
  return left
}

const isBlank = (piece: string | Said) => typeof piece === 'string' && piece.trim() === ''

function sayingWith(data: ToWrite): Saying {
  const { form, sent, filled, number, sentOn, state, since, name, email, isForPerson } = data
  const { language } = form
  const { team, isSo } = knownWith(form, sent, filled)
  const ofSent = new Map(questionsOf(sent.form.pages).map((question) => [question.id, question]))
  const ofTeam = new Map(team ? questionsOf([team]).map((question) => [question.id, question]) : [])
  // What was filled in when a question was of another type cannot be read with it.
  const answersOfTeam = Object.fromEntries(
    everyFilled([form], filled).map(({ question, answer }) => [question.id, answer]),
  )
  const ofSubmission: Record<string, Say> = {
    number: () => ({ text: number }),
    sent: (_, as) => ({ text: sayDay(sentOn, language, as) }),
    person: (_, as) => ({ text: sayText(name ?? '', language, as) }),
    email: () => ({ text: email ?? emailIn(sent.form, sent.answers as Answers) ?? '' }),
    state: (_, as) => ({ text: sayText(state ? stateName(state, language) : '', language, as) }),
    since: (_, as) => ({ text: since ? sayDay(since, language, as) : '' }),
    answers: () => ({ text: '', part: { kind: 'answers', parts: answeredIn(sent, language) } }),
  }
  const isHidden = (question: Question) =>
    ofTeam.has(question.id) && isForPerson && isStillOpen(question, form, state?.id)
  const say: Say = (datum, as) => {
    if ('submission' in datum) return ofSubmission[datum.submission]?.(datum, as) ?? { text: '' }
    const question = ofSent.get(datum.question)
    if (question) return sayAnswer(question, valueIn(sent.answers, question), language, as)
    const own = ofTeam.get(datum.question)
    if (!own || isHidden(own)) return { text: '' }
    const answer = valueIn(answersOfTeam, own)
    // The unit sees what it still has to fill in, and not a sentence with a hole.
    return answer === undefined && isToResolve(own, form) && !isForPerson
      ? { text: `[${own.label}]` }
      : sayAnswer(own, answer, language, as)
  }
  return { say, isSo: (condition) => isSo(condition, isHidden) }
}

/** It is filled in to put the request in some states. */
const isToResolve = ({ forStates = [] }: Question, { request }: Form) =>
  request === true && forStates.length > 0
/** What the unit decides in some states says nothing until then. */
const isStillOpen = (question: Question, form: Form, state: string | undefined) =>
  isToResolve(question, form) && !(state !== undefined && question.forStates!.includes(state))

const valueIn = (answers: Record<string, unknown>, { id }: Question) =>
  Object.hasOwn(answers, id) ? (answers[id] as Answer | undefined) : undefined

export const sayDay = (day: string, language: string, as?: DatumWay): string =>
  as === 'short'
    ? formatDay(day, language)
    : as === 'weekday'
      ? formatWithWeekday(day, language)
      : formatLongDay(day, language)
export const sayText = (text: string, language: string, as?: DatumWay): string =>
  as === 'capitals' ? text.toLocaleUpperCase(language) : text

/** In one of the ways in which it can be written, or in the one of always. */
export function sayAnswer(
  question: Question,
  answer: Answer | undefined,
  language: string,
  asked?: DatumWay,
): Said {
  if (answer === undefined) return { text: '' }
  // The question can have been of another type when it was chosen.
  const as = asked && waysOfAnswer(question).includes(asked) ? asked : undefined
  if (question.type === 'date') return { text: sayDay(answer as string, language, as) }
  if (as === 'boxes') return sayInBoxes(boxesOf(question, answer, language))
  const lines = answerLines(question, answer, language)
  if (question.type === 'choices') return { text: sayText(wordsOf(language).and(lines), language, as) }
  const text = lines.join('; ')
  if (question.type === 'number') return { text: sayNumber(answer as number, question.unit, language, as) }
  if (question.type !== 'table') return { text: sayText(text, language, as) }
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

function sayNumber(value: number, unit: string | undefined, language: string, as?: DatumWay): string {
  const usual = formatAmount(value, unit, language)
  if (as === 'plain') return usual.slice(0, usual.length - (unit?.length ?? 0)).trim()
  return (as === 'words' ? inWords(value, unit, language) : undefined) ?? usual
}

interface Box {
  label: string
  isChosen: boolean
}
/** As in a form on paper: all that there was to choose, with a cross in what was chosen. */
const sayInBoxes = (boxes: Box[]): Said => {
  const lines = boxes.map(({ label, isChosen }) => `${isChosen ? '☒' : '☐'}\u00A0${label}`)
  return {
    text: lines.join('\u2003'),
    part: { kind: 'text', first: 1, lines: lines.map((text) => [{ text }]) },
  }
}
function boxesOf(question: Question, answer: Answer, language: string): Box[] {
  if (question.type === 'yes-no')
    return [true, false].map((each) => ({ label: formatYesNo(each, language), isChosen: each === answer }))
  if (!('options' in question)) return []
  const chosen = [answer].flat() as Choice[]
  return question.options.map(({ id, label }) => {
    const its = chosen.find(({ option }) => option === id)
    return { label: its ? choiceLine(its, question.options) : label, isChosen: its !== undefined }
  })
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
