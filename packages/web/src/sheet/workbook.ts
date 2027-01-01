import type { SheetCell } from '@kaduforms/core'
import { strFromU8, type Unzipped } from 'fflate'
import { mainPartOf } from '../document/word.ts'
import { type Element, elementsIn, isElement, readXml } from '../document/xml.ts'

// What somebody has written in a spreadsheet, and nothing of how it looks. Office Open XML:
// https://ecma-international.org/publications-and-standards/standards/ecma-376/

export interface SheetRow {
  /** The number that it has in the spreadsheet, to find it there. */
  line: number
  /** By column, from 0. The blank ones are not here. */
  cells: Map<number, SheetCell>
}

/** Some programs write all the names as `x:row`. */
const nameOf = (element: Element) => element.name.replace(/^.*:/, '')
const childrenOf = (element: Element | undefined, name: string) =>
  element ? elementsIn(element).filter((child) => nameOf(child) === name) : []

/** What there is inside each element with this name, one by one: all together would take too much memory. */
function* eachOf(xml: string, name: string): Generator<Element> {
  for (const [whole] of xml.matchAll(
    new RegExp(`<((?:\\w+:)?${name})\\b(?:[^>]*/>|[^>]*>.*?</\\1\\s*>)`, 'gs'),
  ))
    yield elementsIn(readXml(whole))[0]!
}

/** The sheets, in their order. The rows of each one are only read if somebody asks for them. Nothing, if it is another kind of file. */
export function readWorkbook(files: Unzipped): (() => Generator<SheetRow>)[] | undefined {
  const main = mainPartOf(files)
  const book =
    main && elementsIn(readXml(strFromU8(files[main]!))).find((each) => nameOf(each) === 'workbook')
  if (!book) return undefined
  const folder = main.slice(0, main.lastIndexOf('/') + 1)
  const pathOf = (target: string) => (target.startsWith('/') ? target.slice(1) : `${folder}${target}`)
  const written = (path: string | undefined) => (path && files[path] ? strFromU8(files[path]) : '')
  const relations = [
    ...eachOf(written(`${folder}_rels/${main.slice(folder.length)}.rels`), 'Relationship'),
  ].map(({ attributes }) => attributes)
  const partOf = (kind: string) => {
    const target = relations.find(({ Type }) => Type?.endsWith(`/${kind}`))?.['Target']
    return written(target && pathOf(target))
  }
  const texts = [...eachOf(partOf('sharedStrings'), 'si')].map(textIn)
  const context = {
    texts,
    isMoment: momentsIn(partOf('styles')),
    // A few spreadsheets count the days from 1904.
    from: isOn(childrenOf(book, 'workbookPr')[0]?.attributes['date1904']) ? 1462 : 0,
  }
  return childrenOf(childrenOf(book, 'sheets')[0], 'sheet').map(({ attributes }) => {
    const id = Object.entries(attributes).find(([name]) => name.endsWith(':id'))?.[1]
    const target = relations.find(({ Id }) => Id === id)?.['Target']
    return () => readRows(written(target && pathOf(target)), context)
  })
}

const isOn = (value: string | undefined) => value === '1' || value === 'true'

interface Context {
  texts: string[]
  /** Whether a cell with this style shows a day or a time. */
  isMoment: (style: string | undefined) => boolean
  from: number
}

function* readRows(xml: string, context: Context): Generator<SheetRow> {
  let line = 0
  for (const row of eachOf(xml, 'row')) {
    line = Number(row.attributes['r'] ?? line + 1)
    const cells: SheetRow['cells'] = new Map()
    let column = -1
    for (const cell of childrenOf(row, 'c')) {
      column = cell.attributes['r'] ? columnOf(cell.attributes['r']) : column + 1
      const value = valueOf(cell, context)
      if (value !== undefined && value !== '') cells.set(column, value)
    }
    yield { line, cells }
  }
}

/** From `B2` to 1, and from `AA2` to 26. */
const columnOf = (place: string) =>
  [...place.replace(/\d+$/, '')].reduce((sum, letter) => sum * 26 + letter.codePointAt(0)! - 64, 0) - 1

function valueOf(cell: Element, { texts, isMoment, from }: Context): SheetCell | undefined {
  const { t: type, s: style } = cell.attributes
  if (type === 'inlineStr') return textIn(childrenOf(cell, 'is')[0])
  const [found] = childrenOf(cell, 'v')
  if (!found) return undefined
  const written = found.children.filter((child) => !isElement(child)).join('')
  if (type === 's') return texts[Number(written)]
  if (type === 'b') return isOn(written)
  // What a formula gives as a text, a mistake such as `#N/A`, or a date that is already written.
  if (type && type !== 'n') return unescaped(written)
  const value = Number(written)
  return isMoment(style) ? momentOf(value, from) : value
}

/** What is written in a cell, that can have parts with another look. How a word is read in Japanese is not a part of it. */
const textIn = (element: Element | undefined): string =>
  unescaped(
    element
      ? elementsIn(element)
          .flatMap((child) =>
            nameOf(child) === 'r' ? childrenOf(child, 't') : nameOf(child) === 't' ? [child] : [],
          )
          .flatMap(({ children }) => children.filter((child) => !isElement(child)))
          .join('')
      : '',
  )

/** `_x000D_` is a letter that an XML cannot have. */
const unescaped = (text: string) =>
  text
    .replaceAll(/_x([\da-f]{4})_/gi, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replaceAll('\r\n', '\n')

/** The ones that all of them know, and have no name in the file. */
const usualMoments = [
  [14, 22],
  [27, 36],
  [45, 47],
  [50, 58],
]

/** Which styles show a day or a time: in the file they are also a number. */
function momentsIn(styles: string): Context['isMoment'] {
  const [root] = elementsIn(readXml(styles))
  const own = new Map(
    childrenOf(childrenOf(root, 'numFmts')[0], 'numFmt').map(({ attributes }) => [
      attributes['numFmtId'],
      attributes['formatCode'] ?? '',
    ]),
  )
  const moments = childrenOf(childrenOf(root, 'cellXfs')[0], 'xf').map(
    ({ attributes: { numFmtId = '0' } }) => {
      const code = own.get(numFmtId)
      if (code === undefined)
        return usualMoments.some(([first, last]) => +numFmtId >= first! && +numFmtId <= last!)
      // Without what is written as it is, nor the colours and the languages.
      return /[dmyhs]/i.test(code.replaceAll(/"[^"]*"|\\.|\[(?!h+\]|m+\]|s+\])[^\]]*\]/gi, ''))
    },
  )
  return (style = '0') => moments[Number(style)] ?? false
}

/** The last day that a spreadsheet can show, that is the one of the year 9999. */
const lastDay = 2_958_465

/** `2027-03-15`, `09:30`, or both. A number that is not a day stays as it is, and there they only see `####`. */
function momentOf(value: number, from: number): SheetCell {
  if (!(value >= 0 && value < lastDay)) return value
  const at = value < 1 ? value : value + from
  const [day, time] = new Date(Math.round((at - 25_569) * 86_400) * 1000).toISOString().split(/[T.]/)
  const short = time!.replace(/:00$/, '')
  if (value < 1) return short
  return Number.isInteger(value) ? day! : `${day} ${short}`
}
