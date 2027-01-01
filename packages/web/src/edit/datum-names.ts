import {
  type Datum,
  type DatumWay,
  dayIn,
  everyPage,
  type Form,
  isSubmissionDatum,
  onlyInRequests,
  piecesOf,
  type Question,
  questionsOf,
  type Said,
  sayAnswer,
  sayDay,
  sayText,
  type SubmissionDatum,
  submissionData,
  waysOfAnswer,
  waysOfSubmission,
  wordsOf,
  writeDatum,
} from '@kaduforms/core'
import { messages } from '../messages.ts'
import type { DataNames } from './datum-node.ts'
import { exampleFor } from './made-up.ts'
import { nameOf, placeName } from './names.ts'

const text = messages.edit.letters.data

export interface DatumChoice {
  datum: Datum
  name: string
  hint?: string
}
export interface DatumGroup {
  title: string
  data: DatumChoice[]
}

/** What can be put in a letter of a form: what there is in each page, what the unit fills in and what is known of the submission. */
export interface FormData extends DataNames {
  groups: DatumGroup[]
  /** In how many ways a datum can be written, and the first one is the one of always. None if it is the only one. */
  waysOf: (written: string) => WayChoice[]
}
export interface WayChoice {
  as?: DatumWay
  title: string
  /** What would come out, with an answer of nobody. */
  sample: string
}

/** The longest name that is written whole. */
const longest = 60
const shorten = (name: string) => (name.length > longest ? `${name.slice(0, longest - 1).trim()}…` : name)

export function dataOf(form: Form, language = form.language): FormData {
  const questions = new Map(questionsOf(everyPage(form)).map((question) => [question.id, question]))
  const waysOf = (written: string): WayChoice[] => {
    const [datum] = piecesOf(written)
    if (typeof datum !== 'object') return []
    const question = 'question' in datum ? questions.get(datum.question) : undefined
    const sample =
      'submission' in datum
        ? sampleOfSubmission(datum.submission, language)
        : question && sampleOf(question, language)
    return sample ? waysWith(sample) : []
  }
  const pages = everyPage(form).map((page) => ({
    title: placeName(form, page),
    data: questionsOf([page]).map((question) => ({
      datum: { question: question.id },
      name: nameOf({ kind: 'question', part: question }),
    })),
  }))
  const ofSubmission = {
    title: text.ofSubmission,
    data: submissionData
      .filter((each) => form.request || !onlyInRequests.includes(each))
      .map((each) => ({ datum: { submission: each }, ...text.names[each] })),
  }
  const names = new Map(
    [...pages, { data: submissionData.map(ofKind) }].flatMap(({ data }) =>
      data.map(({ datum, name }) => [writeDatum(datum), shorten(name)]),
    ),
  )
  return {
    groups: [...pages, ofSubmission].filter(({ data }) => data.length > 0),
    nameOf(written, as) {
      const name = names.get(written)
      const isIn = name !== undefined && as !== undefined && waysOf(written).some((way) => way.as === as)
      return isIn ? ways.inside(name, ways[as].short) : name
    },
    gone: text.gone,
    waysOf,
  }
}

const ways = messages.edit.letters.ways
interface Sample {
  kind: keyof typeof ways.usual
  ways: DatumWay[]
  say: (as?: DatumWay) => string
}
/** One that is read in the same way as another one, as in a language in which it is not known how, is not offered. */
function waysWith({ kind, ways: possible, say }: Sample): WayChoice[] {
  const sample = say()
  const others = possible.map((as) => ({ as, title: ways[as].title, sample: say(as) }))
  const offered = others.filter((each) => each.sample !== sample)
  return offered.length > 0 ? [{ title: ways.usual[kind], sample }, ...offered] : []
}
const today = () => dayIn(Intl.DateTimeFormat().resolvedOptions().timeZone, new Date())

function sampleOf(question: Question, language: string): Sample {
  const answer = exampleFor(question, today())
  return {
    kind:
      question.type === 'date'
        ? 'day'
        : question.type === 'number'
          ? 'number'
          : question.type === 'text'
            ? 'text'
            : 'options',
    ways: waysOfAnswer(question),
    say: (as) => sayAnswer(question, answer, language, as).text,
  }
}

function sampleOfSubmission(name: string, language: string): Sample | undefined {
  if (!isSubmissionDatum(name)) return undefined
  const isDay = name === 'sent' || name === 'since'
  const said = name === 'state' ? wordsOf(language).states.accepted.name : messages.edit.madeUp.person
  return {
    kind: isDay ? 'day' : 'text',
    ways: waysOfSubmission(name),
    say: (as) => (isDay ? sayDay(today(), language, as) : sayText(said, language, as)),
  }
}
const ofKind = (each: SubmissionDatum): DatumChoice => ({ datum: { submission: each }, ...text.names[each] })

/** To read it where it cannot be changed: each datum with its name, between the signs of a quotation. */
export function withNames({ text: written, marks }: Said, { nameOf: find, gone }: DataNames): Said {
  let at = 0
  const pieces = piecesOf(written).map((piece) => {
    const before = typeof piece === 'string' ? piece : writeDatum(piece)
    const as = marks?.find(({ from, to }) => from <= at && at < to)?.as
    at += before.length
    return { before, now: typeof piece === 'string' ? piece : `«${find(before, as) ?? gone}»` }
  })
  /** Where something is now. No mark begins or ends inside a datum. */
  const moved = (place: number) => {
    let [from, to] = [0, 0]
    for (const { before, now } of pieces) {
      if (from + before.length > place) return to + Math.min(place - from, now.length)
      from += before.length
      to += now.length
    }
    return to
  }
  return {
    text: pieces.map(({ now }) => now).join(''),
    ...(marks && { marks: marks.map((mark) => ({ ...mark, from: moved(mark.from), to: moved(mark.to) })) }),
  }
}

/** What is said of a letter, as its key is: also in another language. */
export const isLetterText = (place: string) => /^([^/]+\/)?letters\.[^.]+\.text$/.test(place)
