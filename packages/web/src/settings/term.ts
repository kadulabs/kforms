import type { ManagedForm } from '@kaduforms/api'
import { messages } from '../messages.ts'
import { atTime, isPast } from '../when.ts'

const { willOpen, willClose } = messages.settings.when

/** What is going to happen by itself, for who manages the form. Nothing if no date is still to come. */
export function termOf({ opensAt, closesAt }: Pick<ManagedForm, 'opensAt' | 'closesAt'>): string | undefined {
  const [opens, closes] = [opensAt, closesAt].map((date) =>
    date && !isPast(date) ? atTime(new Date(date)) : undefined,
  )
  if (opens) return willOpen(opens, closes)
  return closes && willClose(closes)
}
