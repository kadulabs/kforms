import { formatYesNo } from '../format.ts'
import { amongOutcomes, isRight, keyed, rightAmong } from './answer-key.ts'
import { jumps } from './branches.ts'
import { summarizeOptions } from './summary.ts'
import { defineType, questionSchema } from './type.ts'

const idOf = (answer: boolean) => (answer ? 'yes' : 'no')
const all = (language?: string) =>
  [true, false].map((answer) => ({ id: idOf(answer), label: formatYesNo(answer, language) }))

/** If it is required, a no is also an answer. */
export const yesNo = defineType({
  schema: questionSchema('yes-no', { ...jumps, ...keyed(amongOutcomes) }),
  read: (value) =>
    typeof value === 'boolean' ? { answer: value } : { problem: { code: 'wrong-kind' } as const },
  lines: (answer, _question, language) => [formatYesNo(answer, language)],
  outcomes: { all: () => all(), of: (answer) => [idOf(answer)] },
  summarize: (given) =>
    summarizeOptions(
      all(),
      given.map((answer) => [idOf(answer)]),
    ),
  scoring: {
    right: ({ answerKey }, language) => rightAmong(all(language), answerKey),
    isAnyRight: true,
    share: (answer, { answerKey }) => isRight(idOf(answer), answerKey),
  },
})
