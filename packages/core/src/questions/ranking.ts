import { Type } from 'typebox'
import { keyed, shareOf, whole } from './answer-key.ts'
import { formatOf, OptionMark } from './format.ts'
import { Id } from './id.ts'
import { newOption, optionsOf, reviewOptions } from './options.ts'
import { summarizeOrder, withGone } from './summary.ts'
import { defineType, Label, questionSchema } from './type.ts'

const Ranked = Type.Object(
  {
    id: Id,
    label: Label,
    description: Type.Optional(Label),
    format: formatOf(['label', 'description'], OptionMark),
  },
  { additionalProperties: false },
)

/** Some options, to put them in order. */
export const ranking = defineType({
  schema: questionSchema('ranking', {
    options: Type.Array(Ranked),
    /** Each person begins with them in another order. */
    shuffleOptions: Type.Optional(Type.Boolean()),
    /** The right order is the one in which the options are written: who answers sees them in another one. */
    ...keyed(whole),
  }),
  start: () => ({ options: [newOption(), newOption(), newOption()] }),
  review: ({ options }) => reviewOptions(options),
  /** The identifiers of all of them, from the first one to the last one. */
  read(value, { options }) {
    if (!Array.isArray(value)) return { problem: { code: 'wrong-kind' } }
    if (value.length === 0) return undefined
    const isWhole = value.length === options.length && options.every(({ id }) => value.includes(id))
    return isWhole ? { answer: value as string[] } : { problem: { code: 'wrong-kind' } }
  },
  lines: (answer, { options }) =>
    answer.map((id, index) => `${index + 1}. ${options.find((option) => option.id === id)?.label ?? id}`),
  summarize: (given, { options }, before) => summarizeOrder(withGone(options, before.map(optionsOf)), given),
  scoring: {
    right: ({ options }) => options.map(({ label }, index) => `${index + 1}. ${label}`),
    share: (answer, question) => shareOf(inItsPlace(answer, question), question.answerKey),
    parts: inItsPlace,
  },
})

function inItsPlace(answer: string[], { options }: { options: { id: string }[] }) {
  return Object.fromEntries(answer.map((id, index) => [id, options[index]?.id === id]))
}
