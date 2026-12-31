import temml from 'temml'
import { gap } from './gap.ts'

// From what is written in LaTeX to what is seen. It is big, so only the pages with a formula ask for it.

const named = (name: string) => String.raw`\operatorname{${name}}`
/** With what is under it, as in a limit. `\text` is needed for the accent, that would be another sign over the letter. */
const over = (name: string) => String.raw`\operatorname*{\text{${name}}}`

/** As they are written in Spanish. The ones in English are still there. */
const macros = {
  '\\sen': named('sen'),
  '\\arcsen': named('arcsen'),
  '\\arctg': named('arctg'),
  '\\senh': named('senh'),
  '\\tgh': named('tgh'),
  '\\cotg': named('cotg'),
  '\\cosec': named('cosec'),
  '\\mcd': named('mcd'),
  '\\mcm': named('mcm'),
  '\\lim': over('lím'),
  '\\max': over('máx'),
  '\\min': over('mín'),
  '\\inf': over('ínf'),
}

/** In LaTeX what goes after `%` is a note, and who writes `50%` would lose it. */
const ready = (math: string) => math.replaceAll(/(?<!\\)%/g, String.raw`\%`)
const options = (ownLine: boolean) => ({
  displayMode: ownLine,
  throwOnError: true,
  // It keeps in it the ones that are defined inside a formula, and the next one would have them.
  macros: { ...macros },
})

/** It puts it inside, and says whether it could. Its styles go one by one: the policy of the server refuses the written ones. */
export function draw(math: string, inside: HTMLElement, ownLine = false): boolean {
  try {
    temml.render(ready(math), inside, options(ownLine))
    for (const each of inside.querySelectorAll('mtext, mi, mo'))
      each.classList.toggle('gap', each.textContent === gap)
    return true
  } catch {
    inside.replaceChildren()
    return false
  }
}

/** What is seen, in MathML. */
export const drawnAs = (math: string): string => temml.renderToString(ready(math), options(false))

export type FormulaMistake =
  | { code: 'unknown' | 'unknown-block' | 'without-its-part' | 'extra' | 'not-here'; detail: string }
  | { code: 'open-brace' | 'extra-brace' | 'open-bracket' | 'open-block' | 'incomplete' | 'twice' | 'other' }

/** What is wrong in it, or nothing. */
export function mistakeIn(math: string): FormulaMistake | undefined {
  try {
    drawnAs(math)
    return undefined
  } catch (error) {
    return reasonOf(error instanceof Error ? error.message.trim() : '', math)
  }
}

/** The library only says what has happened in a sentence. */
function reasonOf(message: string, math: string): FormulaMistake {
  const found = (before: RegExp) => new RegExp(`^${before.source}'?(\\\\?[^\\s']+)`).exec(message)?.[1]
  const unknown = found(/Unsupported function name: /)
  if (unknown) return { code: 'unknown', detail: unknown }
  const block = found(/No such environment: /)
  if (block) return { code: 'unknown-block', detail: block }
  const alone = found(/Expected group (?:after|as argument to) /)
  if (alone) return { code: 'without-its-part', detail: alone }
  const elsewhere = found(/Can't use function /)
  if (elsewhere) return { code: 'not-here', detail: elsewhere }
  if (message.startsWith(String.raw`Expected '\right'`)) return { code: 'open-bracket' }
  if (/^Expected & or|^Mismatch/.test(message)) return { code: 'open-block' }
  if (/expected '}'/i.test(message)) return { code: isClosed(math) ? 'incomplete' : 'open-brace' }
  if (message.startsWith('Double ')) return { code: 'twice' }
  const extra = found(/Expected 'EOF', got /)
  if (extra) return extra === '}' ? { code: 'extra-brace' } : { code: 'extra', detail: extra }
  return { code: 'other' }
}

const isClosed = (math: string) => {
  const braces = math.replaceAll(/\\./g, '')
  return braces.split('{').length === braces.split('}').length
}
