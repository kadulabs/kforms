import { Type } from 'typebox'
import { type Choice, choiceLine, newOption, Option, readChoice, reviewOptions } from './options.ts'
import { defineType, greaterThan, type Problem, questionSchema } from './type.ts'

export const choices = defineType({
  schema: questionSchema('choices', {
    options: Type.Array(Option),
    minChoices: Type.Optional(Type.Integer({ minimum: 1 })),
    maxChoices: Type.Optional(Type.Integer({ minimum: 1 })),
  }),
  start: () => ({ options: [newOption(), newOption()] }),
  review(question) {
    const { options, minChoices = 0 } = question
    return [
      ...reviewOptions(options),
      ...greaterThan(question, 'minChoices', 'maxChoices'),
      ...(options.length > 0 && minChoices > options.length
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
    if (chosen.size < minChoices) return { problem: { code: 'too-few', limit: minChoices } }
    if (chosen.size > maxChoices) return { problem: { code: 'too-many', limit: maxChoices } }
    return { answer: options.flatMap(({ id }) => chosen.get(id) ?? []) }
  },
  lines: (answer, { options }) => answer.map((each) => choiceLine(each, options)),
})
