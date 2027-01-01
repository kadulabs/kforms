import { type Option, simplified } from '@kaduforms/core'

/** «Other» and «None of the above»: they are for who does not find theirs. */
const isLast = ({ asksWhich, above }: Option) => Boolean(asksWhich || above)

/**
 * The options that have all the words that somebody looks for, in any order. The ones that begin as it is written go first, and
 * the ones where a word is only in the middle of another one go after.
 */
export function searched(options: Option[], query: string): Option[] {
  const words = simplified(query).split(/\s+/).filter(Boolean)
  const whole = words.join(' ')
  const placeOf = ({ label, description = '' }: Option): number | undefined => {
    const all = simplified(`${label} ${description}`)
    if (!words.every((word) => all.includes(word))) return undefined
    if (simplified(label).startsWith(whole)) return 0
    const starts = all.split(/[^\p{L}\p{N}]+/u)
    return words.every((word) => starts.some((start) => start.startsWith(word))) ? 1 : 2
  }
  const found = options
    .filter((option) => !isLast(option))
    .map((option) => ({ option, place: placeOf(option) }))
  return [
    ...[0, 1, 2].flatMap((place) => found.filter((each) => each.place === place)).map(({ option }) => option),
    ...options.filter(isLast),
  ]
}

/** The one that somebody has written, if they leave it there without choosing it. Nothing, if it can be more than one. */
export function meant(options: Option[], query: string): Option | undefined {
  const found = searched(options, query).filter((option) => !isLast(option))
  const written = simplified(query).trim()
  return (
    options.find(({ label }) => simplified(label).trim() === written) ??
    (found.length === 1 ? found[0] : undefined)
  )
}
