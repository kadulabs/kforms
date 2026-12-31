import type { Found, Page } from '@kforms/core'
import { messages } from '../messages.ts'

const text = messages.edit.untitled

/** What something is called, also when it has no text yet. */
export function nameOf({ kind, part }: Pick<Found, 'kind' | 'part'>): string {
  const written = 'label' in part ? part.label : part.title
  return written?.trim() || text[kind]
}
export const nameOfPage = (part: Page) => nameOf({ kind: 'page', part })

/** `untitled` changes how it is seen. */
export const untitled = (written: string | undefined) => (written?.trim() ? '' : 'untitled')
