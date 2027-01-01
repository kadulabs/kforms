import type { Run } from '@kaduforms/core'

// What a document says, whether it was of Word or a PDF. Each reader writes it in this way, and `understand.ts` looks for its questions.

/** A line, or a paragraph if the document knows where it ends. The ones that are blank are also here. */
export interface Line {
  text: string
  /** How far from the margin, in points. */
  indent?: number
  /** Of a heading: 0 is the title of the document, and 1 the first level. */
  heading?: number
  /** All of it is in bold, or in bigger letters than the others. */
  isStrong?: boolean
}

export interface Table {
  /** The lines of each cell. */
  rows: Line[][][]
}

export type Piece = Line | Table

// How is written what is not text.

/** Room to write something. */
export const room = '____'
export const roomForDate = '__/__/____'
/** Something to mark: usually, a square lets mark several, and a circle only one. */
export const square = '☐'
export const circle = '○'

/** The marks of the fonts of symbols of Word, that have no letters. Its codes are the ones of each font, after F000. */
const symbols: Record<string, string> = {
  '\uF06F': square,
  '\uF070': square,
  '\uF071': square,
  '\uF072': square,
  '\uF0A8': square,
  '\uF0FD': square,
  '\uF0FE': square,
  '\uF0A3': square,
  '\uF06D': circle,
  '\uF0A1': circle,
  '\uF0A2': circle,
  '\uF0A4': circle,
  '\uF0A7': '•',
  '\uF0B7': '•',
  '\uF0D8': '•',
  '\uF076': '•',
  '\uF0FC': '•',
}

/** In a font of symbols, an «o» is a square. */
export const inFont = (text: string, font = ''): string =>
  /^(wingdings|webdings|symbol)/i.test(font)
    ? text.replaceAll(/[!-\u00FF]/g, (letter) => String.fromCodePoint(0xf000 + letter.codePointAt(0)!))
    : text

/** Where something has to be put, with its name if it has one: `Nombre_del_centro` is how it is called in a letter of Word. */
export const gapFor = (name?: string): string => {
  const own = name?.replaceAll(/[_[\]\s]+/g, ' ').trim()
  return own ? `[${own}]` : room
}

interface LetterLook {
  isBold?: boolean | undefined
  isItalic?: boolean | undefined
  isUnderlined?: boolean | undefined
}
/** How what goes after it looks, in one sign that nobody writes. `plainText` leaves it in its place. */
export const lookSign = ({ isBold, isItalic, isUnderlined }: LetterLook): string =>
  String.fromCodePoint(firstSign + (isBold ? 1 : 0) + (isItalic ? 2 : 0) + (isUnderlined ? 4 : 0))
const firstSign = 0xe000

/** A line in the parts in which its look changes. */
export const runsIn = (text: string): Run[] =>
  text
    .split(/(?=[\uE000-\uE007])/)
    .map((part) => {
      const isSigned = /^[\uE000-\uE007]/.test(part)
      const look = isSigned ? part.codePointAt(0)! - firstSign : 0
      return {
        text: isSigned ? part.slice(1) : part,
        ...(look & 1 && { bold: true }),
        ...(look & 2 && { italic: true }),
        ...(look & 4 && { underline: true }),
      }
    })
    .filter((run) => run.text !== '')

/** One way to write the same thing: there are many spaces, many squares and many circles. */
export const plainText = (text: string): string =>
  text
    .normalize('NFC')
    .replaceAll(/[\uF000-\uF0FF]/g, (letter) => symbols[letter] ?? '')
    .replaceAll(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, '')
    .replaceAll(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, ' ')
    .replaceAll(/[□❏❐❑❒◻◽⬜☑☒▢]\u20DE?/gu, square)
    .replaceAll(/[◯⭘❍⚪◌]/gu, circle)
    .replaceAll(
      /(?:_\s?){3,}|(?:\.\s?){5,}|(?:…\s?){2,}/g,
      (found) => `${room}${/\s$/.test(found) ? ' ' : ''}`,
    )
    .replaceAll(/ {2,}/g, (found) => (found.length > 3 ? '\t' : ' '))
    .replaceAll(/ *\t[ \t]*/g, '\t')
    .trim()
