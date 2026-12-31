import type { Question } from '@kaduforms/core'

const limits = ['min', 'max', 'minLength', 'maxLength', 'minChoices', 'maxChoices']
/** Then it can have its own message, for when somebody passes it. */
export const hasLimits = (question: Question) => limits.some((name) => Object.hasOwn(question, name))
