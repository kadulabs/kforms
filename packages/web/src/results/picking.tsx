import { outcomesOf, type Question } from '@kaduforms/core'
import { createContext, type ReactNode, use } from 'react'
import { answersIn, toggled, useFilter } from './filter.ts'

interface Picking {
  isPicked: (answers: string[]) => boolean
  /** There is another one that is chosen, and not these. */
  isOut: (answers: string[]) => boolean
  toggle: (answers: string[]) => void
}

/** Nothing where the charts are only to be looked at. */
const Context = createContext<Picking | undefined>(undefined)
export const usePicking = () => use(Context)

/** Whether its answers are a few that can be chosen. Who has to accept something has only one answer. */
export const canBePicked = (question: Question) =>
  question.type !== 'consent' && outcomesOf(question).length > 0

/** In the chart of a question, each answer can be chosen to count only who has given it. */
export function PickIn({ question, children }: { question: Question | undefined; children: ReactNode }) {
  const { filter, look } = useFilter()
  if (!question || !canBePicked(question)) return children
  const { id } = question
  const picked = answersIn(filter, id)
  const isPicked = (answers: string[]) => answers.every((each) => picked.includes(each))
  return (
    <Context
      value={{
        isPicked,
        isOut: (answers) => picked.length > 0 && !isPicked(answers),
        toggle: (answers) => look(toggled(filter, id, answers)),
      }}
    >
      {children}
    </Context>
  )
}

/** The name of an answer, or of several that go together. It takes all the room of its part of the chart. */
export function Pickable({ answers, children }: { answers: string[]; children: ReactNode }) {
  const picking = usePicking()
  if (!picking) return children
  return (
    <button
      type="button"
      className="narrows"
      aria-pressed={picking.isPicked(answers)}
      onClick={() => picking.toggle(answers)}
    >
      {children}
    </button>
  )
}
