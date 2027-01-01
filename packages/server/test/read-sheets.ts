import { strFromU8, unzipSync } from 'fflate'

/** The sheets of a file, by their name: in each row, what there is in each column that is not blank. */
export function readSheets(file: Uint8Array): Record<string, string[][]> {
  const files = unzipSync(file)
  const workbook = strFromU8(files['xl/workbook.xml']!)
  return Object.fromEntries(
    [...workbook.matchAll(/<sheet name="([^"]*)"/g)].map(([, name], index) => [
      name!,
      [...strFromU8(files[`xl/worksheets/sheet${index + 1}.xml`]!).matchAll(/<row [^>]*>(.*?)<\/row>/gs)].map(
        ([, cells]) =>
          [...cells!.matchAll(/<c r="([A-Z]+)\d+"[^>]*>(?:<v>|<is><t[^>]*>)([^<]*)/g)].map(
            ([, column, value]) => `${column}: ${value}`,
          ),
      ),
    ]),
  )
}
