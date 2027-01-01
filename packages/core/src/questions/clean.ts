/** As people count: an emoji or an accent is one, and not two. The counter of the browser uses it too. */
export const lengthOf = (value: string) => [...value].length

/** One way to write the same thing, without what PostgreSQL refuses inside a document. */
export function cleanText(value: string): string {
  return (
    value
      .toWellFormed()
      .replace(/\r\n?/g, '\n')
      // oxlint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
      // After the previous one: without what was between them, a letter and its accent are together.
      .normalize('NFC')
      .trim()
  )
}
