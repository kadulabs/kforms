import type { Question } from '@kaduforms/core'

const limits = ['min', 'max', 'minLength', 'maxLength', 'pattern', 'minChoices', 'maxChoices']
/** Then it can have its own message, for when somebody passes it. */
export const hasLimits = (question: Question) =>
  // In a schedule, each of its fields says what is wrong in it.
  question.type !== 'schedule' && limits.some((name) => Object.hasOwn(question, name))
