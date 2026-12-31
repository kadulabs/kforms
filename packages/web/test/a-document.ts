import { strToU8, zipSync } from 'fflate'

// Documents as the ones that somebody would choose, made here to say what is in each one.

/** What reading needs: the browser gives a `File`, and it is one also in Node. */
export const aFile = (name: string, content: Uint8Array | string): File =>
  new File([content as BlobPart], name)

// ------------------------------------------------------------------ Of Word

const escaped = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')

interface Look {
  style?: string
  /** The number of its list, and how deep it is in it. */
  list?: [number, number]
  isBold?: boolean
}

/** A paragraph. A `\t` is a tab, and what begins with `<` is written as it is: a control, or a field. */
export function paragraph(text: string, { style, list, isBold }: Look = {}): string {
  const own = [
    style && `<w:pStyle w:val="${style}"/>`,
    list && `<w:numPr><w:ilvl w:val="${list[1]}"/><w:numId w:val="${list[0]}"/></w:numPr>`,
  ].filter(Boolean)
  const run = (content: string) => `<w:r>${isBold ? '<w:rPr><w:b/></w:rPr>' : ''}${content}</w:r>`
  const runs = text
    .split(/(\t|<.*>)/s)
    .filter(Boolean)
    .map((part) =>
      part === '\t'
        ? run('<w:tab/>')
        : part.startsWith('<')
          ? part
          : run(`<w:t xml:space="preserve">${escaped(part)}</w:t>`),
    )
  return `<w:p><w:pPr>${own.join('')}</w:pPr>${runs.join('')}</w:p>`
}

const cellsOf = (row: string[]) => row.map((cell) => `<w:tc>${paragraph(cell)}</w:tc>`).join('')
export const table = (rows: string[][]): string =>
  `<w:tbl>${rows.map((row) => `<w:tr>${cellsOf(row)}</w:tr>`).join('')}</w:tbl>`

/** What a person fills in: it has inside what is seen until then. */
export const control = (properties: string, seen = 'Haga clic aquí para escribir'): string =>
  `<w:sdt><w:sdtPr>${properties}</w:sdtPr><w:sdtContent><w:r><w:t>${seen}</w:t></w:r></w:sdtContent></w:sdt>`

const names =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"'
const relation = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument'

const styles = `<w:styles ${names}>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
  <w:style w:type="paragraph" w:styleId="Ttulo"><w:name w:val="Title"/><w:basedOn w:val="Normal"/></w:style>
  <w:style w:type="paragraph" w:styleId="Ttulo1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/></w:style>
</w:styles>`

const level = (at: number, format: string, text: string) =>
  `<w:lvl w:ilvl="${at}"><w:start w:val="1"/><w:numFmt w:val="${format}"/><w:lvlText w:val="${text}"/></w:lvl>`

/** The list 1 numbers the questions, with letters for their options, and the 2 has a square in each line. */
const numbering = `<w:numbering ${names}>
  <w:abstractNum w:abstractNumId="0">${level(0, 'decimal', '%1.')}${level(1, 'lowerLetter', '%2)')}</w:abstractNum>
  <w:abstractNum w:abstractNumId="1">${level(0, 'bullet', '☐')}</w:abstractNum>
  <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
  <w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>
</w:numbering>`

/** A document of Word with these paragraphs and tables. */
export const aWord = (...blocks: string[]): Uint8Array =>
  zipSync({
    '_rels/.rels': strToU8(
      `<Relationships><Relationship Id="rId1" Type="${relation}" Target="word/document.xml"/></Relationships>`,
    ),
    'word/document.xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8"?><w:document ${names}><w:body>${blocks.join('')}</w:body></w:document>`,
    ),
    'word/styles.xml': strToU8(styles),
    'word/numbering.xml': strToU8(numbering),
  })

// ------------------------------------------------------------------ A PDF

/** A line of a page: where it begins, how far it is from the top and what it says. */
export type Placed = [x: number, y: number, text: string, look?: { size?: number; isBold?: boolean }]
export type PlacedField = [
  x: number,
  y: number,
  width: number,
  kind: 'text' | 'long-text' | 'square' | 'list',
  options?: string[],
]
export interface PdfPage {
  texts: Placed[]
  fields?: PlacedField[]
}

const [paperWidth, paperHeight] = [595, 842]
/** Its letters have one byte: the ones of the languages of Spain are the same as in Latin-1. */
const inParentheses = (text: string) => `(${text.replaceAll(/[\\()]/g, String.raw`\$&`)})`

const stream = (content: string) => `<< /Length ${content.length} >>\nstream\n${content}\nendstream`

/** A PDF with these texts, that are drawn with a font that every program has. */
export function aPdf(...pages: PdfPage[]): Uint8Array {
  const objects: string[] = []
  /** It returns how the others name it. */
  const add = (content: string) => `${objects.push(content)} 0 R`
  const font = (name: string) =>
    add(`<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`)
  const fonts = `<< /F1 ${font('Helvetica')} /F2 ${font('Helvetica-Bold')} >>`
  const drawn = pages.map(({ texts, fields = [] }) => {
    const content = texts.map(
      ([x, y, text, { size = 11, isBold = false } = {}]) =>
        `BT /F${isBold ? 2 : 1} ${size} Tf ${x} ${paperHeight - y} Td ${inParentheses(text)} Tj ET`,
    )
    const annotations = fields.map(([x, y, width, kind, options = []], at) => {
      const [low, high] = [paperHeight - y - 2, paperHeight - y + 10]
      const type = kind === 'square' ? '/Btn' : kind === 'list' ? '/Ch /Ff 131072' : '/Tx'
      const list = options.length > 0 ? `/Opt [${options.map(inParentheses).join(' ')}]` : ''
      const flags = kind === 'long-text' ? '/Ff 4096' : ''
      const look = kind === 'square' ? '/AS /Off /AP << /N << /Yes null >> >>' : ''
      return add(
        `<< /Type /Annot /Subtype /Widget /FT ${type} ${flags} ${list} ${look} /T (campo${at}) /Rect [${x} ${low} ${x + width} ${high}] >>`,
      )
    })
    return { contents: add(stream(content.join('\n'))), annotations }
  })
  // The pages say which ones they are in, and it says which ones it has.
  const parent = `${objects.length + pages.length + 1} 0 R`
  const kids = drawn.map(({ contents, annotations }) =>
    add(
      `<< /Type /Page /Parent ${parent} /MediaBox [0 0 ${paperWidth} ${paperHeight}] /Resources << /Font ${fonts} >> /Contents ${contents} /Annots [${annotations.join(' ')}] >>`,
    ),
  )
  add(`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`)
  const all = drawn.flatMap(({ annotations }) => annotations)
  const root = add(`<< /Type /Catalog /Pages ${parent} /AcroForm << /Fields [${all.join(' ')}] >> >>`)

  let written = '%PDF-1.7\n'
  const places = objects.map((content, at) => {
    const place = written.length
    written += `${at + 1} 0 obj\n${content}\nendobj\n`
    return `${String(place).padStart(10, '0')} 00000 n \n`
  })
  const index = written.length
  written += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${places.join('')}`
  written += `trailer\n<< /Size ${objects.length + 1} /Root ${root} >>\nstartxref\n${index}\n%%EOF\n`
  return Uint8Array.from(written, (letter) => letter.codePointAt(0)!)
}
