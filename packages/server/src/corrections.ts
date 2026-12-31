import type { AnswerToCorrect, Corrections, QuestionToCorrect, SameAnswers } from '@kforms/api'
import {
  type Answer,
  correctorOf,
  type Form,
  gistOf,
  isSame,
  type Question,
  type QuestionScore,
  scoredIn,
  scoreOf,
  type Verdict,
} from '@kforms/core'
import { createHash } from 'node:crypto'
import { readAccepted } from './accepting.ts'
import type { Database } from './database.ts'
import { marksFor } from './marks.ts'
import { type Received, readTable } from './received.ts'

/** What somebody has answered to a question. Without an answer, it was seen and left blank. */
interface Asked {
  from: Received
  question: Question
  /** Its place among the variants. */
  variant: number
  answer: Answer | undefined
  own: QuestionScore
  verdict: Verdict
}

interface Gathered {
  /** As it was asked, from the last version to the first one, and only once if it was the same. */
  variants: Question[]
  asked: Asked[]
}

/** What everybody has answered to each question. Without `question`, the first one with something to correct. */
export async function readCorrections(
  database: Database,
  { formId, personId, question }: { formId: string; personId: string; question?: string | undefined },
): Promise<Corrections | undefined> {
  const { versions, submissions } = await readTable(database, formId)
  const gathered = new Map<string, Gathered>()
  const inVersion = new Map([...versions].map(([version, form]) => [version, gatherIn(gathered, form)]))
  for (const from of submissions) {
    const own = scoreOf(versions.get(from.version)!, from.answers).questions
    const verdicts = new Map(from.score?.questions?.map(({ id, verdict }) => [id, verdict]))
    for (const mark of own)
      gathered.get(mark.id)!.asked.push({
        from,
        ...inVersion.get(from.version)!.get(mark.id)!,
        answer: from.answers[mark.id],
        own: mark,
        verdict: verdicts.get(mark.id)!,
      })
  }
  const questions = [...gathered.values()].map(toQuestion).toSorted(byPersonFirst)
  const chosen = question ?? (questions.find(({ pending }) => pending > 0) ?? questions[0])?.id
  if (chosen === undefined) return { total: submissions.length, questions }
  const current = gathered.get(chosen)
  if (!current) return undefined
  const { isByPerson } = questions.find(({ id }) => id === chosen)!
  return {
    total: submissions.length,
    questions,
    current: {
      id: chosen,
      variants: current.variants,
      ...(isByPerson
        ? { answers: oneByOne(current, personId) }
        : { same: together(current, await readAccepted(database, formId, chosen)) }),
    },
  }
}

/** With the questions of a version. It returns which one of the variants each of them is. */
function gatherIn(
  gathered: Map<string, Gathered>,
  form: Form,
): Map<string, Pick<Asked, 'question' | 'variant'>> {
  return new Map(
    scoredIn(form).map((question) => {
      const { variants } = gathered.get(question.id) ?? { variants: [] as Question[] }
      if (variants.length === 0) gathered.set(question.id, { variants, asked: [] })
      const known = variants.findIndex((each) => isSame(each, question))
      const variant = known === -1 ? variants.push(question) - 1 : known
      return [question.id, { question, variant }]
    }),
  )
}

function toQuestion({ variants, asked }: Gathered): QuestionToCorrect {
  const [{ id, label }] = variants as [Question]
  const countOf = (verdict: Verdict) => asked.filter((each) => each.verdict === verdict).length
  return {
    id,
    label,
    // It can have been of the ones that a person corrects only in a version that somebody answered.
    isByPerson: [variants[0]!, ...asked.map((each) => each.question)].some(
      (each) => correctorOf(each) !== 'itself',
    ),
    pending: countOf('pending'),
    right: countOf('right'),
    partly: countOf('partly'),
    wrong: countOf('wrong'),
    blank: countOf('blank'),
  }
}

const byPersonFirst = (a: QuestionToCorrect, b: QuestionToCorrect) => +b.isByPerson - +a.isByPerson

const placeOf = ({ from, own }: Asked) =>
  createHash('sha256').update(`${own.id} ${from.number}`).digest('hex')

/** In an order that is always the same, and that does not say who has answered, nor when. Another one in each question. */
function oneByOne({ asked }: Gathered, personId: string): AnswerToCorrect[] {
  return asked
    .filter(({ answer }) => answer !== undefined)
    .map((each) => ({ each, place: placeOf(each) }))
    .toSorted((a, b) => (a.place < b.place ? -1 : 1))
    .map(({ each: { from, variant, answer, own } }) => {
      const mark = marksFor(from.marks, personId)[own.id]
      return {
        variant,
        answer,
        own,
        number: from.number,
        ...(mark && { mark }),
        ...(from.person && { person: from.person.name }),
        ...(from.release === 'released' && { isReleased: true }),
      }
    })
}

/** The ones that say the same, only once, as more people write it. */
function together({ asked }: Gathered, accepted: Set<string>): SameAnswers[] {
  const found = new Map<string, SameAnswers & { ways: Map<string, number> }>()
  for (const { from, question, variant, answer, own } of asked) {
    if (answer === undefined) continue
    const points = from.marks[own.id]?.points
    const gist = gistOf(question, answer)
    const key = JSON.stringify([variant, gist, points])
    const same = found.get(key) ?? {
      variant,
      answer,
      own,
      total: 0,
      ways: new Map(),
      ...(points !== undefined && { points }),
      ...(accepted.has(gist) && { isAccepted: true }),
    }
    same.total += 1
    if (typeof answer === 'string') same.ways.set(answer, (same.ways.get(answer) ?? 0) + 1)
    found.set(key, same)
  }
  return [...found.values()]
    .map(({ ways, answer, ...same }) => ({ ...same, answer: commonest(ways) ?? answer }))
    .toSorted((a, b) => b.total - a.total)
}

/** If there are as many of each, the shortest one, that has no signs around it. */
const commonest = (ways: Map<string, number>): string | undefined =>
  [...ways].toSorted(([a, some], [b, others]) => others - some || a.length - b.length)[0]?.[0]
