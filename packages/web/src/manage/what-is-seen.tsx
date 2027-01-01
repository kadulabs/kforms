import { messages } from '../messages.ts'
import { useManagedForm } from './form-layout.tsx'

/** For who only sees some of the submissions, which ones. The others know nothing of it. */
export function WhatIsSeen() {
  const { sees } = useManagedForm()
  return sees && <p className="page__text">{messages.members.parts.youSee(sees)}</p>
}
