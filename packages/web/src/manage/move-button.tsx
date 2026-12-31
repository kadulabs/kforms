import { Link } from 'react-router'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const text = messages.submissions

interface Props {
  /** Nothing, if there is nowhere to go. The button does not disappear, so that the other one stays in its place. */
  to: string | undefined
  direction: 'previous' | 'next'
}

/** To the page, or to the submission, that goes before or after. */
export function MoveButton({ to, direction }: Props) {
  const content =
    direction === 'previous' ? (
      <>
        <Icon name="left" />
        {text.previous}
      </>
    ) : (
      <>
        {text.next}
        <Icon name="right" />
      </>
    )
  return to === undefined ? (
    <button type="button" className="button" disabled>
      {content}
    </button>
  ) : (
    <Link className="button" to={to}>
      {content}
    </Link>
  )
}
