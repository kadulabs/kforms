import { createContext, type ReactNode, use, useLayoutEffect } from 'react'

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
  return <Inside value>{children}</Inside>
}
