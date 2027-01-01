import { type AnswerProblem, type Answers, type Checked, checkAnswers } from './answers.ts'
import { type Form, questionsOf } from './form.ts'
import { isSame } from './nodes.ts'
import type { Answer, Question } from './questions/index.ts'
import type { RequestState } from './request.ts'
import { canBeOfTeam } from './team.ts'

// Who reviews a request corrects something of what was sent, such as a number with a mistake.

/** What there was and what there is after, by question. Without something before, it was not answered. Without it after, it is blank. */
export type Changed = Record<string, { before?: Answer; after?: Answer }>

export function changedBetween(before: Answers, after: Answers): Changed {
  const questions = new Set([...Object.keys(before), ...Object.keys(after)])
  return Object.fromEntries(
    [...questions].flatMap((question) => {
      const [was, is] = [before[question], after[question]]
      if (isSame(was, is)) return []
      return [
        [question, { ...(was !== undefined && { before: was }), ...(is !== undefined && { after: is }) }],
      ]
    }),
  )
}

/** Not while who has sent it has to correct it, nor if it no longer wants it. */
export const canBeAmended = ({ phase }: Pick<RequestState, 'phase'>): boolean =>
  phase !== 'waiting' && phase !== 'withdrawn'

/** What was attached and what was accepted. Who reviews it cannot do it in the name of who sent it. */
export const isOnlyOfSender = ({ type }: Pick<Question, 'type'>): boolean => !canBeOfTeam(type)

const onlyOfSenderIn = ({ pages }: Form): Set<string> =>
  new Set(
    questionsOf(pages)
      .filter(isOnlyOfSender)
      .map(({ id }) => id),
  )

/** What the unit writes for somebody. What is only of who sends something stays blank, and nothing stops it. */
export function checkWrittenFor(form: Form, values: Record<string, unknown>): Checked {
  const theirs = onlyOfSenderIn(form)
  const given = Object.fromEntries(Object.entries(values).filter(([id]) => !theirs.has(id)))
  const { answers, problems } = checkAnswers(form, given)
  return {
    answers,
    problems: problems.filter(({ code, question = '' }) => code !== 'stopped' && !theirs.has(question)),
  }
}

/**
 * What was sent, with something corrected by who reviews it. What is only of who sent it stays as it was while it is asked. What
 * was already wrong can stay as it is, and nothing stops who reviews it.
 */
export function checkAmended(form: Form, sent: Answers, values: Record<string, unknown>): Checked {
  const theirs = onlyOfSenderIn(form)
  const given = {
    ...Object.fromEntries(Object.entries(values).filter(([id]) => !theirs.has(id))),
    ...Object.fromEntries(Object.entries(sent).filter(([id]) => theirs.has(id))),
  }
  const { answers, problems } = checkAnswers(form, given)
  const before = checkAnswers(form, sent).problems
  const isOld = ({ question, code }: AnswerProblem) =>
    question !== undefined &&
    (theirs.has(question) ||
      (isSame(sent[question], given[question]) &&
        before.some((each) => each.question === question && each.code === code)))
  const kept = problems.filter(isOld).flatMap(({ question = '' }) => {
    const was = sent[question]
    return was === undefined ? [] : [[question, was] as const]
  })
  return {
    answers: { ...answers, ...Object.fromEntries(kept) },
    problems: problems.filter((problem) => problem.code !== 'stopped' && !isOld(problem)),
  }
}
