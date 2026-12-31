import { canScore, correctorOf, type Form, pointsOf, questionsOf } from '@kaduforms/core'
import { fieldOfKey, missingIn } from '../edit/key.ts'
import { ids } from '../edit/ids.ts'
import { nameOf } from '../edit/names.ts'
import { messages } from '../messages.ts'
import { type ToCorrect, whereInPage } from './mistakes.ts'

const text = messages.publish.score

/** What who writes a questionnaire may not have thought about. All of it can be on purpose. */
export function doubtsOfScore(form: Form): ToCorrect[] {
  if (!form.quiz) return []
  const all = form.pages.flatMap((page) =>
    questionsOf([page]).map((question) => ({
      question,
      where: whereInPage(form, page, undefined, question),
    })),
  )
  const scored = all.filter(({ question }) => pointsOf(question) > 0)
  const byHand = scored.filter(({ question }) => correctorOf(question) === 'person')
  return [
    ...scored.flatMap(({ question, where }) => {
      const what = missingIn(question)
      return what
        ? [{ what, where: text.byPerson(where), part: question.id, field: fieldOfKey(question) }]
        : []
    }),
    // What is to be put in order always has a right one.
    ...all
      .filter(({ question }) => canScore(question) && pointsOf(question) === 0 && question.type !== 'ranking')
      .filter(({ question }) => correctorOf(question) === 'itself')
      .map(({ question, where }) => ({
        what: text.withoutPoints,
        where: text.doesNotCount(where),
        part: question.id,
        field: ids.worth,
      })),
    ...(byHand[0]
      ? [
          {
            what: text.corrected(byHand.length),
            where: text.which(byHand.map(({ question }) => nameOf({ kind: 'question', part: question }))),
            part: byHand[0].question.id,
          },
        ]
      : []),
  ]
}
