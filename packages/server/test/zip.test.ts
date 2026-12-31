import { buffer } from 'node:stream/consumers'
import { crc32 } from 'node:zlib'
import { unzipSync } from 'fflate'
import { expect, test } from 'vitest'
import { type Entry, writeZip } from '../src/downloads/zip.ts'

async function* pieces(...texts: string[]) {
  for (const text of texts) yield Buffer.from(text)
}
const entry = (path: string, ...texts: string[]): Entry => ({
  path,
  size: Buffer.byteLength(texts.join('')),
  crc: crc32(texts.join('')),
  date: '2026-12-31 10:48:05',
  content: () => pieces(...texts),
})
async function write(entries: Entry[]) {
  const { size, content } = writeZip(entries)
  const whole = await buffer(content())
  expect(whole.length).toBe(size)
  return whole
}

test('each file is as it was, with its name and its date', async () => {
  const zip = await write([entry('A/Título - uno.txt', 'una ', 'prueba'), entry('B/dos.txt', '')])
  const files = unzipSync(zip)
  expect(Object.keys(files)).toEqual(['A/Título - uno.txt', 'B/dos.txt'])
  expect(Buffer.from(files['A/Título - uno.txt']!).toString()).toBe('una prueba')
  const [time, date] = [zip.readUInt16LE(10), zip.readUInt16LE(12)]
  expect([time >> 11, (time >> 5) & 63, (time & 31) * 2]).toEqual([10, 48, 4])
  expect([(date >> 9) + 1980, (date >> 5) & 15, date & 31]).toEqual([2026, 12, 31])
  expect(zip.readUInt32LE(14)).toBe(crc32('una prueba'))
})

test('there can be more than the usual numbers can count', async () => {
  const files = unzipSync(await write(Array.from({ length: 70_000 }, (_, index) => entry(`${index}`, 'a'))))
  expect(Object.keys(files)).toHaveLength(70_000)
})

test('one that is no longer whole is not given as if it were', async () => {
  const cut = { ...entry('a.txt', 'una prueba'), content: () => pieces('una') }
  await expect(buffer(writeZip([cut]).content())).rejects.toThrow('not whole')
})
