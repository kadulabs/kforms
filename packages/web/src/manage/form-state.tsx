import type { ManagedForm } from '@kaduforms/api'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const icons = {
  draft: 'draft',
  scheduled: 'clock',
  open: 'form-open',
  delivered: 'sheet',
  suspended: 'suspended',
  closed: 'form-closed',
} as const

/** Whether a form can be answered. The drawing is different in each one, and not only its colour. */
export const FormState = ({ state }: Pick<ManagedForm, 'state'>) => (
  <span className={`state state--${state}`}>
    <Icon name={icons[state]} />
    {messages.managedForm.states[state]}
  </span>
)
