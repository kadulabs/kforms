import type { Scale } from '@kforms/core'
import { messages } from '../messages.ts'

const text = messages.fill

/** What the ends of a scale mean, in words. Nothing if it is not said. */
export function endsText({ first, last, lowLabel, highLabel }: Scale): string | undefined {
  if (lowLabel && highLabel) return text.ends([first, lowLabel], [last, highLabel])
  if (lowLabel) return text.end(first, lowLabel)
  return highLabel ? text.end(last, highLabel) : undefined
}
