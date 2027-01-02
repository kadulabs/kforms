import { isIPv6 } from 'node:net'

/**
 * How many times each one can do something in a while. It says how many seconds to wait, or nothing if it can. With 0 times it only
 * says whether there is any left, and nothing is counted.
 */
export type Limit = (who: string, times?: number) => number | undefined

/** It is only in memory: nothing is kept about who did it, and when the time ends all is forgotten. */
export function createLimit(most: number, seconds: number, now: () => number = Date.now): Limit {
  const counts = new Map<string, number>()
  let end = 0
  return (who, times = 1) => {
    if (now() >= end) {
      counts.clear()
      end = now() + seconds * 1000
    }
    const before = counts.get(who) ?? 0
    if (before + Math.max(times, 1) > most) return Math.ceil((end - now()) / 1000)
    if (times > 0) counts.set(who, before + times)
    return undefined
  }
}

/** To pass it, there has to be something left in all of them. */
export const everyLimit =
  (...limits: Limit[]): Limit =>
  (who, times) => {
    for (const limit of limits) {
      const wait = limit(who, times)
      if (wait !== undefined) return wait
    }
    return undefined
  }

/** With IPv6, a single device can change its address as it wants, but not the first half, that is of its network. */
export function networkOf(address: string): string {
  const [, old] = /^::ffff:([\d.]+)$/i.exec(address) ?? []
  if (old || !isIPv6(address)) return old ?? address
  const [start = ''] = address.split('::')
  return [...start.split(':'), '0', '0', '0', '0'].slice(0, 4).join(':')
}
