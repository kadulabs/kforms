import { type Answers, checkAnswer, type Checked } from './answers.ts'
import { type Sent, teamWith } from './branching.ts'
import { type Form, questionsOf } from './form.ts'
import { newBlock } from './new-parts.ts'
import { isSame } from './nodes.ts'
import { isCalculated } from './questions/calculation.ts'
import { type Answer, type Question, typeOf } from './questions/index.ts'
import type { ProblemCode } from './questions/type.ts'

// What the unit fills in of each submission, when it has already arrived: who sends it does not see its questions, and only reads
// the answers of some of them.

/** There is only one, so that two people who add it at the same time add the same one. */
const teamId = 'team'

export const addTeam = (form: Form): Form =>
  form.team ? form : { ...form, team: { id: teamId, title: '', blocks: [newBlock()] } }

/** The files are of who sends them, and nobody accepts something in the name of the unit. */
export const canBeOfTeam = (type: Question['type']): boolean => type !== 'file' && type !== 'consent'

/** All of them, in the order in which they are seen. */
export const teamQuestionsOf = ({ team }: Pick<Form, 'team'>): Question[] => (team ? questionsOf([team]) : [])

/**
 * What the unit has filled in, as it is kept. It can be half done: that something is missing is not a problem. What is not seen with
 * these answers is left out.
 */
export function checkTeam(form: Form, sent: Sent, values: Record<string, unknown>): Checked {
  const known = new Set(teamQuestionsOf(form).map(({ id }) => id))
  const page = teamWith(form, sent, values)
  const answers: Answers = {}
  const problems: Checked['problems'] = Object.keys(values).every((id) => known.has(id))
    ? []
    : [{ code: 'unknown-question' }]
  for (const question of page ? questionsOf([page]) : []) {
    const { id } = question
    const { answer, problem } = checkAnswer(question, Object.hasOwn(values, id) ? values[id] : undefined)
    if (problem && problem.code !== 'missing') problems.push({ question: id, ...problem })
    if (answer !== undefined) answers[id] = answer
  }
  return { answers, problems }
}

/** What is calculated with what has been sent, again, when that is another thing. What people have written stays. */
export function recalculateTeam(form: Form, sent: Sent, answers: Answers): Answers {
  const page = teamWith(form, sent, answers)
  const next = new Map(Object.entries(answers))
  for (const question of page ? questionsOf([page]) : []) {
    const { id } = question
    if (!isCalculated(question) && question.type !== 'table') continue
    const { answer, problem } = checkAnswer(question, answers[id])
    if (answer !== undefined) next.set(id, answer)
    else if (!problem) next.delete(id)
  }
  return Object.fromEntries(next)
}

/** What has to be filled in to put it in a state. What is calculated depends on the others. */
export const isNeededFor = (question: Question, state: string): boolean =>
  !isCalculated(question) && (question.forStates?.includes(state) ?? false)

/** What is still missing for it, as it has been kept. */
export function missingFor(form: Form, sent: Sent, answers: Answers, state: string): Question[] {
  const page = teamWith(form, sent, answers)
  const needed = (page ? questionsOf([page]) : []).filter((question) => isNeededFor(question, state))
  const filled = new Set(filledIn(needed, answers).map(({ question }) => question))
  return needed.filter((question) => !filled.has(question))
}

/** Something that the unit has filled in, with its question. */
export interface Filled {
  question: Question
  answer: Answer
}

/**
 * What who has sent it reads, in order: only what is for them, and has an answer. In a request, what is for some states is not read
 * in the others: what is proposed is still not decided.
 */
export function toldOf(form: Form, sent: Sent, answers: Answers, state?: string): Filled[] {
  const page = teamWith(form, sent, answers)
  return filledIn(page ? questionsOf([page]) : [], answers).filter(
    ({ question: { told, forStates } }) =>
      told && (!form.request || !forStates?.length || (state !== undefined && forStates.includes(state))),
  )
}

/**
 * All that has been filled in, also of what is no longer in the form: each answer, with the last question that it can be of. The
 * versions go from the last one to the first one.
 */
export function everyFilled(versions: Form[], answers: Answers): Filled[] {
  const found = new Map<string, Filled>()
  for (const form of versions)
    for (const filled of filledIn(teamQuestionsOf(form), answers))
      if (!found.has(filled.question.id)) found.set(filled.question.id, filled)
  return [...found.values()]
}

/** The ones of these questions that have an answer that can still be read. */
export const filledIn = (questions: Question[], answers: Answers): Filled[] =>
  questions.flatMap((question) => {
    const answer = Object.hasOwn(answers, question.id) ? answers[question.id] : undefined
    return answer !== undefined && isAnswerOf(question, answer) ? [{ question, answer }] : []
  })

/** What says that it is not even an answer of its type, and not that it is out of its limits. */
const ofAnotherType = new Set<ProblemCode>([
  'wrong-kind',
  'wrong-rows',
  'not-an-option',
  'not-a-number',
  'not-a-date',
  'not-a-time',
])

/** Whether it is still read with this question: it can have been of another type, or have had other options. */
function isAnswerOf(question: Question, answer: Answer): boolean {
  const reading = typeOf(question).read(answer, question)
  if (!reading) return false
  if (reading.answer !== undefined) return isSame(reading.answer, answer)
  return 'problem' in reading && !ofAnotherType.has(reading.problem.code)
}
