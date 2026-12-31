import { accents, functions, primes, signs } from './words.ts'

// How a formula is said, to propose it. It is made from what is seen, so that all the ways to write the same thing are said the same.

interface Piece {
  name: string
  attributes: string
  text: string
  inside: Piece[]
}

/** The MathML that the library writes: well closed, and without anything else. */
function piecesOf(markup: string): Piece[] {
  const root: Piece = { name: '', attributes: '', text: '', inside: [] }
  const open = [root]
  for (const [, end, name, attributes = '', text] of markup.matchAll(/<(\/?)([a-z]+)([^>]*)>|([^<]+)/g)) {
    const last = open.at(-1)!
    if (text !== undefined) last.text += text.replace('&lt;', '<').replace('&gt;', '>').replace('&amp;', '&')
    else if (end) open.pop()
    else {
      const piece: Piece = { name: name!, attributes, text: '', inside: [] }
      last.inside.push(piece)
      open.push(piece)
    }
  }
  return root.inside
}

/** The ones that only put others together are left out, so that each thing is beside the next one. */
const flat = (pieces: Piece[]): Piece[] =>
  pieces.flatMap((piece) =>
    ['math', 'mrow', 'mstyle', 'mpadded', 'menclose'].includes(piece.name)
      ? isGroup(piece)
        ? [{ ...piece, name: 'group' }]
        : flat(piece.inside)
      : piece.name === 'mspace' || (piece.inside.length === 0 && /^[\s\u2061]*$/.test(piece.text))
        ? []
        : [piece],
  )

const isFence = (piece: Piece | undefined) =>
  piece?.name === 'mo' && piece.attributes.includes('fence="true"')
const isGroup = ({ inside }: Piece) => inside.length > 1 && isFence(inside[0]) && isFence(inside.at(-1))

/** A bar at each side, as it is written with the keyboard. */
function withBars(pieces: Piece[]): Piece[] {
  const isBar = ({ name, text }: Piece) => name === 'mi' && text === '|'
  const first = pieces.findIndex(isBar)
  const next = pieces.findIndex((piece, index) => index > first + 1 && isBar(piece))
  if (first < 0 || next < 0) return pieces
  const group = { name: 'group', attributes: '', text: '', inside: pieces.slice(first, next + 1) }
  return [...pieces.slice(0, first), group, ...withBars(pieces.slice(next + 1))]
}

/** `markup` is what is seen, in MathML. */
export const aloud = (markup: string): string => say(piecesOf(markup))

const tidy = (words: string) =>
  words
    .replaceAll(/\s+/g, ' ')
    .replaceAll(/ (?=[,;:.])/g, '')
    .replaceAll(/([,;:.])[,;]/g, '$1')
    .replace(/[,;: ]+$/, '')
    .trim()

function say(inside: Piece[]): string {
  const pieces = withBars(flat(inside))
  const words: string[] = []
  let isIntegral = false
  for (let index = 0; index < pieces.length; index += 1) {
    const piece = pieces[index]!
    const next = pieces[index + 1]
    const { base, under, over } = partsOf(piece)
    const name = base.text
    const called = wordIn(functions, name)
    if (isIntegral && name === 'd' && next && isAtom(next)) words.push('diferencial de')
    else if (name === '→' && next && isNumber(partsOf(next).base)) words.push('tiende a')
    else if (called) words.push(sayFunction(name, called, under, over), next && !isSign(next) ? 'de' : '')
    else if (/^[∑∏∫∬∭∮⋃⋂]$/.test(name)) {
      isIntegral ||= /[∫∬∭∮]/.test(name)
      words.push(
        sign(name),
        under ? (over ? `desde ${under} hasta` : 'en') : '',
        over ?? under ?? '',
        next ? 'de' : '',
      )
    } else {
      words.push(sayOne(piece, next !== undefined))
      if (next?.name === 'group' && /^[fghFGHP]$/.test(name))
        words.push('de', sayInside(pieces[(index += 1)]!))
    }
  }
  return tidy(words.filter(Boolean).join(' '))
}

const wordIn = (words: Record<string, string>, name: string) =>
  Object.hasOwn(words, name) ? words[name] : undefined
/** A letter that is written in another way is still that letter. */
const sign = (text: string) => wordIn(signs, text) ?? text.normalize('NFKC')

const isAtom = ({ name }: Piece) => ['mi', 'mn', 'mtext'].includes(name)
const isSign = ({ name }: Piece) => name === 'mo'
const isNumber = ({ name, text }: Piece) => name === 'mn' || text === '∞'
/** It needs nothing to know where it ends. */
function isSimple(pieces: Piece[]): boolean {
  const all = flat(pieces)
  if (all.length === 2 && isSign(all[0]!)) return isAtom(all[1]!)
  return (
    all.length === 1 &&
    (all[0]!.inside.length === 0 || (/^msu[bp]$/.test(all[0]!.name) && isAtom(all[0]!.inside[0]!)))
  )
}

/** With what it has at its foot and over it, that can be written in three ways. */
function partsOf(piece: Piece): { base: Piece; under?: string; over?: string } {
  const [base, first, second] = piece.inside
  if (!base || !first) return { base: piece }
  const inner = flat([base])
  const only = inner.length === 1 && inner[0]!.inside.length === 0 ? inner[0]! : { ...base, text: '' }
  if (/^m(sub|under)$/.test(piece.name)) return { base: only, under: say([first]) }
  if (/^m(sup|over)$/.test(piece.name)) return { base: only, over: say([first]) }
  if (/^m(subsup|underover)$/.test(piece.name))
    return { base: only, under: say([first]), over: say([second!]) }
  return { base: piece }
}

