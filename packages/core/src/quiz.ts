import { type Form, questionsOf } from './form.ts'
import { calculationOf } from './questions/calculation.ts'
import { type Answer, type Question, typeOf } from './questions/index.ts'
import { mixed } from './shuffle.ts'
import { wordsOf } from './words/index.ts'

// A questionnaire is a form with points. What each type of question knows of its right answer is in `scoring`.

/** Whether a question can be worth points. Nobody can be right or wrong in what is calculated. */
export const canScore = (question: Question): boolean =>
  Boolean(typeOf(question).scoring) && !calculationOf(question)
/** Without what a computer adds: ten times 0.1 is 1. */
export const rounded = (points: number) => Number(points.toFixed(2))
/** What it is worth. Zero is not to count for the score. */
export const pointsOf = (question: Question): number =>
  (canScore(question) && 'points' in question && rounded(question.points ?? 0)) || 0
/** Whether a person can give them to an answer that is worth `most`. */
export const canBeGiven = (points: number, most: number): boolean =>
  points >= 0 && points <= most && points === rounded(points)
/** The ones that count for the score, in order. */
export const scoredIn = ({ quiz, pages }: Form): Question[] =>
  quiz ? questionsOf(pages).filter((question) => pointsOf(question) > 0) : []
/** The most that somebody can have. */
export const totalOf = (questions: Question[]): number =>
  rounded(questions.reduce((total, question) => total + pointsOf(question), 0))

/** Who says whether an answer is right. With `missing` also a person, but maybe nobody has thought of it. */
export type Corrector = 'itself' | 'person' | 'missing'
export function correctorOf(question: Question): Corrector {
  const { scoring } = typeOf(question)
  if (!scoring || scoring.isByHand?.(question)) return 'person'
  return scoring.right(question).length > 0 ? 'itself' : 'missing'
}

/** The same for the answers that say the same thing, although they are not written in the same way. */
export const gistOf = (question: Question, answer: Answer): string =>
  typeOf(question).scoring?.gist?.(answer) ?? JSON.stringify(answer)

/** Whether somebody can give the answer that is right, with the limits of the question. */
export const canBeRight = (question: Question): boolean =>
  typeOf(question).scoring?.isPossible?.(question) ?? true

/** The right answer as a person reads it. Nothing if it is not known. */
export function rightText(question: Question, language?: string): string | undefined {
  const { scoring } = typeOf(question)
  const right = scoring?.right(question, language) ?? []
  const { and, or } = wordsOf(language)
  return right.length > 0 ? (scoring?.isAnyRight ? or : and)(right) : undefined
}

/** With nothing of a questionnaire. */
export const withoutQuiz = (form: Form): Form => {
  const { quiz: _quiz, ...rest } = form
  return withQuestions(rest, withoutPoints)
}

/**
 * What who answers can know: how many points each question has, and nothing of its right answer. What is asked to be put in
 * order arrives in another one.
 */
export const withoutKeys = (form: Form): Form =>
  form.quiz ? withQuestions(form, withoutKey) : withoutQuiz(form)

export const withQuestions = (form: Form, change: (question: Question) => Question): Form => ({
  ...form,
  pages: form.pages.map((page) => ({
    ...page,
    blocks: page.blocks.map((block) => ({ ...block, questions: block.questions.map(change) })),
  })),
})

const without = (question: Question, names: string[]) =>
  Object.fromEntries(Object.entries(question).filter(([name]) => !names.includes(name))) as Question
/** A question as if it was not of a questionnaire. */
export const withoutPoints = (question: Question): Question => without(question, ['points', 'answerKey'])
export const withoutKey = (question: Question): Question =>
  without(
    question.type === 'ranking' && pointsOf(question) > 0
      ? { ...question, options: mixed(question.options), shuffleOptions: true }
      : question,
    ['answerKey'],
  )
