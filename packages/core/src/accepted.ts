import { type Form, questionsOf } from './form.ts'
import { type Question, typeOf } from './questions/index.ts'
import { cleanText } from './questions/clean.ts'
import { correctorOf, gistOf, withQuestions } from './quiz.ts'

// An answer that nobody thought of when the question was written, and that is also right.

const questionIn = (form: Form, id: string) => questionsOf(form.pages).find((question) => question.id === id)
/** The ways in which what is right can be written, if the question is corrected with them. */
const waysOf = (question: Question | undefined): string[] | undefined =>
  question?.type === 'text' && correctorOf(question) === 'itself' ? question.answerKey?.right : undefined

/** The same form, if the question does not change. */
function changeKey(form: Form, id: string, change: (ways: string[], question: Question) => string[]): Form {
  const question = questionIn(form, id)
  const ways = waysOf(question)
  const right = ways && change(ways, question!)
  if (!right || right.length === ways.length) return form
  return withQuestions(form, (each) =>
    each.type === 'text' && each.id === id ? { ...each, answerKey: { ...each.answerKey, right } } : each,
  )
}

/** With that answer among the right ones of a question. The same form if it was already right, or if it cannot have it. */
export const withAccepted = (form: Form, id: string, answer: string): Form =>
  changeKey(form, id, (ways, question) => {
    const way = cleanText(answer)
    return way === '' || typeOf(question).scoring!.share(way, question) === 1 ? ways : [...ways, way]
  })

/** Without it, in whatever way it is written. If there is no other one, it stays: nobody would know which one is right. */
export const withoutAccepted = (form: Form, id: string, answer: string): Form =>
  changeKey(form, id, (ways, question) => {
    const left = ways.filter((way) => gistOf(question, way) !== gistOf(question, answer))
    return left.length > 0 ? left : ways
  })

/** What was accepted for a question after the form was published as `original`. */
export function acceptedIn(form: Form, id: string, original: Form): string[] {
  const question = questionIn(form, id)
  const gistsOf = (ways: string[] = []) => ways.map((way) => gistOf(question!, way))
  const known = gistsOf(waysOf(questionIn(original, id)))
  return gistsOf(waysOf(question)).filter((gist) => !known.includes(gist))
}
