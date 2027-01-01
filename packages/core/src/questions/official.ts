import { Type } from 'typebox'
import { cleanText } from './clean.ts'
import { defineType, questionSchema } from './type.ts'

// What an official paper says of somebody. Each one is checked with its own arithmetic: with a digit that is wrong, it does not
// come out. The document and the postal code are the ones of Spain. Another country will be a property of each of them.

/** In capital letters, and without what separates its parts. */
const compact = (value: string) =>
  cleanText(value)
    .toUpperCase()
    .replace(/[\s.‐-―-]/g, '')

const letters = 'TRWAGMYFPDXBNJZSQVHLCKE'
/** The number of a DNI, with its letter; or the one of a NIE, that starts with X, Y or Z. */
function readIdentity(
  value: string,
  passport: boolean,
): { answer: string } | 'not-an-identity' | 'wrong-letter' {
  const [, first = '', digits = '', letter] = /^([XYZ]?)(\d{7,8})([A-Z])$/.exec(compact(value)) ?? []
  // The first ones had less than eight digits, and their zeros are not always written.
  if (letter && !(first && digits.length === 8)) {
    const number = first ? `${'XYZ'.indexOf(first)}${digits}` : digits
    if (letters[Number(number) % letters.length] !== letter) return 'wrong-letter'
    return { answer: first ? `${first}${digits}${letter}` : `${digits.padStart(8, '0')}${letter}` }
  }
  // Each country writes its own in its way: only that it can be one.
  const isPassport = passport && /^(?=.*\d)[A-Z\d]{5,15}$/.test(compact(value))
  return isPassport ? { answer: compact(value) } : 'not-an-identity'
}

export const identity = defineType({
  schema: questionSchema('identity', {
    /** Who has no document of this country can write the number of its passport. */
    passport: Type.Optional(Type.Boolean()),
  }),
  isOfSomebody: true,
  read(value, { passport = false }) {
    if (typeof value !== 'string') return { problem: { code: 'wrong-kind' } }
    if (cleanText(value) === '') return undefined
    const read = readIdentity(value, passport)
    if (typeof read === 'object') return read
    return { problem: { code: read === 'not-an-identity' && passport ? 'not-a-passport' : read } }
  },
  lines: (answer) => [answer],
  written: (answer) => answer,
})

export const postcode = defineType({
  schema: questionSchema('postcode', {}),
  isOfSomebody: true,
  read(value) {
    if (typeof value !== 'string') return { problem: { code: 'wrong-kind' } }
    if (cleanText(value) === '') return undefined
    const answer = compact(value)
    // The first two digits are the province, from 01 to 52.
    return /^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/.test(answer)
      ? { answer }
      : { problem: { code: 'not-a-postcode' } }
  },
  lines: (answer) => [answer],
  written: (answer) => answer,
})

/** https://www.iso.org/standard/81090.html: with its first four signs at the end, and each letter as a number, 1 is left over. */
const isIban = (account: string) =>
  /^[A-Z]{2}\d{2}[A-Z\d]{11,30}$/.test(account) &&
  (!account.startsWith('ES') || account.length === 24) &&
  [...account.slice(4), ...account.slice(0, 4)].reduce(
    (rest, sign) => Number(`${rest}${Number.parseInt(sign, 36)}`) % 97,
    0,
  ) === 1
const inFours = (account: string) => account.replace(/(.{4})(?=.)/g, '$1 ')

export const iban = defineType({
  schema: questionSchema('iban', {}),
  isOfSomebody: true,
  read(value) {
    if (typeof value !== 'string') return { problem: { code: 'wrong-kind' } }
    if (cleanText(value) === '') return undefined
    const answer = compact(value)
    return isIban(answer) ? { answer } : { problem: { code: 'not-an-iban' } }
  },
  lines: (answer) => [inFours(answer)],
  // The programs of a bank want it without spaces.
  cells: (answer) => [answer],
  written: inFours,
})
