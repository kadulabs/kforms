import { type KeyChange, type Question, rightText } from '@kaduforms/core'
import { messages } from '../messages.ts'

const text = messages.edit.quiz

type Rule = { whole?: boolean; inside?: boolean }
const ruleOf = (question: Question): Rule => (('answerKey' in question && question.answerKey) || {}) as Rule

/** What was right and what is right now, with how it is corrected if that is what has changed. */
export function changedKey({ before, after }: KeyChange): { before: string; after: string } {
  const [was, is] = [ruleOf(before), ruleOf(after)]
  const says = (question: Question, { whole, inside }: Rule) =>
    [
      rightText(question) ?? text.changed.byPerson,
      ...(!was.whole !== !is.whole ? [text.changed.whole(whole ?? false)] : []),
      ...(!was.inside !== !is.inside ? [text.changed.inside(inside ?? false)] : []),
    ].join(', ')
  return { before: says(before, was), after: says(after, is) }
}
