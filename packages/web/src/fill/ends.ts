import type { Scale } from '@kaduforms/core'
import { es } from '../words/es.ts'
import type { Words } from '../words/words.ts'

/** What the ends of a scale mean, in words. Nothing if it is not said. */
export function endsText(
  { first, last, lowLabel, highLabel }: Scale,
  { fill: text }: Pick<Words, 'fill'> = es,
): string | undefined {
  if (lowLabel && highLabel) return text.ends([first, lowLabel], [last, highLabel])
  if (lowLabel) return text.end(first, lowLabel)
  return highLabel ? text.end(last, highLabel) : undefined
}
