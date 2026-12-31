import { formatYesNo } from '../format.ts'
import { defineType, questionSchema } from './type.ts'

/** If it is required, a no is also an answer. */
export const yesNo = defineType({
  schema: questionSchema('yes-no', {}),
  read: (value) =>
    typeof value === 'boolean' ? { answer: value } : { problem: { code: 'wrong-kind' } as const },
  lines: (answer) => [formatYesNo(answer)],
})
