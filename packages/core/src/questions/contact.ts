import { cleanText } from './clean.ts'
import { defineType, questionSchema } from './type.ts'

/** Without the signs with which people separate its parts. */
const without = (signs: RegExp, value: string) => cleanText(value).replace(signs, '')

/** A Spanish one, or any other one with the code of its country. */
export function readPhone(value: string): string | undefined {
  const number = without(/[\s().‐-―/-]/g, value).replace(/^00/, '+')
  if (number.startsWith('+34')) return /^\+34[5-9]\d{8}$/.test(number) ? number : undefined
  return /^([5-9]\d{8}|\+[1-9]\d{7,14})$/.test(number) ? number : undefined
}
/** In groups of three. The ones of other countries have their own groups, and they stay as they are. */
const phoneInGroups = (number: string) =>
  number.replace(/^(\+34)?(\d{3})(\d{3})(\d{3})$/, (_, code: string | undefined, ...groups: string[]) =>
    [...(code ? [code] : []), ...groups.slice(0, 3)].join(' '),
  )

export const phone = defineType({
  schema: questionSchema('phone', {}),
  isOfSomebody: true,
  read(value) {
    if (typeof value !== 'string') return { problem: { code: 'wrong-kind' } }
    if (cleanText(value) === '') return undefined
    const answer = readPhone(value)
    return answer ? { answer } : { problem: { code: 'not-a-phone' } }
  },
  lines: (answer) => [phoneInGroups(answer)],
  cells: (answer) => [answer],
  written: phoneInGroups,
})

const longestAddress = 2000
/** With a name of several words, such as `www.example.org`, in any alphabet. It has nobody before an @: that is an email. */
const page =
  /^https?:\/\/([\p{L}\d]([\p{L}\d-]{0,61}[\p{L}\d])?\.)+\p{L}[\p{L}\d-]{0,61}[\p{L}\d](:\d{1,5})?([/?#]\S*)?$/iu
/** Nobody has to write how it begins. */
export function readWeb(value: string): string | undefined {
  const written = cleanText(value)
  const address = /^https?:\/\//i.test(written) ? written : `https://${written}`
  return address.length <= longestAddress && page.test(address) ? address : undefined
}

export const web = defineType({
  schema: questionSchema('web', {}),
  isOfSomebody: true,
  read(value) {
    if (typeof value !== 'string') return { problem: { code: 'wrong-kind' } }
    if (cleanText(value) === '') return undefined
    const answer = readWeb(value)
    return answer ? { answer } : { problem: { code: 'not-a-web' } }
  },
  lines: (answer) => [answer],
  written: (answer) => answer,
})
