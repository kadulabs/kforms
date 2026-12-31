import { formatYesNo } from '../format.ts'
import { jumps } from './branches.ts'
import { defineType, questionSchema } from './type.ts'

/** If it is required, a no is also an answer. */
export const yesNo = defineType({
  schema: questionSchema('yes-no', jumps),
  read: (value) =>
    typeof value === 'boolean' ? { answer: value } : { problem: { code: 'wrong-kind' } as const },
  lines: (answer, _question, language) => [formatYesNo(answer, language)],
  outcomes: {
    all: () => [true, false].map((answer) => ({ id: idOf(answer), label: formatYesNo(answer) })),
    of: (answer) => [idOf(answer)],
  },
})

const idOf = (answer: boolean) => (answer ? 'yes' : 'no')
