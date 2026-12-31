import type { Results } from '@kaduforms/api'
import { useEffect, useState } from 'react'
import { getResultsAgain } from '../api.ts'

/** What somebody sends is seen in the wall before they look at it. */
const every = 2500
/** Of a form with thousands of submissions, the server needs a while. It is not asked more than a sixth of the time. */
const rest = 5

/** The results, as they arrive. Without connection, the last ones are still there. */
export function useLive(slug: string, first: Results) {
  const [results, setResults] = useState(first)
  const [isLost, setIsLost] = useState(false)
  useEffect(() => {
    let isOver = false
    let waiting: number | undefined
    const ask = async () => {
      const began = performance.now()
      const now = await getResultsAgain(slug).catch(() => undefined)
      if (isOver) return
      if (now) setResults(now)
      setIsLost(!now)
      waiting = window.setTimeout(() => void ask(), Math.max(every, rest * (performance.now() - began)))
    }
    waiting = window.setTimeout(() => void ask(), every)
    return () => {
      isOver = true
      clearTimeout(waiting)
    }
  }, [slug])
  return { results, isLost }
}
