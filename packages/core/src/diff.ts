/** A piece of a text: it is in the two of them, only in the one of before or only in the one of now. */
export interface Piece {
  text: string
  only?: 'before' | 'now'
}

/** With more words than these it is not worth it: it says that all of it is new. */
const longest = 1500

/** What is different between two texts, word by word. What goes away goes before what comes in its place. */
export function diffOf(before: string, now: string): Piece[] {
  const [old, next] = [wordsOf(before), wordsOf(now)]
  if (old.length > longest || next.length > longest)
    return [
      { text: before, only: 'before' },
      { text: now, only: 'now' },
    ]
  // How many words the two of them share from each place to the end.
  const shared = Array.from({ length: old.length + 1 }, () => new Uint16Array(next.length + 1))
  for (let i = old.length - 1; i >= 0; i--)
    for (let j = next.length - 1; j >= 0; j--)
      shared[i]![j] =
        old[i] === next[j] ? shared[i + 1]![j + 1]! + 1 : Math.max(shared[i + 1]![j]!, shared[i]![j + 1]!)

  const pieces: Piece[] = []
  let gone = ''
  let come = ''
  const flush = () => {
    if (gone) pieces.push({ text: gone, only: 'before' })
    if (come) pieces.push({ text: come, only: 'now' })
    gone = ''
    come = ''
  }
  let [i, j] = [0, 0]
  while (i < old.length || j < next.length) {
    if (i < old.length && old[i] === next[j]) {
      // A space between two that change is not worth cutting them.
      const isLonely = (gone || come) && /^\s+$/.test(old[i]!) && old[i + 1] !== next[j + 1]
      if (isLonely) {
        gone += old[i]
        come += next[j]
      } else {
        flush()
        const last = pieces.at(-1)
        if (last && !last.only) last.text += old[i]
        else pieces.push({ text: old[i]! })
      }
      i++
      j++
    } else if (j >= next.length || (i < old.length && shared[i + 1]![j]! >= shared[i]![j + 1]!))
      gone += old[i++]
    else come += next[j++]
  }
  flush()
  return pieces
}

/** Words, spaces and signs, each one on its own. */
const wordsOf = (text: string): string[] => text.match(/[\p{L}\p{N}\p{M}]+|\s+|[^\p{L}\p{N}\p{M}\s]/gu) ?? []
