import { type Amount, isUntold, type Untold } from '@kaduforms/core'
import { useReader } from './reader.tsx'

/** Where there is no room for more than a sign. */
export function UntoldSign({ why }: { why: Untold }) {
  const { text } = useReader()
  return (
    <span className="untold">
      <span aria-hidden="true">–</span>
      <span className="visually-hidden">{text.untold[why]}</span>
    </span>
  )
}

/** What the sign means, if there is any. */
export function UntoldNote({ of }: { of: Amount[] }) {
  const { text } = useReader()
  if (!of.some(isUntold)) return null
  return (
    <p className="tally__note">
      <strong>–</strong> {text.untold.sign}
    </p>
  )
}
