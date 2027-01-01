import { dayIn } from '@kaduforms/core'
import { useSyncExternalStore } from 'react'

const eachMinute = (tell: () => void) => {
  const timer = setInterval(tell, 60_000)
  return () => clearInterval(timer)
}

/** The day that it is at the university. A page can stay open from one day to the next one. */
export const useToday = (timeZone: string): string =>
  useSyncExternalStore(eachMinute, () => dayIn(timeZone, new Date()))
