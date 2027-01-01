import { isCalculated, type Question } from '@kaduforms/core'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const text = messages.ofTeam

interface Props {
  question: Question
  /** The names of the ones for which it is. None if it is for all of them, or if its form is not a request. */
  states: string[]
  /** Who has sent it reads its answer. */
  isTold: boolean
  /** How who has sent it is called where this is. */
  who: keyof typeof text.who
}

/** Under a question that the unit fills in: when it is needed, and whether who has sent it reads it. */
export function TeamNotes({ question, states, isTold, who }: Props) {
  const isNeeded = states.length > 0 && !isCalculated(question)
  return (
    <>
      {isNeeded && (
        <p className="only-team">
          <Icon name="request" />
          {text.neededFor(states)}
        </p>
      )}
      {isTold && (
        <p className="only-team">
          <Icon name="show" />
          {text.reads(text.who[who], isNeeded ? undefined : states)}
        </p>
      )}
    </>
  )
}
