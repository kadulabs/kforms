import { Type } from 'typebox'
import { choiceLine, newOption, Option, readChoice, reviewOptions } from './options.ts'
import { defineType, questionSchema } from './type.ts'

export const choice = defineType({
  schema: questionSchema('choice', {
    options: Type.Array(Option),
    /** Closed until somebody opens it, for long lists. If not, all the options are seen. */
    dropdown: Type.Optional(Type.Boolean()),
    /** Each person sees them in another order. */
    shuffleOptions: Type.Optional(Type.Boolean()),
  }),
  start: () => ({ options: [newOption(), newOption()] }),
  review: ({ options }) => reviewOptions(options),
  read: (value, { options }) => readChoice(value, options),
  lines: (answer, { options }) => [choiceLine(answer, options)],
})
