import type { ManagedForm } from '@kaduforms/api'
import { useEffect, useRef, useState } from 'react'

/** To choose several. In another view there is none chosen, but what is looked for does not change it. */
export function usePicking(view: string, forms: ManagedForm[]) {
  const [state, setState] = useState<{ view: string; slugs: string[] }>()
  const starter = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const isPicking = state !== undefined
  const wasPicking = useRef(false)
  // What was pressed is not there any more.
  useEffect(() => {
    if (isPicking) list.current?.querySelector<HTMLElement>('.forms__pick input')?.focus()
    else if (wasPicking.current && document.activeElement === document.body) starter.current?.focus()
    wasPicking.current = isPicking
  }, [isPicking])
  const set = (slugs: string[]) => setState({ view, slugs })
  const picked =
    state &&
    (state.view === view ? forms : []).map(({ slug }) => slug).filter((slug) => state.slugs.includes(slug))
  return {
    starter,
    list,
    picked,
    set,
    start: () => set([]),
    stop: () => setState(undefined),
    toggle: (slug: string) =>
      set(picked!.includes(slug) ? picked!.filter((other) => other !== slug) : [...picked!, slug]),
  }
}
