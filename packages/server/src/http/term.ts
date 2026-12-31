import type { Term } from '@kaduforms/api'

/** The dates of a form, as they are sent. */
export const termOf = ({ opensAt, closesAt }: { opensAt: Date | null; closesAt: Date | null }): Term => ({
  ...(opensAt && { opensAt: opensAt.toISOString() }),
  ...(closesAt && { closesAt: closesAt.toISOString() }),
})