function sayFunction(
  name: string,
  called: string,
  under: string | undefined,
  over: string | undefined,
): string {
  const place =
    name === 'lím' || name === 'lim'
      ? under?.replace(signs['→']!, 'tiende a').replace(/^/, 'cuando ')
      : under && (name === 'log' ? `en base ${under}` : `en ${under}`)
  return [called, over && raised(over), place].filter(Boolean).join(' ')
}

const raised = (over: string) =>
  over === '2' ? 'al cuadrado' : over === '3' ? 'al cubo' : `elevado a ${over}`

/** `isFollowed`: what has several parts needs something to say that it has ended. */
function sayOne(piece: Piece, isFollowed: boolean): string {
  const [first, second, third] = piece.inside
  const pause = (parts: Piece[]) => (isFollowed && !isSimple(parts) ? ',' : '')
  switch (piece.name) {
    case 'mtext':
      return sign(piece.text.trim())
    case 'group':
      return sayGroup(piece) + pause([piece])
    case 'mfrac':
      return sayFraction(piece, isFollowed)
    case 'msqrt':
      return `raíz cuadrada de ${say(piece.inside)}${pause(piece.inside)}`
    case 'mroot': {
      const index = say([second!])
      const root = index === '3' ? 'raíz cúbica' : `raíz de índice ${index}`
      return `${root} de ${say([first!])}${pause([first!])}`
    }
    case 'msub':
      return `${say([first!])} sub ${say([second!])}${pause([second!])}`
    case 'msup':
      return `${say([first!])} ${sayPower(second!)}${pause([second!])}`
    case 'msubsup':
      return `${say([first!])} sub ${say([second!])} ${sayPower(third!)}${pause([third!])}`
    case 'mover':
    case 'munder':
    case 'munderover': {
      const it = say([first!])
      const accent = accents[flat([second!])[0]?.text ?? '']
      if (accent && !third) return accent(it)
      const [under, over] = (piece.name === 'mover' ? [undefined, second] : [second, third]).map(
        (each) => each && say([each]),
      )
      return `${it}${over ? ` con ${over} encima` : ''}${under ? ` con ${under} debajo` : ''}`
    }
    case 'mtable':
      return rowsOf(piece, ' ').join('; ')
    default:
      return piece.inside.length > 0 ? say(piece.inside) : sign(piece.text)
  }
}

function sayPower(over: Piece): string {
  const [only, ...others] = flat([over])
  if (!only) return ''
  if (others.length === 0) {
    if (primes[only.text]) return primes[only.text]!
    if (/^[∘°]$/.test(only.text)) return signs['°']!
    if (isSign(only)) return sign(only.text)
  }
  return raised(say([over]))
}

function sayFraction({ attributes, inside: [above, below] }: Piece, isFollowed: boolean): string {
  const [one, other] = [say([above!]), say([below!])]
  if (attributes.includes('linethickness="0')) return `${one} sobre ${other}`
  // `d` over `dx`, with what is derived or without it, and with how many times.
  const [d, ...derived] = flat([above!])
  const [again, ...by] = flat([below!])
  const { base, over } = d ? partsOf(d) : {}
  if (base && /^[d∂]$/.test(base.text) && again?.text === base.text && by.length > 0) {
    const kind = base.text === 'd' ? 'derivada' : 'derivada parcial'
    const times = over ? `${over === '2' ? 'segunda' : over === '3' ? 'tercera' : over} ${kind}` : kind
    const to = by.map((each) => partsOf(each).base).filter(({ text }) => text !== base.text)
    return `${times}${derived.length > 0 ? ` de ${say(derived)}` : ''} respecto de ${say(to)}${derived.length > 0 ? '' : ' de'}`
  }
  return isSimple([above!]) && isSimple([below!])
    ? `${one} entre ${other}`
    : `fracción de numerador ${one} y denominador ${other}${isFollowed ? ',' : ''}`
}

const sayInside = ({ inside }: Piece) => say(inside.slice(1, -1))

function sayGroup(group: Piece): string {
  const [open, close] = [group.inside[0]!.text, group.inside.at(-1)!.text]
  const inside = flat(group.inside.slice(1, -1))
  const [only] = inside
  if (inside.length === 1 && only?.name === 'mtable') {
    const rows = rowsOf(only)
    if (open === '{') return `llave de ${rows.length} líneas: ${rows.join('; ')}`
    const kind = open === '|' ? 'determinante' : 'matriz'
    return `${kind} de ${rows.length} filas: ${rows.join('; ')}`
  }
  if (inside.length === 1 && only?.name === 'mfrac' && only.attributes.includes('linethickness="0'))
    return say(inside)
  if (open === '|') return `valor absoluto de ${say(inside)}`
  if (open === '‖') return `norma de ${say(inside)}`
  return `${sign(open)} ${say(inside)} ${sign(close)}`
}

const rowsOf = ({ inside }: Piece, between = ', ') =>
  inside.map((row) =>
    row.inside
      .map((cell) => say(cell.inside))
      .filter(Boolean)
      .join(between),
  )
