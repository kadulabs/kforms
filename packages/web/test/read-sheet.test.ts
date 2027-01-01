import { describe, expect, test } from 'vitest'
import { readDeliveries, readSheet } from '../src/sheet/read-sheet.ts'
import { aWorkbook, filesIn, written } from './a-workbook.ts'

// What the spreadsheets that people have write, that is not how the one that is downloaded is written.

const offered = [
  { id: 'file', heading: 'Expediente', isTold: false },
  { id: 'amount', heading: 'Importe (€)', isTold: true },
  { id: 'paid', heading: 'Pagada', isTold: false },
]
const named = (...texts: string[]) =>
  `<x:row>${texts.map((one) => `<x:c t="inlineStr"><x:is><x:t>${one}</x:t></x:is></x:c>`).join('')}</x:row>`
const sheet = (rows: string) => aWorkbook({ sheets: [rows] })
const titles = `<row r="1">${written('A1', 'Número')}${written('B1', 'Fecha')}${written('C1', ' expediente ')}${written('D1', 'IMPORTE  (€)')}${written('E1', 'Pagada')}</row>`

describe('what somebody has written', () => {
  test('with the texts apart, as Excel writes them', async () => {
    const file = aWorkbook({
      texts: `<si><t>Número</t></si><si><t>Expediente</t></si><si><r><rPr><b/></rPr><t xml:space="preserve">2027 </t></r><r><t>/ 14</t></r><rPh sb="0" eb="1"><t>leído</t></rPh></si><si/><si><t>K9TR-4WLC</t></si><si><t>dos_x000D_
líneas &amp; más</t></si>`,
      sheets: [
        '<row r="1" spans="1:2"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>4</v></c><c r="B2" t="s"><v>2</v></c></row><row r="3"/><row r="5"><c r="A5" t="s"><v>4</v></c><c r="B5" t="s"><v>5</v></c></row><row r="6"><c r="A6" t="s"><v>4</v></c><c r="B6" t="s"><v>3</v></c></row>',
      ],
    })
    expect(await readSheet(file, offered)).toEqual({
      read: {
        columns: ['file'],
        rows: [
          { number: 'K9TR-4WLC', cells: ['2027 / 14'] },
          { number: 'K9TR-4WLC', cells: ['dos\nlíneas & más'] },
        ],
        lines: [2, 5],
        withoutNumber: 0,
      },
    })
  })

  test('the days and the times, that are numbers with another look', async () => {
    const styles = `<numFmts count="2"><numFmt numFmtId="164" formatCode="[$-C0A]d&quot; de &quot;mmmm"/><numFmt numFmtId="165" formatCode="#,##0.00&quot; días&quot;;[Red]-0"/></numFmts><cellXfs count="5"><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="164"/><xf numFmtId="165"/><xf numFmtId="20"/></cellXfs>`
    const cells = [
      '<c r="E2" s="1"><v>46461</v></c>',
      '<c r="E3" s="2"><v>46461.4375</v></c>',
      '<c r="E4" s="3"><v>46461</v></c>',
      '<c r="E5" s="4"><v>0.39583333333333331</v></c>',
      '<c r="E6" t="b"><v>1</v></c>',
      '<c r="E7" t="str"><f>A1</f><v>mañana</v></c>',
      '<c r="E8" t="e"><v>#N/A</v></c>',
      '<c r="E9"><f>1+1</f><v>2</v></c>',
      '<c r="E10" s="1"><v>-3</v></c>',
      '<c r="E11" s="1"><v>20270315123000</v></c>',
    ]
    const rows = `${titles}${cells.map((cell, index) => `<row r="${index + 2}">${written(`A${index + 2}`, 'N')}${cell}</row>`).join('')}`
    const read = async (book = '') => {
      const reading = await readSheet(aWorkbook({ styles, sheets: [rows], book }), offered)
      return 'read' in reading ? reading.read.rows.map((row) => row.cells[2]) : reading
    }
    const others = [46461, '09:30', true, 'mañana', '#N/A', 2, -3, 20270315123000]
    expect(await read()).toEqual(['2027-03-15', '2027-03-15 10:30', ...others])
    expect(await read('<workbookPr date1904="1"/>')).toEqual(['2031-03-16', '2031-03-16 10:30', ...others])
  })

  test('the sheet with the numbers, wherever it is, and with something over the titles', async () => {
    const note = `<row r="1">${written('A1', 'Para la reunión')}</row>`
    const rows = `<row r="1">${written('A1', 'Número')}${written('B1', 'Concepto')}</row>`
    const moved = `${note}<row r="3">${written('B3', 'Importe (€)')}${written('D3', 'Número')}</row><row r="4"><c r="B4"><v>300</v></c>${written('D4', 'K9TR-4WLC')}</row><row r="5"><c r="B5"><v>20</v></c></row>`
    expect(await readSheet(aWorkbook({ sheets: [note, rows, moved] }), offered)).toEqual({
      read: {
        columns: ['amount'],
        rows: [{ number: 'K9TR-4WLC', cells: [300] }],
        lines: [4],
        withoutNumber: 1,
      },
    })
  })

  test('without the places, and with a name before each thing', async () => {
    const file = aWorkbook({ sheets: [named('Número', 'Expediente') + named('K9TR-4WLC', '14')] })
    expect(await readSheet(file, offered)).toMatchObject({
      read: { rows: [{ number: 'K9TR-4WLC', cells: ['14'] }], lines: [2] },
    })
  })
})

