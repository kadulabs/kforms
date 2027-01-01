import type { ManagedForm } from '@kaduforms/api'

/** Whether it is known whose each submission is. */
export const knowsWho = ({
  isDelivered,
  needsAccount,
  isAnonymous,
}: Pick<ManagedForm, 'isDelivered' | 'needsAccount' | 'isAnonymous'>) =>
  isDelivered || (needsAccount && !isAnonymous)
