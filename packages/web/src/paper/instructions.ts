import { formatAmount, mostFilesOf, type Question } from '@kaduforms/core'
import type { Words } from '../words/words.ts'
import type { PaperWords } from './words/es.ts'

/** At noon, so that it is the same day in every time zone. */
export const dateOf = (day: string) => new Date(`${day}T12:00:00`)

/** What a screen would not let anybody do, or would say when it is already wrong. Here it is said before. */
export function instructionsOf(
  question: Question,
  number: number,
  text: PaperWords,
  { language, quoted, when }: Words,
): string[] {
  switch (question.type) {
    case 'choices': {
      const alone = question.options.filter(({ above }) => above)
      const most = Math.min(question.maxChoices ?? Infinity, question.options.length)
      // To mark at least one is only to answer.
      const least = question.minChoices ?? 1
      const isAny = most >= question.options.length - alone.length
      const { choices } = text
      return [
        ...(least > 1 && least === most
          ? [choices.exactly(most)]
          : least > 1 && !isAny
            ? [choices.between(least, most)]
            : least > 1
              ? [choices.atLeast(least)]
              : isAny
                ? []
                : [choices.atMost(most)]),
        ...alone.map(({ label }) => choices.alone(quoted(label))),
      ]
    }
    case 'number': {
      const { min, max, decimals = 0, unit } = question
      const written = (value: number) => formatAmount(value, unit, language)
      return [
        ...(min !== undefined && max !== undefined
          ? [text.number.between(written(min), written(max))]
          : min !== undefined
            ? [text.number.atLeast(written(min))]
            : max !== undefined
              ? [text.number.atMost(written(max))]
              : []),
        ...(decimals > 0 ? [text.number.decimals(decimals)] : []),
      ]
    }
    case 'date': {
      const { min, max } = question
      const written = (day: string) => when.day(dateOf(day), true)
      return min !== undefined && max !== undefined
        ? [text.days.between(written(min), written(max))]
        : min !== undefined
          ? [text.days.since(written(min))]
          : max !== undefined
            ? [text.days.until(written(max))]
            : []
    }
    case 'time': {
      const { min, max } = question
      return min !== undefined && max !== undefined
        ? [text.times.between(min, max)]
        : min !== undefined
          ? [text.times.since(min)]
          : max !== undefined
            ? [text.times.until(max)]
            : []
    }
    case 'ranking':
      return question.options.length > 1 ? [text.order(question.options.length)] : []
    case 'file':
      return [text.attach(number, mostFilesOf(question))]
    default:
      return []
  }
}

/** What fits in a line written by hand. */
const inALine = 70

/** How many lines there are to write on. */
export function linesOf(question: Question): number {
  if (question.type !== 'text' || !question.multiline) return 1
  return question.maxLength === undefined
    ? 5
    : Math.min(12, Math.max(3, Math.ceil(question.maxLength / inALine)))
}

/** Two of them fit in a line of the sheet. */
export const isShort = (question: Question): boolean =>
  !question.image &&
  !question.video &&
  !question.showIf &&
  // A formula on its own line can be as wide as all of it.
  !question.format?.label?.some(({ ownLine }) => ownLine) &&
  (['date', 'time', 'number', 'yes-no', 'phone', 'identity', 'postcode'].includes(question.type) ||
    (question.type === 'text' && !question.multiline && (question.maxLength ?? Infinity) <= 40))
