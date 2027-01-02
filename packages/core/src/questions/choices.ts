import { Type } from 'typebox'
import { amongOutcomes, keyed, rightAmong, whole } from './answer-key.ts'
import {
  awaiting,
  byAnother,
  type Choice,
  choiceLine,
  newOption,
  Option,
  optionsOf,
  readChoice,
  reviewOptions,
  toOutcome,
} from './options.ts'
import { summarizeOptions, withGone } from './summary.ts'
import { defineType, greaterThan, type Problem, questionSchema } from './type.ts'

export const choices = defineType({
  schema: questionSchema('choices', {
    options: Type.Array(Option),
    ...byAnother,
    ...awaiting,
    /** Closed until somebody looks for something in it, for long lists. If not, all the options are seen. */
    dropdown: Type.Optional(Type.Boolean()),
    minChoices: Type.Optional(Type.Integer({ minimum: 1 })),
    maxChoices: Type.Optional(Type.Integer({ minimum: 1 })),
    /** Each person sees them in another order. */
    shuffleOptions: Type.Optional(Type.Boolean()),
    ...keyed({ ...amongOutcomes, ...whole }),
  }),
  start: () => ({ options: [newOption(), newOption()] }),
  review(question) {
    const { options, minChoices = 0 } = question
    return [
      ...reviewOptions(options),
      ...greaterThan(question, 'minChoices', 'maxChoices'),
      ...(options.length > 0 && minChoices > options.filter(({ above }) => !above).length
        ? [{ path: 'minChoices', code: 'more-than-options' } as const]
        : []),
    ]
  },
  read(value, { options, minChoices = 0, maxChoices = Infinity }) {
    if (!Array.isArray(value)) return { problem: { code: 'wrong-kind' } }
    if (value.length === 0) return undefined
    const chosen = new Map<string, Choice>()
    let problem: Problem | undefined
    for (const item of value) {
      const reading = readChoice(item, options)
      if ('problem' in reading) problem ??= reading.problem
      else chosen.set(reading.answer.option, reading.answer)
    }
    if (problem) return { problem }
    // «None of the above» says it all, also when several are asked for.
    if (options.some(({ id, above }) => above && chosen.has(id)))
      return chosen.size === 1 ? { answer: [...chosen.values()] } : { problem: { code: 'not-together' } }
    if (chosen.size < minChoices) return { problem: { code: 'too-few', limit: minChoices } }
    if (chosen.size > maxChoices) return { problem: { code: 'too-many', limit: maxChoices } }
    return { answer: options.flatMap(({ id }) => chosen.get(id) ?? []) }
  },
  lines: (answer, { options }) => answer.map((each) => choiceLine(each, options)),
  outcomes: {
    all: ({ options }) => options.map(toOutcome),
    of: (answer) => answer.map(({ option }) => option),
  },
  summarize: (given, { options }, before) =>
    summarizeOptions(
      withGone(options, before.map(optionsOf)),
      given.map((answer) => answer.map(({ option }) => option)),
      true,
    ),
  written: (answer) => answer.find(({ text }) => text !== undefined)?.text,
  scoring: {
    right: ({ options, answerKey }) => rightAmong(options, answerKey),
    share(answer, { options, answerKey }) {
      const right = answerKey?.right ?? []
      const all = options.filter(({ id }) => right.includes(id)).length
      // None of the right ones, if they are only offered with another answer to the question on which they depend.
      if (all === 0) return 0
      const hits = answer.filter(({ option }) => right.includes(option)).length
      const extra = answer.length - hits
      if (answerKey?.whole) return Number(hits === all && extra === 0)
      // If one too many took nothing away, it would be enough to choose all of them.
      return Math.max(0, hits - extra) / all
    },
    parts: (answer, { answerKey: { right = [] } = {} }) =>
      Object.fromEntries(answer.map(({ option }) => [option, right.includes(option)])),
  },
})
