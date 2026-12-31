import type { Respondent } from '@kforms/api'
import { useState } from 'react'
import { signOut } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const text = messages.fill.asWho

interface Props {
  respondent: Respondent
  /** Where to come back with another account. Nothing if it is only a trial. */
  address?: string | undefined
}

/** What is kept of who answers. It has to be known before beginning. */
export function AsWho({ respondent: { name, isAnonymous, isOnce }, address }: Props) {
  const [isLeaving, setIsLeaving] = useState(false)
  const leave = async (page: string) => {
    setIsLeaving(true)
    location.assign(await signOut(page).catch(() => page))
  }
  return (
    <p className="as-who">
      <Icon name={isAnonymous ? 'anonymous' : 'person'} />
      <span>
        {isAnonymous ? (
          <>
            <strong>{text.anonymous}</strong> {isOnce ? text.anonymousOnce : text.anonymousDetail}
          </>
        ) : (
          <>
            {text.start} <strong>{name}</strong>
            {text.end}{' '}
            {address && (
              <button
                type="button"
                className="link-button"
                aria-disabled={isLeaving || undefined}
                onClick={() => void leave(address)}
              >
                {text.change}
              </button>
            )}
          </>
        )}
      </span>
    </p>
  )
}
