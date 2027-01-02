import { useState } from 'react'
import { leave } from '../sign-out.ts'

interface Props {
  className: string
  /** Where to come back with another account. */
  address: string
  children: string
}

/** To answer with another account: it signs out, also of the identity service. */
export function ChangeAccount({ className, address, children }: Props) {
  const [isLeaving, setIsLeaving] = useState(false)
  return (
    <button
      type="button"
      className={className}
      aria-disabled={isLeaving || undefined}
      onClick={() => {
        setIsLeaving(true)
        void leave(address)
      }}
    >
      {children}
    </button>
  )
}
