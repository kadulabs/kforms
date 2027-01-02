import { type Answers, checkAnswer } from './answers.ts'
import { type Form, questionsOf } from './form.ts'
import { calculationOf } from './questions/calculation.ts'
import type { Answer, Question } from './questions/index.ts'
import type { Choice } from './questions/options.ts'

// The link to a form can bring some answers, and who opens it finds them already written. They go as `question=answer`, with
// the identifiers of the form, so that a program can also write one of these links for each person of a list:
//
//   day=saturday&workshops=robots&workshops=stars&total=3&opinions.food=good
//
// Here they are pairs: to write them in an address is for who has one.

export type Given = [name: string, value: string][]

/**
 * Whether it can come in a link. The files, the tables and the schedules cannot, nor what is calculated, and nobody can accept something for
 * another person.
 */
export const canPrefill = (question: Question): boolean =>
  !['file', 'table', 'schedule', 'consent'].includes(question.type) && !calculationOf(question)

/** What goes in the link. */
export const writePrefill = (form: Form, answers: Answers): Given =>
  questionsOf(form.pages)
    .filter((question) => canPrefill(question) && Object.hasOwn(answers, question.id))
    .flatMap((question) => givenBy(question, answers[question.id]!))

/** What a link says, only with what the form accepts: it can be from before something was changed in it. */
export function readPrefill(form: Form, given: Given): Answers {
  const answers = questionsOf(form.pages)
    .filter(canPrefill)
    .map((question) => [question.id, checkAnswer(atEase(question), valueIn(question, given)).answer] as const)
    .filter(([, answer]) => answer !== undefined)
  return Object.fromEntries(answers) as Answers
}

/** Who opens it can add what is missing. */
function atEase(question: Question): Question {
  if (question.type === 'text') {
    const { pattern, ...others } = question
    const isForAll = pattern?.rule === 'digits' || pattern?.rule === 'lacks'
    return { ...others, ...(isForAll && { pattern }), minLength: 0 }
  }
  return question.type === 'choices' ? { ...question, minChoices: 0 } : question
}

const givenByChoice = (id: string, { option, text }: Choice): Given => [
  [id, option],
  ...(text === undefined ? [] : [[`${id}.${option}`, text] satisfies [string, string]]),
]

function givenBy({ id, type }: Question, answer: Answer): Given {
  switch (type) {
    case 'choice':
      return givenByChoice(id, answer as Choice)
    case 'choices':
      return (answer as Choice[]).flatMap((choice) => givenByChoice(id, choice))
    case 'ranking':
      return (answer as string[]).map((option) => [id, option])
    case 'matrix':
      return Object.entries(answer as Record<string, string>).map(([row, option]) => [`${id}.${row}`, option])
    case 'yes-no':
      return [[id, answer ? 'yes' : 'no']]
    default:
      return [[id, `${answer as string | number}`]]
  }
}

function valueIn(question: Question, given: Given): unknown {
  const { id, type } = question
  const all = (name: string) => given.filter(([each]) => each === name).map(([, value]) => value)
  const choose = (option: string) => {
    const [text] = all(`${id}.${option}`)
    return text === undefined ? { option } : { option, text }
  }
  const isOption = (option: string | undefined) =>
    'options' in question && question.options.some((each) => each.id === option)
  const [first] = all(id)
  if (type === 'matrix')
    return Object.fromEntries(
      question.rows
        .map((row) => [row.id, all(`${id}.${row.id}`)[0]] as const)
        .filter(([, option]) => isOption(option)),
    )
  if (first === undefined) return undefined
  switch (type) {
    case 'choice':
      return choose(first)
    case 'choices':
      return all(id).filter(isOption).map(choose)
    case 'ranking':
      return all(id)
    case 'yes-no':
      return first === 'yes' || (first === 'no' ? false : undefined)
    case 'number':
    case 'rating':
    case 'nps':
      return /^-?\d+([.,]\d+)?$/.test(first) ? Number(first.replace(',', '.')) : undefined
    default:
      return first
  }
}
