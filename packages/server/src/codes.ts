import { randomInt } from 'node:crypto'

const alphabet = '23456789BCDFGHJKMNPQRSTVWXYZ'

/** `8KQ4-TM2P-XW3D`: it cannot be guessed. */
export const newCode = () => Array.from({ length: 3 }, partOfCode).join('-')
const partOfCode = () => Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join('')
