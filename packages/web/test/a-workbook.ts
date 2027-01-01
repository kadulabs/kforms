import { strToU8, zipSync } from 'fflate'

// Spreadsheets as the programs that people have write them.

const main = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
const relations = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

interface Parts {
  sheets: string[]
  texts?: string
  styles?: string
  book?: string
}
/** A file with others inside. */
export const filesIn = (files: Record<string, string>, name = 'respuestas.xlsx') =>
  new File(
    [
      zipSync(
        Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)])),
      ) as Uint8Array<ArrayBuffer>,
    ],
    name,
  )
/** Each sheet with its rows as they are written in the file. */
export const aWorkbook = ({ sheets, texts = '', styles = '', book = '' }: Parts) =>
  filesIn({
    '_rels/.rels': `<Relationships><Relationship Id="rId1" Type="${relations}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0"?><workbook ${main} xmlns:r="${relations}">${book}<sheets>${sheets.map((_, index) => `<sheet name="Hoja ${index + 1}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships>${sheets.map((_, index) => `<Relationship Id="rId${index + 1}" Type="${relations}/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`).join('')}<Relationship Id="rId90" Type="${relations}/sharedStrings" Target="/xl/sharedStrings.xml"/><Relationship Id="rId91" Type="${relations}/styles" Target="styles.xml"/></Relationships>`,
    'xl/sharedStrings.xml': `<sst ${main}>${texts}</sst>`,
    'xl/styles.xml': `<styleSheet ${main}>${styles}</styleSheet>`,
    ...Object.fromEntries(
      sheets.map((rows, index) => [
        `xl/worksheets/sheet${index + 1}.xml`,
        `<worksheet ${main}><sheetData>${rows}</sheetData></worksheet>`,
      ]),
    ),
  })

/** A cell with a text or a number. */
export const written = (place: string, value: string | number) =>
  typeof value === 'number'
    ? `<c r="${place}"><v>${value}</v></c>`
    : `<c r="${place}" t="inlineStr"><is><t>${value}</t></is></c>`

/** The rows of a sheet, one after another. */
export const rowsOf = (rows: (string | number)[][]) =>
  rows
    .map((cells, line) => {
      const inside = cells.map((cell, column) =>
        written(`${String.fromCodePoint(65 + column)}${line + 1}`, cell),
      )
      return `<row r="${line + 1}">${inside.join('')}</row>`
    })
    .join('')
