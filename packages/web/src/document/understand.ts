import type { Guess, Part, Scale, Understood } from './guess.ts'
import { decide } from './kinds.ts'
import { circle, type Line, type Piece, room, roomForDate } from './line.ts'
import { isRoman, type Mark, splitLettered, splitMarked, takeMark } from './marks.ts'
import { scaleIn, scaleOfLine } from './scales.ts'
import { type Grid, gridOf, linesOf } from './tables.ts'
import {
  aboutRequired,
  aForm,
  aPart,
  bare,
  no,
  orders,
  other,
  required,
  several,
  single,
  statement,
  usualName,
  yes,
} from './words.ts'

// What are the questions of a document, and what is each one like. It is never sure: what is not clear is said, and a person decides.
//
// A line is a question if it ends in «?», if it has a number, or if after it there is room to write or something to mark. Its options are the
// lines after it. What is left is a title or something to read.

/** A question as it is found, before deciding its kind. */
export interface Found {
  label: string
  /** What is said under it. */
  hints: string[]
  /** As they are written, with their room. */
  options: string[]
  /** What its options have before. Nothing if they are only lines. */
  mark?: Mark['kind']
  /** How many places to write it has. */
  rooms: number
  hasRoomForDate: boolean
  scale?: Scale
  grid?: Grid
  isRequired: boolean
  /** It has a question mark or a number: if not, it could be a title. */
  isClear: boolean
  /** Its options were alone, with nothing that asked for them. */
  isAlone?: boolean
}

/** A line, and what is known of it by itself. */
interface Read {
  /** Without its mark, without the room to write and without what says that it is required. */
  text: string
  mark?: Mark
  indent: number
  heading?: number
  isStrong: boolean
  rooms: number
  hasRoomForDate: boolean
  isRequired: boolean
  asks: boolean
  /** The numbers of a scale, if it has nothing else. */
  scale?: Scale
  /** A table with answers above and sentences at the left, that takes the place of a line. */
  grid?: Grid
  /** The parts of the line, if they are far from each other. */
  cells: string[]
  /** It is neither a title nor a question, whatever it looks like. */
  isSaid?: boolean
}

const nothing: Read = {
  text: '',
  indent: 0,
  isStrong: false,
  rooms: 0,
  hasRoomForDate: false,
  isRequired: false,
  asks: false,
  cells: [],
}

export function understand(pieces: readonly Piece[], name: string): Understood {
  const items = read(pieces)
  const { title, rest } = takeTitle(items)
  const parts = walk(rest)
  const [first] = parts
  // What goes before the first question, if it is not under a title, is about the whole form.
  const isIntroduction = first?.title === '' && first.guesses[0]?.kind === 'note'
  const introduction = isIntroduction ? first.guesses.shift() : undefined
  return {
    title: title || titleFrom(name),
    ...(introduction && { description: introduction.label }),
    parts: parts.filter(({ guesses, title: own }) => guesses.length > 0 || own),
  }
}

