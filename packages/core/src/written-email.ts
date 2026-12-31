import type { Answers } from './answers.ts'
import { type Form, questionsOf } from './form.ts'

/** The question where who answers writes its email: the first one that asks for one. Another one can be of another person. */
export const emailQuestionOf = ({ pages }: Pick<Form, 'pages'>) =>
  questionsOf(pages).find(({ type }) => type === 'email')

/** What somebody has written in it. */
export function emailIn(form: Pick<Form, 'pages'>, answers: Answers): string | undefined {
  const question = emailQuestionOf(form)
  return question && (answers[question.id] as string | undefined)
}