describe('what cannot be used', () => {
  test.each<[string, File]>([
    ['other-kind', new File(['Número;Expediente'], 'respuestas.csv')],
    ['other-kind', filesIn({ 'content.xml': '<office/>' }, 'respuestas.ods')],
    [
      'old-excel',
      new File([new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])], 'respuestas.xls'),
    ],
    ['broken', new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3])], 'respuestas.xlsx')],
    ['no-number', sheet(`<row r="1">${written('A1', 'Expediente')}</row>`)],
    ['no-number', sheet('')],
    ['no-columns', sheet(`<row r="1">${written('A1', 'Número')}${written('B1', 'Importe')}</row>`)],
    ['blank', sheet(`${titles}<row r="2">${written('A2', 'K9TR-4WLC')}${written('C2', ' ')}</row>`)],
  ])('%s', async (problem, file) => {
    expect(await readSheet(file, offered)).toEqual({ problem })
  })

  test('the same title twice', async () => {
    const twice = `<row r="1">${written('A1', 'Número')}${written('B1', 'Expediente')}${written('C1', 'Expediente ')}</row>`
    expect(await readSheet(sheet(twice), offered)).toEqual({ problem: 'repeated', title: 'Expediente' })
  })

  test('too heavy', async () => {
    const file = new File([new Uint8Array(10_000_001)], 'respuestas.xlsx')
    expect(await readSheet(file, offered)).toEqual({ problem: 'too-heavy' })
  })
})

const titled = (...texts: string[]) =>
  `<row r="1">${texts.map((text, place) => written(`${'ABCDE'[place]}1`, text)).join('')}</row>`

describe('what somebody has written for each person', () => {
  test('without the number, or with it', async () => {
    const rows = `${titled('Expediente', 'correo', 'Número')}<row r="2">${written('A2', '14')}${written('B2', ' ana@example.org ')}</row><row r="4">${written('B4', 'eva@example.org')}${written('C4', 'K9TR-4WLC')}</row>`
    expect(await readDeliveries(sheet(rows), offered)).toEqual({
      read: {
        columns: ['file'],
        rows: [
          { email: 'ana@example.org', cells: ['14'] },
          { email: 'eva@example.org', number: 'K9TR-4WLC', cells: [null] },
        ],
        lines: [2, 4],
      },
    })
  })

  test('a row without whose it is also goes, so that it is said', async () => {
    const rows = `${titled('Correo', 'Expediente')}<row r="2">${written('B2', '14')}</row>`
    expect(await readDeliveries(sheet(rows), offered)).toMatchObject({
      read: { rows: [{ email: '', cells: ['14'] }] },
    })
  })

  test('without the column of the addresses', async () => {
    expect(await readDeliveries(sheet(titles), offered)).toEqual({ problem: 'no-email' })
  })
})
