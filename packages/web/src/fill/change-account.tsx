import { useState } from 'react'
import { signOut } from '../api.ts'

interface Props {
  className: string
  /** Where to come back with another account. */
  address: string
  children: string
}

/** To answer with another account: it signs out, also of the identity service. */
export function ChangeAccount({ className, address, children }: Props) {
  const [isLeaving, setIsLeaving] = useState(false)
  const leave = async () => {
    setIsLeaving(true)
    location.assign(await signOut(address).catch(() => address))
  }
  return (
    <button
      type="button"
      className={className}
      aria-disabled={isLeaving || undefined}
      onClick={() => void leave()}
    >
      {children}
    </button>
  )
}
