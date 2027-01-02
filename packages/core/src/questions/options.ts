import { type Static, Type } from 'typebox'
import { formatOf, OptionMark } from './format.ts'
import { Id, newId } from './id.ts'
import { OptionImage } from './image.ts'
import { cleanText, lengthOf } from './clean.ts'
import { Label, type Mistake, type Outcome, type Reading } from './type.ts'

/** No option can have more. */
export const mostPlaces = 100_000

export const Option = Type.Object(
  {
    id: Id,
    label: Label,
    description: Type.Optional(Label),
    format: formatOf(['label', 'description'], OptionMark),
    /** In a list that is closed until somebody opens it, it is not seen. */
    image: Type.Optional(OptionImage),
    /** «Other»: who chooses it has to write which one. */
    asksWhich: Type.Optional(Type.Boolean()),
    /** «None of the above» or «all of the above»: it cannot be chosen with another one. */
    above: Type.Optional(Type.Union([Type.Literal('none'), Type.Literal('all')])),
    /** With `optionsBy`, the answers of the other question with which it can be chosen. Without this, always. */
    onlyWith: Type.Optional(Type.Array(Id)),
    /** How many people can choose it. In a form that is being answered, how many still can: it can be zero. */
    places: Type.Optional(Type.Integer({ minimum: 1, maximum: mostPlaces })),
  },
  { additionalProperties: false },
)
export type Option = Static<typeof Option>

export const newOption = (label = ''): Option => ({ id: newId('o'), label })

/** For the questions whose options depend on the answer to another one: the one that decides which ones can be chosen. */
export const byAnother = { optionsBy: Type.Optional(Id) }

/**
 * For the questions that say of what each submission is, such as the group or the degree: one is awaited for each option, so it is
 * known which ones are missing. If it is only once, what somebody has already sent cannot be chosen again.
 */
export const awaiting = {
  expected: Type.Optional(Type.Union([Type.Literal('any'), Type.Literal('once')])),
}

/** The ones for which something can be awaited: «other» and «none of the above» are of nobody. */
export const expectedOptions = ({ options }: { options: Option[] }): Option[] =>
  options.filter(({ above, asksWhich }) => !above && !asksWhich)

/** The question with only the options that can be chosen with some answers to the other one. */
export function offeredWith<Each extends { options: Option[]; minChoices?: number }>(
  question: Each,
  answers: string[],
): Each {
  const options = question.options.filter(
    ({ onlyWith }) => !onlyWith || onlyWith.some((answer) => answers.includes(answer)),
  )
  if (options.length === question.options.length) return question
  const most = options.filter(({ above }) => !above).length
  return {
    ...question,
    options,
    // More than there are cannot be asked for.
    ...(question.minChoices !== undefined && { minChoices: Math.min(question.minChoices, most) }),
  }
}

/** Without «none of the above» and «all of the above», that by themselves say nothing. */
export const hasOptions = ({ options }: { options: Option[] }): boolean => options.some(({ above }) => !above)

/** After the others, in what order. They stay there when the others are shuffled. */
export const placeAtTheEnd = ({ asksWhich, above }: Option): number =>
  above === 'none' ? 3 : above === 'all' ? 2 : asksWhich ? 1 : 0

/** What is chosen: the option by its identifier, and the text if it asks for it. */
export type Choice = { option: string; text?: string }

const longestText = 500

export function readChoice(value: unknown, options: Option[]): Reading<Choice> {
  const { option: id, text } = Object(value) as Partial<Record<keyof Choice, unknown>>
  const option = options.find((each) => each.id === id)
  if (!option || (text !== undefined && (typeof text !== 'string' || !option.asksWhich)))
    return { problem: { code: 'not-an-option' } }
  if (option.places === 0) return { problem: { code: 'full' } }
  if (!option.asksWhich) return { answer: { option: option.id } }
  const answer = cleanText(text ?? '')
  if (answer === '') return { problem: { code: 'missing-text' } }
  if (lengthOf(answer) > longestText) return { problem: { code: 'too-long', limit: longestText } }
  return { answer: { option: option.id, text: answer } }
}

export function choiceLine({ option: id, text }: Choice, options: Option[]): string {
  const label = options.find((option) => option.id === id)?.label ?? id
  return text === undefined ? label : `${label}: ${text}`
}

export const optionsOf = <Item>({ options }: { options: Item[] }): Item[] => options
export const toOutcome = ({ id, label }: Option): Outcome => ({ id, label })

/** `list` is the property that has them. */
export function reviewOptions(options: Option[], list = 'options'): Mistake[] {
  if (options.length === 0) return [{ path: list, code: 'no-options' }]
  const labels = options.map(({ label }) => cleanText(label).toLowerCase())
  return labels.flatMap((label, index): Mistake[] => {
    const path = `${list}[${index}].label`
    if (label === '') return [{ path, code: 'no-text' }]
    return labels.indexOf(label) < index ? [{ path, code: 'repeated-label' }] : []
  })
}
