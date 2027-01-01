import { Type } from 'typebox'

/** Lowercase letters, numbers and hyphens. People can choose it, and it does not change. */
export const idPattern = '^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$'
export const Id = Type.String({ pattern: idPattern })

/** Without vowels, so that it is never a word. */
const alphabet = '0123456789bcdfghjklmnpqrstvwxyz'

/**
 * Such as `q-x7k2m9pt`. At random, and not one after another: the number of something that was removed would be used again,
 * and its answers would be of another question.
 */
export function newId(kind: 'p' | 'b' | 'q' | 'o' | 'r' | 'c' | 's' | 'd' | 'l'): string {
  const signs = Array.from({ length: 8 }, () => alphabet[Math.floor(Math.random() * alphabet.length)])
  return `${kind}-${signs.join('')}`
}
