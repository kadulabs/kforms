import type { QuestionResults, Results } from '@kaduforms/api'
import { type Compared, fewest } from '@kaduforms/core'

const areFew = (people: number) => people > 0 && people < fewest

/** Without the groups of one or two people. */
function ofGroups(compared: Compared | undefined) {
  if (!compared) return {}
  const groups = compared.groups.filter(({ count }) => count >= fewest)
  const few = compared.groups.length - groups.length
  return { compared: { ...compared, groups, ...(few > 0 && { few }) } }
}

function ofQuestion({ written: _written, said: _said, compared, ...question }: QuestionResults) {
  if (!areFew(question.answered)) return { ...question, ...ofGroups(compared) }
  const { summary: _summary, ...rest } = question
  return rest
}

/**
 * What they say together, for who sees none of them: nothing that somebody has written with its own words, nor what only one or two
 * people have answered. To look at some of them, and then at some others, can still say something of a person. What nobody has to
 * find out is for the results that are published.
 */
export function onlyTogether(results: Results): Results {
  const { total, all, form, questions, layout, quiz, progress, ...rest } = results
  const known = { total, ...(all !== undefined && { all }), ...(form && { form }) }
  if (areFew(total)) return { ...known, isTooFew: true, questions: [] }
  const requests = progress?.requests
  return {
    ...known,
    ...rest,
    ...(layout && {
      layout: {
        parts: layout.parts.map(({ title, charts }) => ({
          title,
          charts: charts.map(({ compared, ...chart }) => ({ ...chart, ...ofGroups(compared) })),
        })),
      },
    }),
    ...(quiz && { quiz: ofQuiz(quiz) }),
    ...(progress && {
      progress: {
        ...progress,
        ...(requests && {
          requests: {
            ...requests,
            ...ofGroups(requests.compared),
            ...(requests.resolved && {
              resolved: { ...requests.resolved, ...ofGroups(requests.resolved.compared) },
            }),
          },
        }),
      },
    }),
    questions: questions.map(ofQuestion),
  }
}

function ofQuiz({ scores, compared, ...quiz }: NonNullable<Results['quiz']>) {
  return areFew(quiz.complete) ? quiz : { ...quiz, ...(scores && { scores }), ...ofGroups(compared) }
}
