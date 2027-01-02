import { Compared } from '@kaduforms/core'
import { Type, type Static } from 'typebox'

const aPart = '[a-z0-9-]{1,64}'
/** As an answer to a question in an address: `faculty.law`. */
export const onlyPattern = `^${aPart}(\\.${aPart})+$`
export const byPattern = `^${aPart}$`

/** What is not of a question, but of all that has arrived. */
export const aboutAll = ['arrivals', 'states', 'time', 'scores', 'hits'] as const
export type About = (typeof aboutAll)[number]

export const mostInLayout = { parts: 10, charts: 20, title: 120 } as const

const chart = {
  question: Type.Optional(
    Type.String({ pattern: byPattern, description: 'What people have answered to this question' }),
  ),
  about: Type.Optional(
    Type.Enum([...aboutAll], {
      description:
        'If it is not of a question: when they arrive, in which state they are, how long it takes to resolve them, the scores or who has each question right',
    }),
  ),
  by: Type.Optional(
    Type.String({
      pattern: byPattern,
      description: 'The question whose answers make the groups, if what each one says is compared',
    }),
  ),
}
export const SummaryChart = Type.Object(chart)
export type SummaryChart = Static<typeof SummaryChart>

const layoutOf = <Chart extends typeof SummaryChart>(Chart: Chart) =>
  Type.Object({
    parts: Type.Array(
      Type.Object({
        title: Type.String({ maxLength: mostInLayout.title }),
        charts: Type.Array(Chart, { maxItems: mostInLayout.charts }),
      }),
      { maxItems: mostInLayout.parts },
    ),
  })

/** The charts that somebody has chosen for the summary of a form, in some parts with their title. */
export const SummaryLayout = layoutOf(SummaryChart)
export type SummaryLayout = Static<typeof SummaryLayout>

/** The same, with what each group says in the ones that are compared. */
export const FilledLayout = layoutOf(Type.Object({ ...chart, compared: Type.Optional(Compared) }))
export type FilledLayout = Static<typeof FilledLayout>
