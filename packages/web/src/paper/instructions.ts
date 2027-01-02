import {
  calculationOf,
  fixedOf,
  formatAmount,
  formatWeekday,
  isCalculated,
  isFromToday,
  limitsFrom,
  mostFilesOf,
  patternText,
  type Question,
  weekdays,
  wordsOf,
} from '@kaduforms/core'
import type { Words } from '../words/words.ts'
import type { PaperWords } from './words/es.ts'

/** At noon, so that it is the same day in every time zone. */
export const dateOf = (day: string) => new Date(`${day}T12:00:00`)

/** What a screen would not let anybody do, or would say when it is already wrong. Here it is said before. */
export function instructionsOf(
  question: Question,
  number: number,
  /** The number of another question. */
  numberOf: (id: string) => number,
  text: PaperWords,
  words: Words,
): string[] {
  if (isCalculated(question)) return [text.calculated]
  const own = ownInstructions(question, number, numberOf, text, words)
  return calculationOf(question) ? [...own, text.calculatedOr] : own
}

function ownInstructions(
  question: Question,
  number: number,
  numberOf: (id: string) => number,
  text: PaperWords,
  { fill, language, quoted, when }: Words,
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
      const { decimals = 0, unit } = question
      const [min, max] = [fixedOf(question.min), fixedOf(question.max)]
      const written = (value: number) => formatAmount(value, unit, language)
      return [
        ...(min !== undefined && max !== undefined
          ? [text.number.between(written(min), written(max))]
          : min !== undefined
            ? [text.number.atLeast(written(min))]
            : max !== undefined
              ? [text.number.atMost(written(max))]
              : []),
        ...ofAnother(question, numberOf, text),
        ...(decimals > 0 ? [text.number.decimals(decimals)] : []),
      ]
    }
    case 'date': {
      const [min, max] = [fixedOf(question.min), fixedOf(question.max)]
      const written = (day: string) => when.day(dateOf(day), true)
      return [
        ...(min !== undefined && max !== undefined
          ? [text.days.between(written(min), written(max))]
          : min !== undefined
            ? [text.days.since(written(min))]
            : max !== undefined
              ? [text.days.until(written(max))]
              : []),
        ...ofAnother(question, numberOf, text),
      ]
    }
    case 'time': {
      const [min, max] = [fixedOf(question.min), fixedOf(question.max)]
      return [
        ...(min !== undefined && max !== undefined
          ? [text.times.between(min, max)]
          : min !== undefined
            ? [text.times.since(min)]
            : max !== undefined
              ? [text.times.until(max)]
              : []),
        ...ofAnother(question, numberOf, text),
      ]
    }
    case 'schedule': {
      const { days = [...weekdays], earliest, latest, daysOff = [] } = question
      const [min, max] = [fixedOf(question.min), fixedOf(question.max)]
      const written = (day: string) => when.day(dateOf(day), true)
      const { day, off } = fill.schedule
      const names = daysOff.map(({ label, from = '', to }) =>
        [label, to === undefined ? written(from) : `${written(from)} – ${written(to)}`].join(': '),
      )
      return [
        ...(min !== undefined && max !== undefined
          ? [text.days.between(written(min), written(max))]
          : min !== undefined
            ? [text.days.since(written(min))]
            : max !== undefined
              ? [text.days.until(written(max))]
              : []),
        ...ofAnother(question, numberOf, text),
        ...(days.length < weekdays.length
          ? [text.rows.oneOf(day, wordsOf(language).or(days.map((each) => formatWeekday(each, language))))]
          : []),
        ...(earliest !== undefined && latest !== undefined
          ? [text.times.between(earliest, latest)]
          : earliest !== undefined
            ? [text.times.since(earliest)]
            : latest !== undefined
              ? [text.times.until(latest)]
              : []),
        ...(names.length > 0 ? [`${off} ${names.join('; ')}.`] : []),
        text.rows.more,
      ]
    }
    case 'text':
    case 'email':
      return question.pattern ? [patternText(question.pattern, language)] : []
    case 'ranking':
      return question.options.length > 1 ? [text.order(question.options.length)] : []
    case 'file':
      return [text.attach(number, mostFilesOf(question))]
    case 'table': {
      const { columns, minRows = 1, maxRows } = question
      const calculated = columns.filter(isCalculated)
      return [
        ...(minRows > 1
          ? [maxRows === undefined ? text.rows.atLeast(minRows) : text.rows.between(minRows, maxRows)]
          : maxRows === undefined
            ? []
            : [text.rows.atMost(maxRows)]),
        ...columns.flatMap((column) =>
          'options' in column
            ? [text.rows.oneOf(column.label, wordsOf(language).or(column.options.map(({ label }) => label)))]
            : [],
        ),
        ...(calculated.length > 0
          ? [text.rows.calculated(wordsOf(language).and(calculated.map(({ label }) => `«${label}»`)))]
          : []),
        ...(rowsToWrite(question) < (maxRows ?? Infinity) ? [text.rows.more] : []),
      ]
    }
    default:
      return []
  }
}

/** The limits that are not the same for everybody. */
const ofAnother = (question: Question, numberOf: (id: string) => number, { another }: PaperWords) =>
  limitsFrom(question).map(({ name, from }) => {
    const { plus = 0 } = from
    const number = isFromToday(from) ? undefined : numberOf(from.question)
    if (number === undefined) return (name === 'min' ? another.since : another.until)(another.today(plus))
    if (question.type === 'number')
      return (name === 'min' ? another.atLeast : another.atMost)(another.amount(number))
    const when = (question.type === 'time' ? another.hour : another.day)(number, plus)
    return (name === 'min' ? another.since : another.until)(when)
  })

/** The ones that fit in a sheet with the other questions. Who needs more goes on in another sheet. */
const usualRows = 6
/** How many rows of a table there are to write in. */
export const rowsToWrite = ({
  minRows = 1,
  maxRows = Infinity,
}: Extract<Question, { type: 'table' }>): number => Math.max(minRows, Math.min(maxRows, usualRows))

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
  !question.documents &&
  !question.showIf &&
  // A formula on its own line can be as wide as all of it.
  !question.format?.label?.some(({ ownLine }) => ownLine) &&
  (['date', 'time', 'number', 'yes-no', 'phone', 'identity', 'postcode'].includes(question.type) ||
    (question.type === 'text' && !question.multiline && (question.maxLength ?? Infinity) <= 40))
