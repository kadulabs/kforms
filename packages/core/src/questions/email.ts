import { cleanText } from './text.ts'
import { defineType, questionSchema } from './type.ts'

/**
 * What browsers accept in a field of this kind, and with a dot after the @: without it, it is always a mistake.
 * https://html.spec.whatwg.org/multipage/input.html#valid-e-mail-address
 */
const pattern =
  /^[\w.!#$%&'*+/=?^`{|}~-]+@[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/i

/** The address without what is around it. Nothing, if it is not one. */
export function readEmail(value: string): string | undefined {
  const address = cleanText(value)
  return address.length <= 254 && pattern.test(address) ? address : undefined
}

export const email = defineType({
  schema: questionSchema('email', {}),
  read(value) {
    if (typeof value !== 'string') return { problem: { code: 'wrong-kind' } }
    if (cleanText(value) === '') return undefined
    const answer = readEmail(value)
    return answer ? { answer } : { problem: { code: 'not-an-email' } }
  },
  lines: (answer) => [answer],
})
