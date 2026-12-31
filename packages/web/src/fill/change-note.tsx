import { useNavigate } from 'react-router'
import { useWords } from '../words/reading-in.tsx'
import { Icon } from '../pages/parts.tsx'
import { atTime } from '../when.ts'
import type { Filling } from './filling.ts'

/** What is still kept, while somebody writes something else. */
export function ChangeNote({ number, submittedAt, isNewVersion }: NonNullable<Filling['change']>) {
  const words = useWords()
  const text = words.change
  return (
    <p className="as-who">
      <Icon name="draft" />
      <span>
        {text.start} <strong>{number}</strong>. {text.until(atTime(new Date(submittedAt), words))}
        {isNewVersion && ` ${text.isNewVersion}`}
      </span>
    </p>
  )
}

interface Props {
  number: string
  isUntouched: boolean | undefined
  /** What was written is no longer needed. */
  onLeave: () => void
}

export function LeaveAsItWas({ number, isUntouched, onLeave }: Props) {
  const { change: text } = useWords()
  const navigate = useNavigate()
  const leave = () => {
    if (!isUntouched && !confirm(text.confirmLeave)) return
    onLeave()
    void navigate(`/sent/${number}`)
  }
  return (
    <button type="button" className="link-button erase" onClick={leave}>
      {text.leave}
    </button>
  )
}
