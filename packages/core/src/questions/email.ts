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

/**
 * The addresses of a text that comes from another program, each of them once, and what is not one. There can be a name beside
 * them, as in `Ana García <ana@example.org>`.
 */
export function readEmails(text: string): { emails: string[]; wrong: string[] } {
  const emails = new Map<string, string>()
  const wrong: string[] = []
  // The name can have a comma, as in `García, Ana <ana@example.org>`.
  const pieces = text
    .split(/[\n;]/)
    .flatMap((line) => (line.includes('<') ? [line] : line.split(',')))
    .filter((piece) => piece.trim())
  for (const piece of pieces) {
    const words = piece.split(/[\s,<>"()]+/).filter((word) => word.includes('@'))
    if (words.length === 0) wrong.push(piece.trim())
    for (const word of words) {
      const address = readEmail(word)
      if (address) emails.set(address.toLowerCase(), emails.get(address.toLowerCase()) ?? address)
      else wrong.push(word)
    }
  }
  return { emails: [...emails.values()], wrong }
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
  written: (answer) => answer,
})
