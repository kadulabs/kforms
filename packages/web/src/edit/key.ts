import { correctorOf, pointsOf, type Question } from '@kaduforms/core'
import { messages } from '../messages.ts'
import { ids } from './ids.ts'

const text = messages.edit.quiz

/** That nobody has said which one is right, in a question that is worth points. A person will have to correct it. */
export function missingIn(question: Question): string | undefined {
  if (pointsOf(question) === 0 || correctorOf(question) !== 'missing') return undefined
  return isWritten(question) ? text.missing.written : text.missing.marked
}
const isWritten = ({ type }: Question) => type === 'text' || type === 'number' || type === 'date'

/** The field where it is said. */
export function fieldOfKey(question: Question): string {
  if (question.type === 'choice' || question.type === 'choices')
    return question.options[0] ? ids.rightOption(question.options[0].id) : ids.firstProperty
  if (question.type === 'matrix') {
    const { rows, answerKey } = question
    const pending = rows.find(({ id }) => !answerKey?.right?.[id]) ?? rows[0]
    return pending ? ids.rightOption(pending.id) : ids.firstProperty
  }
  return ids.right
}
