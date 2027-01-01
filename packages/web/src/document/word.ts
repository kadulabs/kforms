import { strFromU8, type Unzipped } from 'fflate'
import {
  circle,
  gapFor,
  inFont,
  type Line,
  lookSign,
  type Piece,
  plainText,
  room,
  roomForDate,
  square,
} from './line.ts'
import { type Numbering, readNumbering } from './numbering.ts'
import { type Element, elementsIn, find, readXml } from './xml.ts'

// Office Open XML: https://ecma-international.org/publications-and-standards/standards/ecma-376/

type Attributes = Record<string, string>

const valueOf = (element: Element | undefined) => element?.attributes['w:val']

/** `<w:b/>` is yes, and `<w:b w:val="0"/>` no. */
const isOn = (element: Element) => !['0', 'false', 'off', 'none'].includes(valueOf(element) ?? '')

interface Look {
  isBold?: boolean | undefined
  isItalic?: boolean | undefined
  size?: number | undefined
  heading?: number | undefined
  list?: string | undefined
  level?: number | undefined
  indent?: number | undefined
}

/** What each part of the file has, by the name of its relation. */
export function mainPartOf(files: Unzipped): string | undefined {
  const relations = files['_rels/.rels']
  const main =
    relations &&
    elementsIn(readXml(strFromU8(relations)))
      .flatMap(elementsIn)
      .find(({ attributes }) => attributes['Type']?.endsWith('/officeDocument'))
  const path = main?.attributes['Target']?.replace(/^\//, '')
  return path && files[path] ? path : undefined
}

/**
 * The lines and the tables of a document of Word, with what it numbers by itself. To keep the document, and not only to know what
 * it asks, its look is wanted too, and what each gap is called.
 */
export function readWord(files: Unzipped, main: string, { isToKeep = false } = {}): Piece[] {
  const folder = main.slice(0, main.lastIndexOf('/') + 1)
  const part = (name: string) => {
    const content = files[`${folder}${name}`]
    return content && elementsIn(readXml(strFromU8(content)))[0]
  }
  const styles = readStyles(part('styles.xml'))
  const numbering = readNumbering(part('numbering.xml'))
  const body = find(readXml(strFromU8(files[main]!)), 'w:document', 'w:body')
  return body ? readBlocks(body, { styles, numbering, isToKeep }) : []
}

interface Styles {
  of(id: string | undefined): Look
  usualSize: number
}

interface Context {
  styles: Styles
  numbering: Numbering
  isToKeep: boolean
}

function readStyles(root: Element | undefined): Styles {
  const all = root ? elementsIn(root).filter(({ name }) => name === 'w:style') : []
  const byId = new Map(all.map((style) => [style.attributes['w:styleId'], style]))
  const usual = all.find(
    ({ attributes }) => attributes['w:type'] === 'paragraph' && attributes['w:default'] === '1',
  )
  const looks = new Map<Element, Look>()
  const lookOf = (style: Element | undefined, depth = 0): Look => {
    if (!style || depth > 10) return {}
    const known = looks.get(style)
    if (known) return known
    const base = lookOf(byId.get(valueOf(find(style, 'w:basedOn'))), depth + 1)
    const own = {
      ...written(lookOfText(find(style, 'w:rPr'))),
      ...written(lookOfParagraph(find(style, 'w:pPr'))),
      ...written({ heading: headingOf(valueOf(find(style, 'w:name'))) }),
    }
    const look = { ...base, ...own }
    looks.set(style, look)
    return look
  }
  const size = lookOfText(find(root, 'w:docDefaults', 'w:rPrDefault', 'w:rPr')).size ?? 10
  return {
    of: (id) => lookOf(id === undefined ? usual : (byId.get(id) ?? usual)),
    usualSize: lookOf(usual).size ?? size,
  }
}

/** Its name is always in English inside the file. */
function headingOf(name = ''): number | undefined {
  if (/^title$/i.test(name)) return 0
  const level = /^heading (\d)$/i.exec(name)?.[1]
  return level ? Number(level) : undefined
}

/** Without what is not said. */
const written = (look: Look): Look =>
  Object.fromEntries(Object.entries(look).filter(([, value]) => value !== undefined))

function lookOfText(properties: Element | undefined): Look {
  const bold = find(properties, 'w:b')
  const italic = find(properties, 'w:i')
  const size = valueOf(find(properties, 'w:sz'))
  return {
    isBold: bold && isOn(bold),
    isItalic: italic && isOn(italic),
    size: size ? Number(size) / 2 : undefined,
  }
}

function lookOfParagraph(properties: Element | undefined): Look {
  const { attributes } = find(properties, 'w:ind') ?? { attributes: {} as Attributes }
  const left = attributes['w:left'] ?? attributes['w:start']
  const level = valueOf(find(properties, 'w:numPr', 'w:ilvl'))
  const outline = valueOf(find(properties, 'w:outlineLvl'))
  return {
    list: valueOf(find(properties, 'w:numPr', 'w:numId')),
    level: level ? Number(level) : undefined,
    indent: left ? Number(left) / 20 : undefined,
    heading: outline && Number(outline) < 9 ? Number(outline) + 1 : undefined,
  }
}

/** Elements that only wrap others. What is deleted, in `w:del`, is not here. */
const wrappers = new Set(['w:sdt', 'w:sdtContent', 'w:ins', 'w:smartTag', 'w:customXml', 'w:hyperlink'])

function readBlocks(parent: Element, context: Context): Piece[] {
  return elementsIn(parent).flatMap((element): Piece[] => {
    if (element.name === 'w:p') return readParagraph(element, context)
    if (element.name === 'w:tbl') return [readTable(element, context)]
    if (element.name === 'w:sdt') return readControl(element, context)
    return wrappers.has(element.name) ? readBlocks(element, context) : []
  })
}

function readTable(table: Element, context: Context): Piece {
  const rows = unwrapped(table, 'w:tr').map((row) =>
    unwrapped(row, 'w:tc').map((cell) =>
      readBlocks(cell, context).flatMap((piece) => ('rows' in piece ? piece.rows.flat(2) : [piece])),
    ),
  )
  return { rows }
}

const unwrapped = (parent: Element, name: string): Element[] =>
  elementsIn(parent).flatMap((child) =>
    child.name === name ? [child] : wrappers.has(child.name) ? unwrapped(child, name) : [],
  )

/** A control that takes a whole paragraph: a list, a day or a place to write. */
function readControl(control: Element, context: Context): Piece[] {
  const content = find(control, 'w:sdtContent')
  const field = fieldOf(find(control, 'w:sdtPr'), context)
  if (!content) return []
  const hasParagraphs = elementsIn(content).some(({ name }) => name === 'w:p')
  if (!field || !hasParagraphs) return readBlocks(content, context)
  return linesOf(field.text, {}, field.options)
}

interface Field {
  text: string
  /** What can be chosen in it. */
  options?: string[]
}

/** What is asked for in a control. Nothing if it only wraps a text. */
function fieldOf(properties: Element | undefined, { isToKeep }: Context): Field | undefined {
  if (!properties) return undefined
  const list = find(properties, 'w:dropDownList') ?? find(properties, 'w:comboBox')
  const isToWrite = list ?? find(properties, 'w:date') ?? find(properties, 'w:showingPlcHdr')
  if (isToKeep && isToWrite) return { text: gapFor(valueOf(find(properties, 'w:alias'))) }
  if (list) {
    const options = elementsIn(list)
      .filter(({ attributes }) => attributes['w:value'])
      .map(({ attributes }) => attributes['w:displayText'] ?? attributes['w:value']!)
    return { text: options.length > 0 ? '' : room, options }
  }
  if (find(properties, 'w:date')) return { text: roomForDate }
  if (find(properties, 'w14:checkbox') ?? find(properties, 'w15:checkbox')) return { text: square }
  // What is seen until somebody writes in it, such as «Click here».
  return find(properties, 'w:showingPlcHdr') ? { text: room } : undefined
}

/** A field of the forms of Word before 2007. */
function oldFieldOf(data: Element, { isToKeep }: Context): Field {
  if (find(data, 'w:checkBox')) return { text: square }
  if (isToKeep) return { text: room }
  const list = find(data, 'w:ddList')
  const options = list
    ? elementsIn(list)
        .filter(({ name }) => name === 'w:listEntry')
        .map((entry) => valueOf(entry) ?? '')
    : []
  if (options.length > 0) return { text: '', options }
  return { text: valueOf(find(data, 'w:textInput', 'w:type')) === 'date' ? roomForDate : room }
}

function readParagraph(paragraph: Element, context: Context): Piece[] {
  const { styles, numbering } = context
  const properties = find(paragraph, 'w:pPr')
  const style = styles.of(valueOf(find(properties, 'w:pStyle')))
  const look = { ...style, ...written(lookOfParagraph(properties)) }
  const { text, options, isStrong, boxes } = readText(paragraph, look, context)
  // `0` takes a paragraph out of the list of its style.
  const isListed = look.list !== undefined && look.list !== '0' && text.trim() !== ''
  const place = isListed ? numbering.next(look.list!, look.level ?? 0) : undefined
  const line = {
    indent: look.indent ?? place?.indent ?? 0,
    ...(look.heading !== undefined && { heading: look.heading }),
    ...(isStrong && { isStrong }),
  }
  return [...linesOf(place?.mark ? `${place.mark} ${text}` : text, line, options), ...boxes]
}

/** A line for each one that is seen. The options of a list go after what asks for them. */
function linesOf(text: string, line: Omit<Line, 'text'>, options: string[] = []): Line[] {
  const lines = text.split('\n').map((each) => ({ ...line, text: plainText(each) }))
  const hasOnlyOptions = options.length > 0 && text.trim() === ''
  return [
    ...(hasOnlyOptions ? [] : lines),
    ...options.map((option) => ({ text: `${circle} ${plainText(option)}`, indent: line.indent ?? 0 })),
  ]
}

/** The tabs that leave a line of dots or of dashes behind are room to write. */
const leaderOf = (properties: Element | undefined) => {
  const tabs = find(properties, 'w:tabs')
  return (
    !!tabs &&
    elementsIn(tabs).some(({ attributes }) =>
      ['underscore', 'dot', 'hyphen', 'heavy', 'middleDot'].includes(attributes['w:leader'] ?? ''),
    )
  )
}

interface Written {
  text: string
  /** What can be chosen in its lists. */
  options: string[]
  isStrong: boolean
  /** What is in a box of text, that is beside the paragraph. */
  boxes: Piece[]
}

/** The text of a paragraph, that is in many pieces: each one has its look. */
function readText(paragraph: Element, look: Look, context: Context): Written {
  const hasLeader = leaderOf(find(paragraph, 'w:pPr'))
  const options: string[] = []
  const boxes: Piece[] = []
  let [text, letters, strong] = ['', 0, 0]
  /** Where in a field it is. What the ones of a form show is not a text of the document. */
  let field: 'code' | 'result' | undefined
  let isOfForm = false
  let code = ''

  const add = (found: Field) => {
    text += ` ${found.text} `
    options.push(...(found.options ?? []))
  }

  const readField = (mark: Element) => {
    const type = mark.attributes['w:fldCharType']
    // To put what there is in a spreadsheet, its name is enough: the result is only the one of somebody.
    if (type !== 'begin' && field === 'code' && context.isToKeep && !isOfForm) {
      const name = mergedName(code)
      isOfForm = name !== undefined
      if (name !== undefined) text += gapFor(name)
    }
    field = type === 'begin' ? 'code' : type === 'separate' ? 'result' : undefined
    if (type !== 'begin') return
    code = ''
    const data = find(mark, 'w:ffData')
    isOfForm = !!data
    if (data) add(oldFieldOf(data, context))
  }

  const readBoxes = (parent: Element) => {
    for (const child of elementsIn(parent)) {
      if (child.name !== 'w:txbxContent') {
        readBoxes(child)
        continue
      }
      const pieces = readBlocks(child, context)
      const isBlank = pieces.every((piece) => 'text' in piece && piece.text === '')
      boxes.push(...(isBlank ? [{ text: room }] : pieces))
    }
  }

  const readPiece = (piece: Element, { isStrong, isUnderlined, font }: ReturnType<typeof lookOfRun>) => {
    if (piece.name === 'w:fldChar') readField(piece)
    else if (piece.name === 'w:instrText') code += piece.children.join('')
    // Its boxes are twice, the second time for the old versions.
    else if (piece.name === 'mc:AlternateContent') readBoxes(find(piece, 'mc:Choice') ?? piece)
    else if (['w:drawing', 'w:pict', 'w:object'].includes(piece.name)) readBoxes(piece)
    else if (field === 'code' || (field === 'result' && isOfForm)) return
    else if (piece.name === 'w:t') {
      const own = piece.children.join('')
      const count = own.match(/[\p{L}\d]/gu)?.length ?? 0
      letters += count
      if (isStrong) strong += count
      text += isUnderlined && own.length > 2 && own.trim() === '' ? room : inFont(own, font)
    } else if (piece.name === 'w:tab') text += isUnderlined || hasLeader ? room : '\t'
    else if (piece.name === 'w:br' || piece.name === 'w:cr') text += '\n'
    else if (piece.name === 'w:noBreakHyphen') text += '-'
    else if (piece.name === 'w:sym') {
      const sign = Number.parseInt(piece.attributes['w:char'] ?? '', 16)
      if (sign > 0) text += inFont(String.fromCodePoint(sign), piece.attributes['w:font'])
    }
  }

  const read = (parent: Element) => {
    for (const child of elementsIn(parent)) {
      if (child.name === 'w:r') {
        const run = lookOfRun(find(child, 'w:rPr'), look, context.styles)
        if (run.isHidden) continue
        if (context.isToKeep) text += lookSign(run)
        for (const piece of elementsIn(child)) readPiece(piece, run)
      } else if (child.name === 'w:sdt') {
        const found = fieldOf(find(child, 'w:sdtPr'), context)
        if (found) add(found)
        else read(child)
      } else if (context.isToKeep && mergedName(child.attributes['w:instr'])) {
        text += gapFor(mergedName(child.attributes['w:instr']))
      } else if (wrappers.has(child.name) || child.name === 'w:fldSimple') read(child)
    }
  }
  read(paragraph)
  return { text, options, isStrong: letters > 0 && strong === letters, boxes }
}

/** What a column of a spreadsheet is called, in a letter that is written for each one of its rows. */
const mergedName = (code = ''): string | undefined =>
  /^\s*MERGEFIELD\s+(?:"([^"]+)"|([^\s\\]+))/i.exec(code)?.slice(1).find(Boolean)

function lookOfRun(properties: Element | undefined, look: Look, styles: Styles) {
  const style = valueOf(find(properties, 'w:rStyle'))
  const {
    isBold,
    isItalic,
    size = 0,
  } = {
    ...look,
    ...(style && written(styles.of(style))),
    ...written(lookOfText(properties)),
  }
  const line = find(properties, 'w:u')
  const hidden = find(properties, 'w:vanish')
  return {
    isStrong: isBold || size > styles.usualSize + 1,
    isBold,
    isItalic,
    isUnderlined: !!line && isOn(line),
    isHidden: !!hidden && isOn(hidden),
    font: find(properties, 'w:rFonts')?.attributes['w:ascii'],
  }
}
