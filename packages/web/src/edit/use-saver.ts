import type { Draft } from '@kaduforms/api'
import { useEffect, useEffectEvent, useState } from 'react'
import { useBlocker } from 'react-router'
import { saveDraft, tryToGetDraft } from '../api.ts'
import { usePerson } from '../manage/layout.tsx'
import { messages } from '../messages.ts'
import { type Arrival, createSaver, type Saver, type SaveStatus, type Undecided } from './saver.ts'
import { keepUnsaved, readUnsaved, type UnsavedPlace } from './unsaved.ts'

/** What saves a form, from when its editor is opened. It begins with what could not be sent the last time. */
export function useSaver(slug: string, draft: Draft) {
  const { email } = usePerson()
  /** The browser did not let us keep it: to close the window would lose it. */
  const [isLost, setIsLost] = useState(false)
  const [saver] = useState(() => {
    const place: UnsavedPlace = { formId: draft.id, email }
    return createSaver(
      { ...draft, address: slug, unsaved: readUnsaved(place) },
      {
        save: saveDraft,
        readLast: tryToGetDraft,
        keep: (unsaved) => setIsLost(!keepUnsaved(place, unsaved)),
      },
    )
  })
  return { saver, isLost }
}

/** Save the form as it changes, and do not let anybody leave with something that is not anywhere. */
export function useSaving(
  { saver, isLost }: ReturnType<typeof useSaver>,
  form: Saver['first']['form'],
  onArrival: (arrival: Arrival) => void,
) {
  const [status, setStatus] = useState<SaveStatus>({ kind: 'saved' })
  const [undecided, setUndecided] = useState<Undecided[]>(saver.first.undecided)
  const arrive = useEffectEvent(onArrival)
  useEffect(
    () =>
      saver.listen({
        onStatus: setStatus,
        onUndecided: setUndecided,
        onArrival: (arrival) => arrive(arrival),
      }),
    [saver],
  )
  useEffect(() => saver.change(form), [saver, form])

  const { kind } = status
  const isSaved = kind === 'saved'
  /** It goes on another day, in this browser. */
  const isKept = kind === 'offline' || kind === 'signed-out'
  useEffect(() => {
    if (isSaved) return
    const warn = (event: BeforeUnloadEvent) => {
      if (!isKept || isLost) event.preventDefault()
    }
    // To go to another tab, or to put the computer to sleep, may be the last thing that is known.
    const hide = () => void (document.hidden && saver.flush())
    addEventListener('beforeunload', warn)
    document.addEventListener('visibilitychange', hide)
    return () => {
      removeEventListener('beforeunload', warn)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [saver, isSaved, isKept, isLost])

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !isSaved && kind !== 'not-allowed' && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    void saver.flush().then((isDone) => {
      const { leave, leaveOffline } = messages.edit
      if (isDone || confirm(isKept && !isLost ? leaveOffline : leave)) blocker.proceed()
      else blocker.reset()
    })
  }, [saver, blocker, isKept, isLost])
  return { status, undecided }
}
