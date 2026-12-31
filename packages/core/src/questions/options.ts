import { type Static, Type } from 'typebox'
import { newId } from './new-id.ts'
import { cleanText, lengthOf } from './text.ts'
import { Id, Label, type Mistake, type Reading } from './type.ts'

export const Option = Type.Object(
  {
    id: Id,
    label: Label,
    description: Type.Optional(Label),
    /** «Other»: who chooses it has to write which one. */
    asksWhich: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
)
export type Option = Static<typeof Option>

export const newOption = (label = ''): Option => ({ id: newId('o'), label })

/** What is chosen: the option by its identifier, and the text if it asks for it. */
export type Choice = { option: string; text?: string }

const longestText = 500

export function readChoice(value: unknown, options: Option[]): Reading<Choice> {
  const { option: id, text } = Object(value) as Partial<Record<keyof Choice, unknown>>
  const option = options.find((each) => each.id === id)
  if (!option || (text !== undefined && (typeof text !== 'string' || !option.asksWhich)))
    return { problem: { code: 'not-an-option' } }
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

export function reviewOptions(options: Option[]): Mistake[] {
  if (options.length === 0) return [{ path: 'options', code: 'no-options' }]
  const labels = options.map(({ label }) => cleanText(label).toLowerCase())
  return labels.flatMap((label, index): Mistake[] => {
    const path = `options[${index}].label`
    if (label === '') return [{ path, code: 'no-text' }]
    return labels.indexOf(label) < index ? [{ path, code: 'repeated-label' }] : []
  })
}
