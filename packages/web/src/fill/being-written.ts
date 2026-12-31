import type { Form } from '@kaduforms/core'
import { type RefObject, useEffect, useEffectEvent, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import type { Trial } from './filling.ts'

// The page to try a form goes inside another one. When that one is the editor, it says what is written as it is written:
// it does not have to be kept first, and the page does not begin again.

/** What the page to try it says when it begins to listen. */
const ready = 'kaduforms:ready'
interface Written {
  written: Form
}
const isWritten = (data: unknown): data is Written =>
  typeof data === 'object' && data !== null && 'written' in data

/** In the page to try it: what it has asked for, with what is written now. */
export function useWhatIsWritten(trial: Trial): Trial {
  const [form, setForm] = useState<Form>()
  const navigate = useNavigate()
  const cover = useRef(trial.form.look?.cover)
  const receive = useEffectEvent(({ source, origin, data }: MessageEvent) => {
    if (source !== parent || origin !== location.origin || !isWritten(data)) return
    setForm(data.written)
    const next = data.written.look?.cover
    if (next === cover.current) return
    cover.current = next
    // It is seen in its first page.
    void navigate({ search: '' }, { replace: true })
  })
  useEffect(() => {
    if (parent === window) return
    const listen = (event: MessageEvent) => receive(event)
    addEventListener('message', listen)
    parent.postMessage(ready, location.origin)
    return () => removeEventListener('message', listen)
  }, [])
  if (!form) return trial
  if (!trial.timed) return { ...trial, form }
  const { slug, minutes, available, closesAt, respondent, score } = trial.timed
  const said = {
    ...(closesAt && { closesAt }),
    ...(respondent && { respondent }),
    ...(score && { score }),
  }
  return { ...trial, form, timed: { ...form, slug, minutes, available, ...said } }
}

const tell = (frame: HTMLIFrameElement | null, written: Form) =>
  frame?.contentWindow?.postMessage({ written } satisfies Written, location.origin)

/** In the editor. `frame` has the page to try it inside. */
export function useTellWhatIsWritten(frame: RefObject<HTMLIFrameElement | null>, form: Form): void {
  useEffect(() => tell(frame.current, form), [frame, form])
  const tellNow = useEffectEvent(() => tell(frame.current, form))
  useEffect(() => {
    const listen = ({ source, origin, data }: MessageEvent) => {
      if (source === frame.current?.contentWindow && origin === location.origin && data === ready) tellNow()
    }
    addEventListener('message', listen)
    return () => removeEventListener('message', listen)
  }, [frame])
}
