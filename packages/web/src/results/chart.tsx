import type { Question, SafeSummary } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { OnlyFormulas } from '../pages/answer-parts.tsx'
import { Bars, manyOptions } from './bars.tsx'
import { Days, Levels, Numbers, Recommendation, Times } from './columns.tsx'
import { Places } from './places.tsx'
import { Splits } from './splits.tsx'

export interface ChartProps<Kind extends SafeSummary['kind']> {
  /** If it is for its owner, it says everything. If it is for anybody, there can be things that it does not say. */
  summary: Extract<SafeSummary, { kind: Kind }>
  /** As it is in the form. Nothing if it is no longer there. */
  question: Question | undefined
  /** How many people have answered the question. */
  answered: number
  /** The identifier of its heading. */
  labelledBy: string
  /** Of a questionnaire: which one is right is also said. */
  showsRight?: boolean | undefined
  /** What is said beside some options, by their identifier. */
  notes?: Record<string, string> | undefined
}

export function Chart({ summary, ...own }: ChartProps<SafeSummary['kind']>): ReactNode {
  switch (summary.kind) {
    case 'options':
      return <Bars summary={summary} {...own} />
    case 'levels':
      return <Levels summary={summary} {...own} />
    case 'recommendation':
      return <Recommendation summary={summary} {...own} />
    case 'order':
      return <Places summary={summary} {...own} />
    case 'rows':
      return <Splits summary={summary} {...own} />
    case 'numbers':
      return <Numbers summary={summary} {...own} />
    case 'days':
      return <Days summary={summary} {...own} />
    case 'times':
      return <Times summary={summary} {...own} />
  }
}

interface TallyBoxProps extends Pick<ChartProps<'days'>, 'question' | 'labelledBy'> {
  label: string
  /** The one of its heading. */
  level: 3 | 4
  /** How many have answered it. Nothing if nobody has. */
  count: string | undefined
  /** To know how much room it needs. */
  summary?: { kind: string; options?: unknown[] } | undefined
  /** All the width is for it. */
  isWide?: boolean
  children: ReactNode
}

/** A question, and what has been answered. Not a region: there would be too many, and two questions can have the same text. */
export function TallyBox({
  label,
  question,
  level,
  count,
  summary,
  isWide = summary?.kind === 'rows' || (summary?.options?.length ?? 0) > manyOptions,
  labelledBy,
  children,
}: TallyBoxProps) {
  const Title = level === 3 ? 'h3' : 'h4'
  return (
    <article className={isWide ? 'tally tally--wide' : 'tally'} aria-labelledby={labelledBy}>
      <div className="tally__head">
        <Title className="tally__title" id={labelledBy}>
          <OnlyFormulas text={label} marks={question?.format?.label} />
        </Title>
        {count !== undefined && <p className="tally__count">{count}</p>}
      </div>
      {children}
    </article>
  )
}
