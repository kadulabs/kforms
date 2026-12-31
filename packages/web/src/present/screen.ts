import { useCallback, useEffect, useLayoutEffect, useSyncExternalStore } from 'react'

const watch = (onChange: () => void) => {
  document.addEventListener('fullscreenchange', onChange)
  return () => document.removeEventListener('fullscreenchange', onChange)
}

/** Whether the page takes all the screen, and what changes it. Some browsers do not let it. */
export function useFullScreen() {
  const isFull = useSyncExternalStore(watch, () => document.fullscreenElement !== null)
  const change = useCallback(() => {
    const done = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.()
    void done?.catch(() => undefined)
  }, [])
  return { isFull, change }
}

/** Everything is measured from the size of the screen. */
export function usePresenting(): void {
  useLayoutEffect(() => {
    const { classList } = document.documentElement
    classList.add('presenting')
    return () => classList.remove('presenting')
  }, [])
}

/** The computer does not go to sleep while the room looks at it. */
export function useAwake(): void {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let isOver = false
    const ask = async () => {
      if (document.visibilityState !== 'visible') return
      // The browser can say no, as with little battery.
      lock = await navigator.wakeLock?.request('screen').catch(() => undefined)
      if (isOver) await lock?.release()
    }
    void ask()
    // It is lost each time that the page is no longer seen.
    const again = () => void ask()
    document.addEventListener('visibilitychange', again)
    return () => {
      isOver = true
      document.removeEventListener('visibilitychange', again)
      void lock?.release()
    }
  }, [])
}
