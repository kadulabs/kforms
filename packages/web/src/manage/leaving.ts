import { useEffect } from 'react'
import { type Blocker, useBlocker } from 'react-router'

/** Somebody goes to another page with something that is not kept: it has to be asked before. */
export function useLeaving(isDirty: boolean): Blocker {
  useEffect(() => {
    if (!isDirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [isDirty])
  return useBlocker(
    ({ currentLocation, nextLocation }) => isDirty && currentLocation.pathname !== nextLocation.pathname,
  )
}
