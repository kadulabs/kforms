import {
  type Datum,
  everyPage,
  type Form,
  onlyInRequests,
  piecesOf,
  questionsOf,
  type Said,
  type SubmissionDatum,
  submissionData,
  writeDatum,
} from '@kaduforms/core'
import { messages } from '../messages.ts'
import type { DataNames } from './datum-node.ts'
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
}

/** The longest name that is written whole. */
const longest = 60
const shorten = (name: string) => (name.length > longest ? `${name.slice(0, longest - 1).trim()}…` : name)

export function dataOf(form: Form): FormData {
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
    nameOf: (written) => names.get(written),
    gone: text.gone,
  }
}
const ofKind = (each: SubmissionDatum): DatumChoice => ({ datum: { submission: each }, ...text.names[each] })

/** To read it where it cannot be changed: each datum with its name, between the signs of a quotation. */
export function withNames({ text: written, marks }: Said, { nameOf: find, gone }: DataNames): Said {
  const pieces = piecesOf(written).map((piece) => {
    const before = typeof piece === 'string' ? piece : writeDatum(piece)
    return { before, now: typeof piece === 'string' ? piece : `«${find(before) ?? gone}»` }
  })
  /** Where something is now. No mark begins or ends inside a datum. */
  const moved = (place: number) => {
    let [at, to] = [0, 0]
    for (const { before, now } of pieces) {
      if (at + before.length > place) return to + Math.min(place - at, now.length)
      at += before.length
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
