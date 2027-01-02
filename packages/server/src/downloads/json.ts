import type { RequestState } from '@kaduforms/core'
import type { Received } from '../received.ts'
import type { Download } from './index.ts'

/** All that is kept, as it is kept, with what is needed to understand it. */
export function writeJson({ slug, table: { versions }, submissions }: Download): string {
  return JSON.stringify(
    {
      slug,
      versions: [...versions].map(([version, form]) => ({ version, form })),
      submissions: submissions.map((submission) => {
        const { number, submittedAt, startedAt, changedAt, isTimeOver, language, version, answers } =
          submission
        const { person, deliveredTo, sender, follows } = submission
        return {
          number,
          submittedAt,
          ...(startedAt && { startedAt }),
          ...(changedAt && { changedAt }),
          ...(isTimeOver && { isTimeOver }),
          ...(follows && { follows }),
          person,
          deliveredTo,
          sender,
          language,
          version,
          answers,
          ...correctionOf(submission),
          ...requestOf(submission),
          ...(submission.team.length > 0 && {
            team: Object.fromEntries(submission.team.map(({ question, answer }) => [question.id, answer])),
          }),
          ...(submission.notes.length > 0 && {
            notes: submission.notes.map(({ at, text }) => ({ at, text })),
          }),
        }
      }),
    },
    undefined,
    2,
  )
}

/** Without what it means: it is in the form. */
const nameOf = ({ id, kind, label }: RequestState) => ({ id, kind, ...(label !== undefined && { label }) })

/** In which state it is, since when it was in each one, and what has been corrected, and not who has done it. */
const requestOf = ({ state, stateChanges, amendments, messages }: Received) =>
  state && {
    state: nameOf(state),
    stateChanges: stateChanges.map(({ by: _by, state: each, ...change }) => ({
      ...change,
      state: nameOf(each),
    })),
    ...(amendments.length > 0 && { amendments: amendments.map(({ by: _by, ...amendment }) => amendment) }),
    ...(messages.length > 0 && {
      messages: messages.map(({ at, isOfUnit, text }) => ({ at, isOfUnit, text })),
    }),
  }

/** Of a questionnaire, what its answers are worth and what has been said of them, and not who has said it. */
function correctionOf({ score, marks, comment, release }: Received) {
  if (!score) return {}
  const comments = Object.entries(marks).flatMap(([question, mark]) =>
    mark.comment ? [[question, mark.comment]] : [],
  )
  return {
    score,
    ...(comments.length > 0 && { comments: Object.fromEntries(comments) }),
    ...(comment && { comment }),
    ...(release && { isReleased: release === 'released' }),
  }
}
