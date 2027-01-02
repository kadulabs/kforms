import type { FormSettings } from '@kaduforms/api'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useRevalidator } from 'react-router'
import { changeSettings, statusOf } from '../api.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

type Status = 'saving' | 'saved' | 'failed' | 'told-anonymous'

/** Changes that are kept one after another. `keep` says how it went: nothing if what is wrong is said in another place. */
export function useInTurn<Change>(keep: (change: Change) => Promise<Status | undefined>) {
  const [status, setStatus] = useState<Status>()
  const last = useRef<Promise<unknown>>(Promise.resolve())
  const set = (change: Change) => {
    setStatus('saving')
    const changed = last.current.then(async () => {
      const result = await keep(change)
      setStatus(result)
      return result
    })
    last.current = changed
    return changed
  }
  return { status, set }
}

/** The changes of a group of settings, and whether the last one is kept. */
export function useSettings() {
  const { slug } = useManagedForm()
  const { revalidate } = useRevalidator()
  const { status, set } = useInTurn(async (settings: FormSettings) => {
    try {
      await changeSettings(slug, settings)
      await revalidate()
      return 'saved'
    } catch (error) {
      if (statusOf(error) === 422) return undefined
      // It is what was said to who has been invited.
      const wasTold = statusOf(error) === 409 && (settings.isAnonymous ?? settings.needsAccount) === false
      return wasTold ? 'told-anonymous' : 'failed'
    }
  })
  return {
    status,
    /** It returns whether it cannot be as it is asked for: what is wrong is said beside it. */
    set: async (settings: FormSettings): Promise<boolean> => (await set(settings)) === undefined,
  }
}

/** What is written is kept a moment after the last letter, or when its field is left. */
export function useWhenWritten<Value>(onChange: (value: Value) => unknown) {
  const waiting = useRef<{ value: Value; timer: number }>(undefined)
  const keep = () => {
    if (!waiting.current) return
    const { value, timer } = waiting.current
    clearTimeout(timer)
    waiting.current = undefined
    onChange(value)
  }
  const forget = () => {
    clearTimeout(waiting.current?.timer)
    waiting.current = undefined
  }
  const write = (value: Value) => {
    forget()
    waiting.current = { value, timer: window.setTimeout(keep, 1000) }
  }
  const keepLast = useRef(keep)
  useEffect(() => {
    keepLast.current = keep
  })
  // With the page, its fields go without having been left.
  useEffect(() => () => keepLast.current(), [])
  return { write, keep, forget }
}

interface GroupProps {
  id: string
  title: string
  status: Status | undefined
  children: ReactNode
  /** What goes under it, from side to side. */
  after?: ReactNode
}

export function Group({ id, title, status, children, after }: GroupProps) {
  return (
    <section className="block" aria-labelledby={id}>
      <div className="block__bar">
        <h3 className="block__title" id={id}>
          {title}
        </h3>
        <p className={`save-state save-state--${status ?? 'saved'}`} role="status">
          {(status === 'saving' || status === 'saved') && (
            <>
              <Icon name="saved" />
              {messages.edit[status]}
            </>
          )}
        </p>
      </div>
      <div className="props">
        {children}
        <div role="alert">
          {status === 'failed' && <p className="notice notice--problem">{messages.settings.failed}</p>}
          {status === 'told-anonymous' && (
            <p className="notice notice--problem">{messages.settings.toldAnonymous}</p>
          )}
        </div>
      </div>
      {after}
    </section>
  )
}
