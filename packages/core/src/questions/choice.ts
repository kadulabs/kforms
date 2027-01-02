import { Type } from 'typebox'
import { amongOutcomes, isRight, keyed, rightAmong } from './answer-key.ts'
import { jumps } from './branches.ts'
import {
  awaiting,
  byAnother,
  choiceLine,
  newOption,
  Option,
  optionsOf,
  readChoice,
  reviewOptions,
  toOutcome,
} from './options.ts'
import { summarizeOptions, withGone } from './summary.ts'
import { defineType, questionSchema } from './type.ts'

export const choice = defineType({
  schema: questionSchema('choice', {
    options: Type.Array(Option),
    ...byAnother,
    ...awaiting,
    /** Closed until somebody opens it, for long lists. If not, all the options are seen. */
    dropdown: Type.Optional(Type.Boolean()),
    /** Each person sees them in another order. */
    shuffleOptions: Type.Optional(Type.Boolean()),
    ...jumps,
    ...keyed(amongOutcomes),
  }),
  start: () => ({ options: [newOption(), newOption()] }),
  review: ({ options }) => reviewOptions(options),
  read: (value, { options }) => readChoice(value, options),
  lines: (answer, { options }) => [choiceLine(answer, options)],
  outcomes: { all: ({ options }) => options.map(toOutcome), of: ({ option }) => [option] },
  summarize: (given, { options }, before) =>
    summarizeOptions(
      withGone(options, before.map(optionsOf)),
      given.map(({ option }) => [option]),
    ),
  written: ({ text }) => text,
  scoring: {
    right: ({ options, answerKey }) => rightAmong(options, answerKey),
    isAnyRight: true,
    share: ({ option }, { answerKey }) => isRight(option, answerKey),
  },
})
