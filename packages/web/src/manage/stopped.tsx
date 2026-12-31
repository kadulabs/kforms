import type { ManagedForm } from '@kaduforms/api'
import type { ReactNode } from 'react'
import { messages } from '../messages.ts'
import { EmptyMessage, useInstallation } from '../pages/parts.tsx'
import { dayAndTime } from '../when.ts'
import { useManagedForm } from './form-layout.tsx'

const text = messages.managedForm.stopped

/** Nothing can be removed from it, and it cannot be given to anybody. */
const isHeld = ({ stopped }: ManagedForm) =>
  stopped !== undefined && (!stopped.isForGood || stopped.hidesSubmissions)

export const useIsHeld = () => isHeld(useManagedForm())

/** Under the bar of the form, in all its pages: what who runs the installation has done with it, and what for. */
export function StoppedStrip() {
  const { stopped, role, submissions } = useManagedForm()
  const { contact } = useInstallation()
  if (!stopped) return null
  const { at, isForGood, hidesSubmissions, message } = stopped
  const when = dayAndTime(new Date(at))
  return (
    <div className="strip strip--form" role="status">
      <p>
        <strong>{isForGood ? text.closed(when) : text.suspended(when)}</strong>{' '}
        {isForGood ? text.forGood : text.meanwhile}
        {!hidesSubmissions && submissions > 0 && ` ${text.kept(submissions, role === 'owner')}`}
        {message && ` ${text.says(message)}`}
      </p>
      {contact && (
        <p className="strip__actions">
          {text.doubts} <WriteTo>{contact}</WriteTo>
        </p>
      )}
    </div>
  )
}

/** In the place of what would show what it has received. */
export function HiddenSubmissions() {
  const { stopped } = useManagedForm()
  return (
    <main className="page page--list">
      <div className="block">
        <EmptyMessage
          icon="suspended"
          title={text.hidden.title}
          detail={stopped?.isForGood ? text.hidden.forGood : text.hidden.meanwhile}
        />
      </div>
    </main>
  )
}

/** Why it cannot be removed, nor what it has received. */
export function NotRemoved(): ReactNode {
  const { stopped } = useManagedForm()
  const { contact } = useInstallation()
  if (!stopped?.isForGood) return text.notRemoved
  if (!contact) return text.notRemovedForGood
  return (
    <>
      {text.toRemove} <WriteTo>{contact}</WriteTo>.
    </>
  )
}

const WriteTo = ({ children: address }: { children: string }) => <a href={`mailto:${address}`}>{address}</a>
