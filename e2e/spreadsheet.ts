import type { Page } from '@playwright/test'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { readFile } from 'node:fs/promises'

const sheet = 'xl/worksheets/sheet1.xml'
const cellOf = (place: string, value: string | number) =>
  typeof value === 'number'
    ? `<c r="${place}"><v>${value}</v></c>`
    : `<c r="${place}" t="inlineStr"><is><t>${value}</t></is></c>`

/** The same file, with something written in the row of some submissions. */
export function writeIn(file: Uint8Array, written: Record<string, Record<string, string | number>>): Buffer {
  const parts = unzipSync(file)
  const letters = new Map<string, string>()
  const xml = strFromU8(parts[sheet]!).replaceAll(/<row .*?<\/row>/gs, (row) => {
    const line = /r="(\d+)"/.exec(row)![1]!
    const cells = new Map(
      [...row.matchAll(/<c r="([A-Z]+)\d+".*?<\/c>/gs)].map(([cell, letter]) => [letter!, cell]),
    )
    const textIn = (letter: string) => /<t[^>]*>(.*?)<\/t>/s.exec(cells.get(letter) ?? '')?.[1] ?? ''
    if (line === '1') for (const letter of cells.keys()) letters.set(textIn(letter), letter)
    for (const [heading, value] of Object.entries(written[textIn('A')] ?? {})) {
      const letter = letters.get(heading)!
      cells.set(letter, cellOf(`${letter}${line}`, value))
    }
    const inOrder = [...cells].toSorted(([one], [other]) => one.localeCompare(other))
    return `<row r="${line}">${inOrder.map(([, cell]) => cell).join('')}</row>`
  })
  return Buffer.from(zipSync({ ...parts, [sheet]: strToU8(xml) }))
}

/** The same file with these rows, in place of the ones that there are. */
export function writeRows(file: Uint8Array, rows: Record<string, string | number>[]): Buffer {
  const parts = unzipSync(file)
  const xml = strFromU8(parts[sheet]!)
  const [titles] = /<row .*?<\/row>/s.exec(xml)!
  const letters = new Map(
    [...titles.matchAll(/<c r="([A-Z]+)1"[^>]*>.*?<t[^>]*>(.*?)<\/t>/gs)].map(([, letter, text]) => [
      text!,
      letter!,
    ]),
  )
  const written = rows.map((row, index) => {
    const cells = Object.entries(row)
      .map(([heading, value]) => ({ letter: letters.get(heading)!, value }))
      .toSorted((one, other) => one.letter.localeCompare(other.letter))
      .map(({ letter, value }) => cellOf(`${letter}${index + 2}`, value))
    return `<row r="${index + 2}">${cells.join('')}</row>`
  })
  const data = `<sheetData>${titles}${written.join('')}</sheetData>`
  const all = xml.replace(/<sheetData>.*<\/sheetData>/s, () => data)
  return Buffer.from(zipSync({ ...parts, [sheet]: strToU8(all) }))
}

export const download = async (page: Page) => {
  const coming = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Descargar la hoja' }).click()
  return readFile(await (await coming).path())
}
export const upload = (page: Page, buffer: Buffer) =>
  page.getByLabel(/^Elegir/).setInputFiles({
    name: 'datos.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer,
  })
