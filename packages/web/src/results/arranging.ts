import { type About, mostInLayout, type SummaryChart, type SummaryLayout } from '@kaduforms/api'
import { type Form, isCompared, makesGroups, questionsOf, scoredIn } from '@kaduforms/core'

// The charts of a summary while somebody puts them in order.

export interface DraftChart extends SummaryChart {
  /** The same chart can be twice, compared in another way. */
  key: string
}
export interface DraftPart {
  key: string
  title: string
  charts: DraftChart[]
}

let last = 0
const newKey = () => {
  last += 1
  return `${last}`
}

export const newPart = (): DraftPart => ({ key: newKey(), title: '', charts: [] })

/** At the beginning there is one part, without anything. */
export const draftOf = (layout: SummaryLayout | undefined): DraftPart[] =>
  layout?.parts.map(({ title, charts }) => ({
    key: newKey(),
    title,
    charts: charts.map(({ question, about, by }) => ({
      key: newKey(),
      ...(question !== undefined && { question }),
      ...(about && { about }),
      ...(by !== undefined && { by }),
    })),
  })) ?? [newPart()]

/** What is kept. A part without anything is not seen. */
export const layoutOf = (parts: DraftPart[]): SummaryLayout => ({
  parts: parts
    .filter(({ charts }) => charts.length > 0)
    .map(({ title, charts }) => ({
      title: title.trim(),
      charts: charts.map(({ key: _key, ...chart }) => chart),
    })),
})

/** A question, or something that is said of all that has arrived. With a dot, it is never the one of a question. */
export const nameIn = ({ question, about }: SummaryChart) => question ?? `.${about}`
export const chartOf = (name: string): SummaryChart =>
  name.startsWith('.') ? { about: name.slice(1) as About } : { question: name }

/** What can be seen of all that has arrived. */
export function aboutIn(form: Form): About[] {
  return [
    'arrivals',
    ...(form.request ? (['states', 'time'] as const) : []),
    ...(scoredIn(form).length > 0 ? (['scores', 'hits'] as const) : []),
  ]
}

/** The questions whose answers make the groups with which a chart can be compared. */
export function groupsFor(form: Form, { question: id, about }: SummaryChart) {
  const questions = questionsOf(form.pages)
  const question = questions.find((each) => each.id === id)
  const canCompare = question ? isCompared(question) : about !== 'arrivals' && about !== 'hits'
  return canCompare ? questions.filter((each) => each.id !== id && makesGroups(each)) : []
}

export const withCharts = (parts: DraftPart[], key: string, added: SummaryChart[]): DraftPart[] =>
  parts.map((part) =>
    part.key === key
      ? { ...part, charts: [...part.charts, ...added.map((chart) => ({ ...chart, key: newKey() }))] }
      : part,
  )

export const withoutChart = (parts: DraftPart[], key: string): DraftPart[] =>
  parts.map((part) => ({ ...part, charts: part.charts.filter((chart) => chart.key !== key) }))

/** One place before or after. From the end of a part it goes to the next one, if there is room in it. */
export function movedChart(parts: DraftPart[], key: string, step: -1 | 1): DraftPart[] {
  const from = parts.findIndex(({ charts }) => charts.some((chart) => chart.key === key))
  const { charts } = parts[from]!
  const index = charts.findIndex((chart) => chart.key === key)
  const next = charts[index + step]
  if (next) {
    const swapped = charts.with(index + step, charts[index]!).with(index, next)
    return parts.with(from, { ...parts[from]!, charts: swapped })
  }
  const to = parts[from + step]
  if (!to || to.charts.length >= mostInLayout.charts) return parts
  const entered = step === 1 ? [charts[index]!, ...to.charts] : [...to.charts, charts[index]!]
  return withoutChart(parts, key).with(from + step, { ...to, charts: entered })
}

export function movedPart(parts: DraftPart[], key: string, step: -1 | 1): DraftPart[] {
  const index = parts.findIndex((part) => part.key === key)
  const next = parts[index + step]
  return next ? parts.with(index + step, parts[index]!).with(index, next) : parts
}
