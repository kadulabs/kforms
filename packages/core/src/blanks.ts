import { type FormText, textsOf, type Translatable } from './translations.ts'

/** Something that was left to be written: `[Your group]`. It is what the templates have where only their person knows what to say. */
export interface Blank extends Pick<FormText, 'key' | 'kind'> {
  text: string
}

/** It begins with a letter: `[1, 2]` is more a piece of a list than something to be written. */
export const blankPattern = String.raw`\[\p{L}[^[\]\n]*\]`
const blank = new RegExp(blankPattern, 'gu')

/** What is still between brackets, in the order in which it is read. */
export const blanksOf = (form: Translatable): Blank[] =>
  textsOf(form).flatMap(({ key, kind, text, marks = [] }) =>
    // What is heard in a video, such as `[Music]`, is written like that.
    kind === 'transcript'
      ? []
      : [...text.matchAll(blank)]
          .filter(({ index }) => !marks.some(({ math, from, to }) => math && from <= index && index < to))
          .map(([found]) => ({ key, kind, text: found })),
  )
