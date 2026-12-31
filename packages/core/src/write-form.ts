import { type Form, Outline } from './form.ts'
import { questionTypes } from './questions/index.ts'
import { Option } from './questions/options.ts'

const { items: Page } = Outline.properties.pages
const { items: Block } = Page.properties.blocks
const schemas = [Outline, Page, Block, ...Object.values(questionTypes).map(({ schema }) => schema), Option]
/** What says which one it is goes first. The rest, as the format describes it. */
const names = [
  ...new Set(['id', 'type', 'label', ...schemas.flatMap(({ properties }) => Object.keys(properties))]),
]

/** The same thing, with its properties always in the same order: a database can forget it. */
export function inOrder<Value>(value: Value): Value {
  if (Array.isArray(value)) return value.map(inOrder) as Value
  if (typeof value !== 'object' || value === null) return value
  const properties = Object.entries(value)
    .filter(([, inside]) => inside !== undefined)
    .toSorted(([one], [other]) => names.indexOf(one) - names.indexOf(other))
  return Object.fromEntries(properties.map(([name, inside]) => [name, inOrder(inside)])) as Value
}

/** What goes to a file. Two that say the same thing are the same text, and `readForm` reads it. */
export const writeForm = (form: Form): string => `${JSON.stringify(inOrder(form), null, 2)}\n`
