import type { FormVersion } from './forms.ts'

export type Refused =
  'not_signed_in' | 'not_allowed' | 'not_taken' | 'suspended' | 'closed_by_institution' | 'invalid_request'

/** Why who is answering a form cannot ask anything about it, or say whether its help was enough. Nothing if it can. */
export function notTakenBy({ isStoppedForGood, state, takesDoubts }: FormVersion): Refused | undefined {
  if (isStoppedForGood) return 'closed_by_institution'
  if (state === 'suspended') return 'suspended'
  return takesDoubts ? undefined : 'not_taken'
}