/** `comedor_v2.docx` is «Comedor v2». */
export const titleFrom = (name: string) => {
  const words = name
    .replace(/\.[^.]*$/, '')
    .replaceAll(/[-_\s]+/g, ' ')
    .trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

// ------------------------------------------------------------------ Each line by itself

const isBlank = ({ text, rooms, scale, grid }: Read) => text === '' && rooms === 0 && !scale && !grid
/** Only a place to write. */
const isRoom = ({ text, rooms, mark }: Read) => text === '' && rooms > 0 && !mark

function read(pieces: readonly Piece[]): Read[] {
  const lines = pieces.flatMap((piece): Line | Grid | Line[] =>
    'rows' in piece ? (gridOf(piece) ?? linesOf(piece)) : piece,
  )
  return joinRated(
    joinBroken(lines).flatMap((line) =>
      'text' in line
        ? isAboutPaper(line.text)
          ? nothing
          : splitLine(line).map(readLine)
        : { ...nothing, grid: line },
    ),
  )
}

/** `Heating 1 2 3 4 5`, and under it, others with the same numbers: they are a table without its first line. */
function joinRated(lines: Read[]): Read[] {
  const joined: Read[] = []
  for (let at = 0; at < lines.length;) {
    const { scale } = lines[at]!
    const isSame = ({ scale: own, text }: Read) =>
      !!own && own.min === scale!.min && own.max === scale!.max && !own.high && /\p{L}/u.test(text)
    const end = scale ? lines.findIndex((line, index) => index >= at && !isSame(line)) : at
    const rated = lines.slice(at, end === -1 ? undefined : end)
    if (rated.length > 1) {
      const columns = Array.from(
        { length: scale!.max - scale!.min + 1 },
        (_, index) => `${scale!.min + index}`,
      )
      joined.push({ ...nothing, grid: { rows: rated.map(({ text }) => withoutScale(text)), columns } })
      at += rated.length
    } else {
      joined.push(lines[at]!)
      at += 1
    }
  }
  return joined
}

const withoutScale = (text: string) => text.replace(/[\s\d☐○|.-]*$/u, '').trim()

/** A question that goes on in the next line: it has begun, and it has not finished. */
function joinBroken(lines: (Line | Grid)[]): (Line | Grid)[] {
  const joined: (Line | Grid)[] = []
  for (const line of lines) {
    const last = joined.at(-1)
    const goesOn =
      last &&
      'text' in last &&
      'text' in line &&
      last.text.lastIndexOf('¿') > last.text.lastIndexOf('?') &&
      line.text.includes('?') &&
      !line.text.startsWith('¿')
    if (goesOn) joined[joined.length - 1] = { ...last, text: `${last.text} ${line.text}` }
    else joined.push(line)
  }
  return joined
}

/** A line can have a question and its options, or several places to write, each one with its name. */
function splitLine(line: Line): Line[] {
  const { isStrong: _, heading: __, ...plain } = line
  const [first, ...others] = splitMarked(line.text)
    .flatMap(splitLettered)
    .flatMap(splitNames)
    .flatMap(splitListed)
    .flatMap(splitRooms)
  if (first === undefined) return [line]
  return [{ ...line, text: first }, ...others.map((text) => ({ ...plain, text }))]
}

/** `First name    Surname`, over the room of each one. */
function splitNames(text: string): string[] {
  const parts = text.split('\t')
  return parts.length > 1 && parts.every((part) => usualName.test(bare(part))) ? parts : [text]
}

const isShort = (text: string) => text.length > 0 && text.length <= 40

/** After a question, `Morning / Afternoon`, or what is far from each other in the line. */
function splitListed(text: string): string[] {
  if (scaleOfLine(text)) return [text]
  const [, asked = '', listed = text] = /^(.*[?:]\)?\*?)\s*(.*)$/s.exec(text) ?? []
  const byTab = listed.split('\t').map((each) => each.trim())
  const parts = byTab.length > 1 ? byTab : listed.split(/\s*\/\s*/)
  const isList =
    parts.length > 1 &&
    (asked !== '' || byTab.length > 2 || parts.every(isYesOrNo)) &&
    parts.every(
      (part) =>
        isShort(part) &&
        (byTab.length > 1 ? /[\p{L}\d]/u : /\p{L}/u).test(part) &&
        !part.includes(room) &&
        !/[?:]$/.test(part),
    )
  const isDate = /^[(\s]*[dD]{1,2}\s*\/\s*[mM]{1,2}/.test(listed)
  if (!isList || isDate) return [text]
  return [asked, ...parts].filter(Boolean).map((part, at) => (at === 0 && asked ? part : `${circle} ${part}`))
}

const isYesOrNo = (text: string) => yes.test(bareWord(text)) || no.test(bareWord(text))
const bareWord = (text: string) => bare(text).replaceAll(/[^\p{L}]/gu, '')

/** `Name ____ Surname ____` are two questions. */
function splitRooms(text: string): string[] {
  const parts = text.split(new RegExp(`(?<=${room})(?!/)\\s*(?=[^\\s.,;:)?]*\\p{L}[^?]*${room})`, 'u'))
  return parts.length > 1 ? parts.map((part) => part.replace(/^[\s.,;]+/, '')) : [text]
}

const legend = /\s*\(?\*\)?\s*$|^\s*\(?\*\)?\s*/g

function readLine({ text: written, indent = 0, heading, isStrong = false }: Line): Read {
  const { mark, rest: all } = takeMark(written)
  // `Age: ____ years`
  const rest = all.replace(
    new RegExp(`^([^?]+?):?\\s*${room}\\s*(\\p{L}[^?:_]{0,20})$`, 'u'),
    `$1 ($2) ${room}`,
  )
  const rooms = rest.split(room).length - 1
  const hasRoomForDate =
    rest.includes(roomForDate) || /\(?\bd{1,2}\s*[/-]\s*m{1,2}\s*[/-]\s*[ay]{2,4}\b/i.test(rest)
  const withoutRoom = rest
    .replaceAll(roomForDate, ' ')
    .replaceAll(room, ' ')
    .replaceAll('\t', ' ')
    .replaceAll(/ {2,}/g, ' ')
    .trim()
  const plain = bare(withoutRoom)
  const isRequired =
    /\*\)?\s*$|^\(?\*|\*\s*:$/.test(withoutRoom) || (required.test(plain) && plain.length > 14)
  const text = isRequired
    ? withoutRoom
        .replaceAll(legend, '')
        .replace(/\*(?=\s*:$)/, '')
        .replace(/\s*\((?:pregunta |campo |respuesta )?(?:obligatori[oa]s?|required)\)/i, '')
        .trim()
    : withoutRoom
  const scale = scaleOfLine(rest)
  return {
    text: text.replace(/^[.,;:]+$/, ''),
    ...(mark && { mark }),
    indent,
    ...(heading !== undefined && { heading }),
    isStrong,
    rooms: hasRoomForDate ? Math.max(1, rooms) : rooms,
    hasRoomForDate,
    isRequired,
    asks: asksSomething(text, !!mark),
    cells: rest.split('\t').filter((cell) => cell.trim()),
    ...(scale && { scale }),
  }
}

/** What the marks mean, and the place and the day in which it is signed: here nobody needs them. */
const isAboutPaper = (text: string) =>
  text.length < 120 &&
  ((aboutRequired.test(bare(text)) && !text.includes('?')) ||
    /^en [^a-z]*,?\s*a (?:dia )?[\s_]+de\b/.test(bare(text)))

/** It ends in «?», or almost: after it there can be how to answer it, but not another sentence. */
function asksSomething(written: string, isListed: boolean): boolean {
  const text = written.replaceAll(/\bhttps?:\S+/g, '')
  if (!text.includes('?')) return false
  if (/\?\s*(?:\([^)]*\)\s*)?[.:]?$/.test(text)) return true
  // «Do you have any doubt? Write to us.» only says something.
  const after = text.slice(text.lastIndexOf('?') + 1).trim()
  const plain = bare(after)
  const isHow = several.test(plain) || single.test(plain) || orders.test(plain) || !!scaleIn(after)
  return (text.startsWith('¿') || isListed) && (isHow || !after.endsWith('.'))
}

// ------------------------------------------------------------------ The title

const longestTitle = 150

function takeTitle(items: Read[]): { title: string; rest: Read[] } {
  const starts = items.findIndex((item) => !isBlank(item))
  // What is above everything can also have the name of the university, or of the unit.
  const above: Read[] = []
  for (const [at, item] of items.entries()) {
    if (at < starts || isBlank(item)) continue
    if (!canBeTitle(item, nextOf(items, at))) break
    above.push(item)
  }
  const marked = above.find(({ heading }) => heading === 0)
  const looks = above.filter((item) => item.heading !== undefined || item.isStrong || isInCapitals(item.text))
  const names = ({ text }: Read) => aForm.test(bare(text))
  // Without anything that makes it look like one, a long line is a sentence.
  const named = looks.find(names) ?? above.find((item) => names(item) && item.text.length <= 80)
  const [first] = above
  const found = marked ?? named ?? (looks[0] === first ? first : undefined) ?? first
  if (!found) return { title: '', rest: items }
  // If all the titles are alike and there is nothing between this one and its questions, it is the one of a part.
  const next = nextOf(items, items.indexOf(found))
  const isPart =
    found.heading !== undefined &&
    found.heading > 0 &&
    !aForm.test(bare(found.text)) &&
    isQuestionLike(next) &&
    items.some((item) => item !== found && item.heading === found.heading)
  if (isPart) return { title: '', rest: items }
  // The others are said, and nothing is under them.
  const others = new Set(above.slice(0, above.indexOf(found)))
  return {
    title: found.text,
    rest: items
      .filter((item) => item !== found)
      .map((item) => (others.has(item) ? { ...nothing, text: item.text, isSaid: true } : item)),
  }
}

const canBeTitle = (item: Read, next: Read | undefined) =>
  item.text.length <= longestTitle &&
  item.text !== '' &&
  !item.asks &&
  item.rooms === 0 &&
  !item.mark &&
  !item.scale &&
  !/[.:;,]$/.test(item.text) &&
  !item.grid &&
  !aPart.test(bare(item.text)) &&
  !(next && (isRoom(next) || isMarked(next)))

const isInCapitals = (text: string) => (text.match(/\p{Lu}/gu)?.length ?? 0) >= 4 && !/\p{Ll}/u.test(text)

const isMarked = ({ mark, asks }: Read) => !!mark && mark.kind !== 'number' && mark.kind !== 'bullet' && !asks
const isQuestionLike = (item: Read | undefined) =>
  !!item && (!!item.grid || item.asks || item.mark?.kind === 'number' || item.rooms > 0)

/** The next one that says something. */
const nextOf = (items: Read[], at: number): Read | undefined =>
  items.slice(at + 1).find((item) => !isBlank(item))

// ------------------------------------------------------------------ The questions

/** The question that is being read, and where it was. */
interface Open {
  found: Found
  line: Read
  /** Lines without a mark, that can be its options. */
  loose: string[]
  /** There was a blank line before them. */
  areApart: boolean
  /** The blank lines after the last thing that it has. */
  gaps: number
}

function walk(items: Read[]): Part[] {
  const parts: Part[] = [{ title: '', guesses: [] }]
  let open: Open | undefined
  /** The number of the last question that had one. */
  let last: Mark | undefined
  /** The one that is being written, to go on with it. */
  let note: { guess: Guess; gaps: number } | undefined

  const add = (guess: Guess) => parts.at(-1)!.guesses.push(guess)
  const close = () => {
    if (!open) return
    const { found, loose, areApart } = open
    // If many of them go on with the one before, they are not options: they are a sentence.
    const continued = /^\p{Lu}/u.test(loose[0] ?? '')
      ? loose.filter((each) => /^\p{Ll}/u.test(each)).length
      : 0
    const isSentence = continued > loose.length * 0.3
    if (isSentence) found.hints.push(loose.join(' '))
    else if (loose.length > 1) found.options.push(...(continued > 0 ? joinContinued(loose) : loose))
    else if (!areApart) found.hints.push(...loose)
    for (const guess of decide(found)) add(guess)
    open = undefined
    // Only one is not an option. If it is near, it says how to answer, and if not, it goes after the question.
    if (loose.length === 1 && areApart && !isSentence) say(loose[0]!)
  }
  const begin = (line: Read, more: Partial<Found> = {}) => {
    close()
    note = undefined
    const rated = isRated(line) ? { min: line.scale!.min, max: line.scale!.max } : undefined
    const scale = rated ?? line.scale ?? scaleIn(line.text)
    const found: Found = {
      label: rated ? withoutScale(line.text) : line.text,
      hints: [],
      options: [],
      rooms: line.rooms,
      hasRoomForDate: line.hasRoomForDate,
      ...(scale && { scale }),
      isRequired: line.isRequired,
      isClear:
        line.asks ||
        line.mark?.kind === 'number' ||
        line.text.endsWith(':') ||
        (line.rooms > 0 && isName(line)),
      ...more,
    }
    open = { found, line, loose: [], areApart: false, gaps: 0 }
  }
  const say = (text: string) => {
    close()
    if (note) note.guess.label += `${note.gaps > 0 ? '\n\n' : '\n'}${text}`
    else {
      note = { guess: { kind: 'note', label: text }, gaps: 0 }
      add(note.guess)
    }
    note.gaps = 0
  }

  for (const [at, item] of items.entries()) {
    const next = nextOf(items, at)
    const { grid } = item
    if (grid) {
      if (open && open.found.options.length + open.loose.length + open.found.rooms === 0)
        open.found.grid = grid
      else {
        // What is said before a table is what is asked in it.
        const before =
          note && parts.at(-1)!.guesses.at(-1) === note.guess ? parts.at(-1)!.guesses.pop() : undefined
        begin(nothing, { label: grid.title ?? before?.label ?? '', grid, isClear: true })
        if (grid.title && before) parts.at(-1)!.guesses.push(before)
      }
      close()
      continue
    }
    if (isBlank(item)) {
      if (open) open.gaps += 1
      if (note) note.gaps += 1
      continue
    }
    if (open && belongsTo(open, item, next)) {
      open.gaps = 0
      continue
    }
    if (isRoom(item) || (item.scale && !/\p{L}/u.test(item.text))) continue
    const follows = !!last && item.mark?.style === last.style && item.mark.value === last.value + 1
    if (isTitle(item, next, open) && (!follows || isInCapitals(item.text))) {
      close()
      note = undefined
      parts.push({ title: withoutNumber(item.text), guesses: [] })
    } else if (isQuestion(item, next)) {
      begin(item)
      if (item.mark?.kind === 'number') last = item.mark
    } else if (item.mark?.kind === 'square' || item.mark?.kind === 'circle') {
      // What was said just before is what is asked.
      const { guesses, title } = parts.at(-1)!
      const lines = note?.guess.label.split('\n') ?? []
      const label = lines.at(-1) ?? (guesses.length === 0 ? title : '')
      if (note) {
        note.guess.label = lines.slice(0, -1).join('\n').trim()
        if (!note.guess.label) guesses.pop()
      }
      begin(item, { label, options: [withRoom(item)], mark: item.mark.kind, isAlone: true, rooms: 0 })
    } else if (/[\p{L}\d]/u.test(item.text))
      say(item.mark ? `${item.mark.kind === 'bullet' ? '•' : ''} ${item.text}`.trim() : item.text)
  }
  close()
  return parts
}

const joinContinued = (lines: string[]) =>
  lines.reduce<string[]>(
    (joined, line) =>
      /^\p{Ll}/u.test(line) ? [...joined.slice(0, -1), `${joined.at(-1)} ${line}`] : [...joined, line],
    [],
  )

const isGoodbye = /^[^a-z]*(?:muchas |moltes )?(?:gracias|gracies|grazas|thank|eskerrik)/

const withoutNumber = (text: string) => text.replace(/^(?:\d{1,2}|[IVX]{1,4})\s?[.)-]+\s*(?=\S)/, '')

