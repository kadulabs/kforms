import type { ProblemCode } from '../questions/type.ts'
import type { FileKind } from '../questions/file.ts'
import type { UsualState } from '../request.ts'
import type { PatternRule } from '../questions/pattern.ts'

/** What each limit is for is said with it. `limit` is how it is written: a number, a day or a time. */
type LimitCode =
  | 'too-short'
  | 'too-long'
  | 'too-many-decimals'
  | 'too-small'
  | 'too-big'
  | 'too-early'
  | 'too-late'
  | 'before-time'
  | 'after-time'
  | 'too-few'
  | 'too-many'
  | 'too-many-files'
  | 'too-few-rows'
  | 'too-many-rows'
  | 'too-heavy'

/** All that this package says to who answers, in a language. */
export interface Words {
  /** How its numbers are written. */
  locale: string
  /** «A, B y C», and «A, B o C». */
  and: (names: string[]) => string
  or: (names: string[]) => string
  /** Any number between two of them, that are also valid. */
  fromTo: (from: string, to: string) => string
  /** Each one with the two digits that it has in `2027-03-15`. */
  day: (year: string, month: string, day: string) => string
  /** Such as «15 March 2027», for a letter. `month` goes from 1 to 12. */
  longDay: (year: number, month: number, day: number) => string
  /** The same, with the day of the week. */
  withWeekday: (weekday: string, longDay: string) => string
  yes: string
  no: string
  /** Somebody has accepted a text. */
  agreed: string
  levelOf: (level: string, last: string) => string
  /** In which state a request is, and what it means for who has sent it. */
  states: Record<UsualState, { name: string; meaning: string }>
  /** A letter that is already written, with all that somebody has answered. */
  receipt: { title: string; says: string; person: string; email: string }
  /** The titles of a file with all that somebody has sent. */
  sent: {
    title: string
    form: string
    number: string
    at: string
    changedAt: string
    state: string
    score: string
    most: string
    /** Of a table. */
    row: string
  }
  limits: Record<LimitCode, (limit: string, isOne: boolean) => string>
  noDecimals: string
  /** What a text has to be like. `texts` are already quoted: «A», «B» or «C». */
  patterns: Record<PatternRule, (texts: string) => string>
  quoted: (text: string) => string
  problems: Partial<Record<ProblemCode, string>>
  /** Of any other thing. The browser never sends it: it is another program. */
  problem: string
  /** Of a table: in some of its rows. */
  wrongCells: (count: number) => string
  /** Of a field of a table that has to be answered. */
  blankCell: string
  /** One of a table, as it goes inside a sentence. */
  row: string
  /** To put in order. */
  unsorted: string
  noFile: string
  /** It has to be accepted, and it is not. */
  notAccepted: string
  onlyKinds: (kinds: string) => string
  /** The kinds of file: `one` with its article, `name` without it, and `several`. */
  files: Record<FileKind, { one: string; name: string; several: string; isFeminine?: true }>
  anyFile: string
  /** What a question of files takes. `size` is in megabytes. */
  accepted: {
    one: (what: string, size: string) => string
    any: (most: number, size: string) => string
    ofOneKind: (most: number, kind: { several: string; isFeminine?: true }, size: string) => string
    ofSeveral: (most: number, kinds: string, size: string) => string
  }
}

/** For the languages that many browsers do not know. */
export const listed = (names: string[], last: string): string =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${last} ${names.at(-1)}`
