import { createContext, type ReactNode, use, useEffect, useLayoutEffect } from 'react'
import { createPath, useBlocker } from 'react-router'

const Inside = createContext(false)

/** Whether the page is inside one of another web, that shows it with an `iframe`. */
export const useIsInside = (): boolean => use(Inside)

/**
 * With less around it, and without any way to the other pages of the application: the server does not let them be in a frame,
 * where somebody could be made to press what they do not see.
 */
export function InsideAnotherWeb({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    const { classList } = document.documentElement
    classList.add('inside')
    return () => classList.remove('inside')
  }, [])
  // Should there be one all the same, its page is asked for whole, and then it is the server who says no.
  const away = useBlocker(({ nextLocation }) => !nextLocation.pathname.startsWith('/embed/'))
  useEffect(() => {
    if (away.state === 'blocked') location.assign(createPath(away.location))
  }, [away])
  return <Inside value>{children}</Inside>
}