/** Whether the line is of the question that is open. If it is, it takes it. */
function belongsTo(open: Open, item: Read, next: Read | undefined): boolean {
  const { found, line, loose, gaps } = open
  const has = found.options.length + loose.length
  if (isRoom(item)) {
    if (has > 0) return true
    found.rooms += item.rooms
    found.hasRoomForDate ||= item.hasRoomForDate
    return true
  }
  if (item.heading !== undefined) return false
  if (item.scale && has === 0 && !isRated(item)) {
    found.scale = item.scale
    return true
  }
  if (item.asks) return false
  if (item.mark && isNextOption(open, item)) {
    // What was above the options was not one of them.
    found.hints.push(...loose.splice(0))
    found.options.push(withRoom(item))
    found.mark = item.mark.kind
    return true
  }
  if (item.mark) return false
  const plain = bare(item.text)
  if (
    has === 0 &&
    item.text.length < 200 &&
    (several.test(plain) || single.test(plain) || scaleIn(item.text))
  ) {
    found.hints.push(item.text)
    const scale = scaleIn(item.text)
    if (scale) found.scale = scale
    return true
  }
  if (found.mark === undefined && has > 0 && other.test(plain)) {
    loose.push(withRoom(item))
    return true
  }
  if (isQuestion(item, next)) return false
  if (item.isStrong && !line.isStrong) return false
  if (isInCapitals(item.text) && !isInCapitals(line.text)) return false
  if (found.rooms > 0 || found.options.length > 0) return false
  const isSentence = /[.;:]$/.test(item.text) || item.text.length > 100
  if (!isSentence && !isGoodbye.test(plain) && gaps <= (loose.length > 0 ? 0 : 1)) {
    open.areApart ||= gaps > 0
    // In two columns, there are two in each line.
    loose.push(...(item.cells.length > 1 ? item.cells : [item.text]))
    return true
  }
  // Just after it, before anything else, is how to answer it.
  if (gaps > 0 || loose.length > 0 || item.text.length > 300) return false
  found.hints.push(item.text)
  return true
}

