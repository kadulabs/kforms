import { useLayoutEffect, useSyncExternalStore } from 'react'

// How somebody wants to read the forms. It is of this browser, and nobody else knows it.

export const sizes = ['normal', 'large', 'larger'] as const
export const grounds = ['light', 'cream', 'dark'] as const

export interface Choice {
  size: (typeof sizes)[number]
  /** With more room between the letters, the words and the lines. */
  isSpaced: boolean
  ground: (typeof grounds)[number]
  /** The lines that are being read are in full sight, and the rest is dimmed. */
  hasLine: boolean
  /** Each block has a button to listen to it. */
  hasVoice: boolean
}

export const asItWas: Choice = {
  size: 'normal',
  isSpaced: false,
  ground: 'light',
  hasLine: false,
  hasVoice: false,
}

const place = 'kaduforms.reading'

/** What there was kept, if it is something that is still offered. */
export function readChoice(kept: string | null): Choice {
  try {
    const { size, isSpaced, ground, hasLine, hasVoice } = JSON.parse(kept ?? '{}') as Record<
      keyof Choice,
      unknown
    >
    return {
      size: sizes.find((each) => each === size) ?? asItWas.size,
      isSpaced: isSpaced === true,
      ground: grounds.find((each) => each === ground) ?? asItWas.ground,
      hasLine: hasLine === true,
      hasVoice: hasVoice === true,
    }
  } catch {
    return asItWas
  }
}

export const isAsItWas = (choice: Choice): boolean =>
  Object.entries(asItWas).every(([name, value]) => choice[name as keyof Choice] === value)

let choice: Choice | undefined
const watchers = new Set<() => void>()

/** The browser may not let us look, as in some private windows. */
function current(): Choice {
  try {
    choice ??= readChoice(localStorage.getItem(place))
  } catch {
    choice = asItWas
  }
  return choice
}

export function choose(changes: Partial<Choice>): void {
  choice = { ...current(), ...changes }
  try {
    if (isAsItWas(choice)) localStorage.removeItem(place)
    else localStorage.setItem(place, JSON.stringify(choice))
  } catch {
    // It is only until the page is closed.
  }
  for (const each of watchers) each()
}

const watch = (watcher: () => void) => {
  watchers.add(watcher)
  return () => void watchers.delete(watcher)
}

export const useChoice = (): Choice => useSyncExternalStore(watch, current)

/** What the styles look at, in `<html>`. Nothing for what is as it was. */
export const classesOf = ({ size, isSpaced, ground }: Choice): string[] => [
  ...(size === 'normal' ? [] : [`text--${size}`]),
  ...(isSpaced ? ['text--spaced'] : []),
  ...(ground === 'light' ? [] : [`ground--${ground}`]),
]

/** While who calls it is in the page, it is seen as it was chosen. */
export function useAppliedChoice(): Choice {
  const chosen = useChoice()
  useLayoutEffect(() => {
    const classes = classesOf(chosen)
    const root = document.documentElement.classList
    root.add(...classes)
    return () => root.remove(...classes)
  }, [chosen])
  return chosen
}
