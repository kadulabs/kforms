import { type Form, questionsOf } from './form.ts'
import { type Question } from './questions/index.ts'
import { rightRange } from './questions/number.ts'
import { correctorOf, gistOf, pointsOf, scoredIn, withQuestions } from './quiz.ts'
import { inOrder } from './write-form.ts'

// Who writes a questionnaire can say, when it has already been answered, that something else is right. What has been answered can
// be corrected again with it, although the question had other options then.

export interface KeyChange {
  before: Question
  after: Question
}

/** The questions with another right answer. Not the ones that a person corrects from now on: nothing would correct them again. */
export const keyChangesOf = (before: Form, after: Form): KeyChange[] =>
  scoredIn(after).flatMap((question) => {
    const was = scoredIn(before).find(({ id }) => id === question.id)
    return was && rekeyed(was, question) ? [{ before: was, after: question }] : []
  })

/**
 * A version as if it had been published with what is right in another one, for those questions. The rest is what who answered saw:
 * the same form, if nothing would be corrected in another way.
 */
export function regraded(form: Form, by: Form, ids: string[]): Form {
  if (!form.quiz) return form
  const right = new Map(questionsOf(by.pages).map((question) => [question.id, question]))
  const changed: string[] = []
  const next = withQuestions(form, (question) => {
    if (!ids.includes(question.id) || !right.has(question.id) || pointsOf(question) === 0) return question
    const other = rekeyed(question, right.get(question.id)!)
    if (other) changed.push(question.id)
    return other ?? question
  })
  return changed.length > 0 ? withSaid(next, by, changed) : form
}

/** A question with what is right in another version of it. Nothing if it is the same, or if it could not be answered then. */
function rekeyed(question: Question, by: Question): Question | undefined {
  if (question.type !== by.type || correctorOf(by) !== 'itself') return undefined
  const next = withKeyOf(question, by)
  return next && correctorOf(next) === 'itself' && ruleOf(next) !== ruleOf(question) ? next : undefined
}

function withKeyOf(question: Question, by: Question): Question | undefined {
  const isThere = (option: string | undefined) =>
    'options' in question && question.options.some(({ id }) => id === option)
  if (
    (question.type === 'choice' && by.type === 'choice') ||
    (question.type === 'choices' && by.type === 'choices')
  )
    return { ...question, answerKey: { ...by.answerKey, right: (by.answerKey?.right ?? []).filter(isThere) } }
  if (question.type === 'matrix' && by.type === 'matrix') {
    const [was = {}, is = {}] = [question.answerKey?.right, by.answerKey?.right]
    const right = question.rows.flatMap(({ id }) => {
      const option = [is[id], was[id]].find(isThere)
      return option ? [[id, option] as const] : []
    })
    return { ...question, answerKey: { ...by.answerKey, right: Object.fromEntries(right) } }
  }
  if (question.type === 'ranking' && by.type === 'ranking') {
    // With other things to put in order, their places say nothing.
    if (by.options.length !== question.options.length || !by.options.every(({ id }) => isThere(id)))
      return undefined
    const options = by.options.map(({ id }) => question.options.find((option) => option.id === id)!)
    return { ...question, options, answerKey: { ...by.answerKey } }
  }
  return 'answerKey' in by ? ({ ...question, answerKey: by.answerKey } as Question) : undefined
}

/** What decides how many points an answer has, always written in the same way. What is said of it is not here. */
function ruleOf(question: Question): string {
  const key = 'answerKey' in question ? question.answerKey : undefined
  const { whole = false, inside = false } = (key ?? {}) as { whole?: boolean; inside?: boolean }
  return JSON.stringify(inOrder({ right: rightIn(question), whole, inside }))
}

function rightIn(question: Question): unknown {
  switch (question.type) {
    case 'text':
      return [...new Set(question.answerKey?.right?.map((way) => gistOf(question, way)))].toSorted()
    case 'number':
      return rightRange(question)
    // The right order is the one in which they are written.
    case 'ranking':
      return question.options.map(({ id }) => id)
    case 'choice':
    case 'choices':
      return question.options
        .map(({ id }) => id)
        .filter((id) => question.answerKey?.right?.includes(id))
        .toSorted()
    case 'yes-no':
    case 'matrix':
    case 'date':
      return question.answerKey?.right
    default:
      return undefined
  }
}

/** What is said of what is right goes with it, also in the other languages. */
function withSaid(form: Form, by: Form, ids: string[]): Form {
  if (!form.translations) return form
  const isSaid = (key: string) => ids.some((id) => key.startsWith(`${id}.answerKey.`))
  return {
    ...form,
    translations: Object.fromEntries(
      Object.entries(form.translations).map(([language, { texts, ...rest }]) => [
        language,
        {
          ...rest,
          texts: Object.fromEntries([
            ...Object.entries(texts).filter(([key]) => !isSaid(key)),
            ...Object.entries(by.translations?.[language]?.texts ?? {}).filter(([key]) => isSaid(key)),
          ]),
        },
      ]),
    ),
  }
}