/** `Heating 1 2 3 4 5`: before the numbers there is what is rated, and not what the first one means. */
const isRated = ({ scale }: Read) => !!scale?.low && !scale.high

/** Whether something begins in this line, by what goes after it. */
const startsSomething = (item: Read, next: Read | undefined) =>
  !!next &&
  item.text !== '' &&
  (isRoom(next) || (isMarked(next) && next.mark!.value <= 1) || (!!next.scale && !isRated(next)))

/** In the same list as the others, or beginning another one. */
function isNextOption({ found: { options, mark }, line }: Open, item: Read): boolean {
  const { kind, value, style } = item.mark!
  if (mark !== undefined && mark !== kind) return false
  if (kind !== 'number' && kind !== 'letter') return true
  if (value !== options.length + 1) return false
  if (!line.mark || options.length > 0) return true
  // The number after the one of the question is of another question.
  return line.mark.style !== style || item.indent > line.indent + 10 || value !== line.mark.value + 1
}

function isTitle(item: Read, next: Read | undefined, open: Open | undefined): boolean {
  const { text, mark, heading, isStrong, asks, rooms, isSaid } = item
  if (isSaid || asks || rooms > 0 || !/\p{L}{2}/u.test(text) || text.length > longestTitle || isName(item))
    return false
  if (next && (isRoom(next) || isMarked(next) || (next.scale && !isRated(next)))) return false
  if (heading !== undefined) return true
  if (/[.,;:]$/.test(text) && !isInCapitals(text)) return false
  if (aPart.test(bare(text)) || isRoman(text) || (!mark && isInCapitals(text))) return true
  if (!mark) return isStrong && !open?.line.isStrong
  if (mark.kind !== 'number' && mark.kind !== 'letter') return false
  if (!next) return false
  if (isInCapitals(text)) return true
  // `2. The canteen` is a title if what goes after it is another question, and not the third one.
  const goesOn = next.mark?.style === mark.style && next.mark.value === mark.value + 1
  // A table that does not say what is asked in it takes it from here.
  if (next.grid && !next.grid.title) return false
  return !goesOn && isQuestionLike(next) && !scaleIn(text)
}

/** Such as «Surname», without anything else. */
const isName = ({ text, mark }: Read) =>
  !mark && text.length <= 60 && !/[.]$/.test(text) && usualName.test(bare(text))

function isQuestion(item: Read, next: Read | undefined): boolean {
  const { text, mark, asks, rooms, isSaid } = item
  if (isSaid) return false
  if (asks || (mark?.kind === 'number' && text !== '')) return true
  if (!/\p{L}/u.test(text)) return false
  if (rooms > 0) return mark?.kind !== 'square' && mark?.kind !== 'circle'
  if (mark?.kind === 'square' || mark?.kind === 'circle') return false
  if (startsSomething(item, next) || isName(item) || isRated(item)) return true
  if (orders.test(bare(text)) && text.length <= 200 && (!text.endsWith('.') || scaleIn(text))) return true
  // «Bring this:» and some bullets is not a question, and «Campus:» is.
  return (
    text.endsWith(':') &&
    !statement.test(bare(text)) &&
    text.length <= (next?.mark?.kind === 'bullet' ? 40 : 80)
  )
}

const withRoom = ({ text, rooms }: Read) => (rooms > 0 ? `${text} ${room}` : text)
