import type { ManagedForm } from '@kforms/api'

type Chosen = Pick<ManagedForm, 'told' | 'isPractice' | 'timeLimit'>

/** What does not let a questionnaire be to practise, if something does not. */
export const whyNoPractice = ({ told, timeLimit }: Omit<Chosen, 'isPractice'>) =>
  told !== 'everything' ? 'notAll' : timeLimit ? 'notInTime' : undefined

/** Whether who answers it can check each answer before sending them. What was chosen is kept, also when it cannot be. */
export const isToPractise = (form: Chosen): boolean => form.isPractice && !whyNoPractice(form)
