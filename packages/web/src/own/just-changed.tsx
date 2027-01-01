import type { ChangeReceipt } from '@kaduforms/api'
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { useWords } from '../words/reading-in.tsx'

/** What its person has just done with it, or has tried to. */
export type Just = ChangeReceipt & { withdrawal?: 'done' | 'late' }

/** For who comes from changing it, from correcting it, or from withdrawing it. */
export function JustChanged() {
  const { own: text, sent } = useWords()
  const { state } = useLocation()
  const just = (state as { change?: Just } | null)?.change
  const notice = useRef<HTMLParagraphElement>(null)
  // It can be there already, or appear when it has just been done.
  useEffect(() => {
    if (just) notice.current?.focus({ preventScroll: true })
  }, [just])
  if (!just) return null
  const { withdrawal, isCorrected, copyTo } = just
  const { withdraw, justCorrected } = text.request
  const said =
    withdrawal === 'done'
      ? withdraw.done
      : withdrawal === 'late'
        ? withdraw.isLate
        : isCorrected
          ? justCorrected
          : text.justChanged
  return (
    <p ref={notice} tabIndex={-1} className={withdrawal === 'late' ? 'notice notice--changed' : 'notice'}>
      {said} {copyTo && sent.copy(copyTo)}
    </p>
  )
}
