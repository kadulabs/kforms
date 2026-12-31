import type { OtherEditor } from '@kaduforms/api'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { leaveEditor, stayInEditor } from '../api.ts'
import type { Saver } from './saver.ts'

/** How long until it is asked again, in milliseconds. Alone, it is only to know whether somebody has come. */
const pauses = { together: 2000, alone: 4000, behind: 20_000 }
/** After this time without a key, nobody is writing any more. */
const stillWriting = 4000
/** What moves in the page when somebody chooses something is not over yet. */
const settling = 250

/** In a narrower one the editor is not seen: nobody is changing anything. */
const wide = '(min-width: 60em)'

/** A field with format does not say `input`: it writes by itself what `beforeinput` says. */
const actions = ['pointerdown', 'keydown', 'beforeinput', 'input', 'wheel'] as const

/**
 * Who else is in the editor. The same question says whether there is something new in the server, whether there is a connection,
 * and whether the form has another address.
 */
export function useCompany(
  { slug, place, isOver }: { slug: string; place: string | undefined; isOver: boolean },
  saver: Saver,
  onMoved: (slug: string) => void,
): OtherEditor[] {
  const [people, setPeople] = useState<OtherEditor[]>([])
  const last = useRef<{ field: string; at: number }>(undefined)
  const hasActed = useRef(true)
  const askSoon = useRef<() => void>(undefined)
  const placeSaid = useRef(place)
  const whereAmI = useEffectEvent(() => {
    const isWriting = last.current && performance.now() - last.current.at < stillWriting
    return {
      ...(place !== undefined && { place }),
      ...(isWriting &&
        document.activeElement?.id === last.current!.field && { writing: last.current!.field }),
    }
  })
  const move = useEffectEvent((next: string) => {
    if (next !== slug) onMoved(next)
  })

  useEffect(() => {
    if (isOver) return
    let hasLeft = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let failures = 0
    let isAsking = false
    let hasToRepeat = false
    const ask = async () => {
      clearTimeout(timer)
      if (isAsking) {
        hasToRepeat = true
        return
      }
      if (!matchMedia(wide).matches) {
        timer = setTimeout(() => void ask(), pauses.behind)
        return
      }
      isAsking = true
      const isActive = hasActed.current
      hasActed.current = false
      const answer = await stayInEditor(slug, {
        ...whereAmI(),
        isActive,
        isInFront: document.hasFocus(),
      }).catch(() => undefined)
      isAsking = false
      if (hasLeft) return
      if (typeof answer === 'object') {
        failures = 0
        setPeople((before) => (isSame(before, answer.people) ? before : answer.people))
        await saver.hear(answer.revision)
        if (hasLeft) return
        move(answer.slug)
      } else {
        // One that is lost says nothing. Two, or what the server says, do.
        failures++
        const isRefused = answer !== undefined && answer < 500
        if (isRefused || failures > 1 || !navigator.onLine) {
          setPeople([])
          saver.lose(answer)
        }
      }
      const others = typeof answer === 'object' ? answer.people.length : 0
      const pause = document.hidden ? pauses.behind : others > 0 ? pauses.together : pauses.alone
      timer = setTimeout(() => void ask(), hasToRepeat ? settling : pause)
      hasToRepeat = false
    }
    askSoon.current = () => {
      clearTimeout(timer)
      timer = setTimeout(() => void ask(), settling)
    }
    void ask()

    const now = () => void (document.hidden || ask())
    const act = ({ type, target }: Event) => {
      hasActed.current = true
      if (type.endsWith('input') && target instanceof HTMLElement)
        last.current = { field: target.id, at: performance.now() }
    }
    const leave = () => leaveEditor(slug)
    for (const name of actions) document.addEventListener(name, act, { passive: true })
    document.addEventListener('visibilitychange', now)
    addEventListener('online', now)
    addEventListener('offline', now)
    addEventListener('pagehide', leave)
    // The browser had it kept, and somebody has come back to it.
    addEventListener('pageshow', now)
    return () => {
      hasLeft = true
      clearTimeout(timer)
      for (const name of actions) document.removeEventListener(name, act)
      document.removeEventListener('visibilitychange', now)
      removeEventListener('online', now)
      removeEventListener('offline', now)
      removeEventListener('pagehide', leave)
      removeEventListener('pageshow', now)
      leave()
    }
  }, [slug, saver, isOver])
  // The others see soon where one goes.
  useEffect(() => {
    if (placeSaid.current !== place) askSoon.current?.()
    placeSaid.current = place
  }, [place])
  return isOver ? [] : people
}

const isSame = (one: OtherEditor[], other: OtherEditor[]) => JSON.stringify(one) === JSON.stringify(other)
