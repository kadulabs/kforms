import type { Draft } from '@kforms/api'
import type { Form } from '@kforms/core'
import { useEffect, useState } from 'react'
import { useBlocker } from 'react-router'
import { getDraftAgain, saveDraft } from '../api.ts'
import { messages } from '../messages.ts'
import { createSaver, type SaveStatus } from './saver.ts'

/** Save the form as it changes, and do not let anybody leave with something that is not saved. */
export function useSaver(slug: string, draft: Draft, form: Form) {
  const [status, setStatus] = useState<SaveStatus>({ kind: 'saved' })
  const [saver] = useState(() =>
    createSaver(
      { ...draft, address: slug },
      { save: saveDraft, readLast: getDraftAgain, onStatus: setStatus },
    ),
  )
  useEffect(() => saver.change(form), [saver, form])

  const isSaved = status.kind === 'saved'
  useEffect(() => {
    if (isSaved) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    // To go to another tab, or to put the computer to sleep, may be the last thing that is known.
    const hide = () => void (document.hidden && saver.flush())
    addEventListener('beforeunload', warn)
    document.addEventListener('visibilitychange', hide)
    return () => {
      removeEventListener('beforeunload', warn)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [saver, isSaved])

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => !isSaved && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    void saver.flush().then((isDone) => {
      if (isDone || confirm(messages.edit.leave)) blocker.proceed()
      else blocker.reset()
    })
  }, [saver, blocker])
  return { saver, status }
}
