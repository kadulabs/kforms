export interface Entry {
  path: string
  size: number
  crc: number
  /** `2026-12-31 10:48:05` */
  date: string
  content: () => AsyncIterable<Uint8Array>
}

// The least that it needs, with the part for the ones of more than 4 GB: https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT
const signatures = {
  file: 0x04034b50,
  listed: 0x02014b50,
  end64: 0x06064b50,
  place64: 0x07064b50,
  end: 0x06054b50,
}
/** Where the usual numbers do not reach, they are all ones, and the real one goes in another place. */
const [most16, most32] = [0xffff, 0xffff_ffff]
const [usualVersion, version64] = [20, 45]
const nameIsUtf8 = 1 << 11
// If not, some programs take the accents of the names for something else.
const madeInUnix = 3 << 8
/** Its owner can write in it, and the others can read it. */
const usualFile = 0o100_644 * 0x1_0000

/**
 * All the files, one after another, as they are: almost all that people attach is already compressed. What it takes up is known
 * before it begins, and there is never more than a piece of a file in memory.
 */
export function writeZip(entries: Entry[]): { size: number; content: () => AsyncGenerator<Uint8Array> } {
  let place = 0
  const parts = entries.map((entry) => {
    const name = Buffer.from(entry.path)
    const start = place
    const head = Buffer.concat([pack([4, signatures.file], ...whatItIs(entry, name, 0)), name])
    place += head.length + entry.size
    const is64 = start >= most32
    const extra = is64 ? pack([2, 1], [2, 8], [8, start]) : Buffer.alloc(0)
    const listed = Buffer.concat([
      pack(
        [4, signatures.listed],
        [2, madeInUnix | version64],
        ...whatItIs(entry, name, extra.length),
        // It has no comment, and nothing to say of its disk.
        [2, 0],
        [2, 0],
        [2, 0],
        [4, usualFile],
        [4, Math.min(start, most32)],
      ),
      name,
      extra,
    ])
    return { entry, head, listed }
  })
  const list = Buffer.concat(parts.map(({ listed }) => listed))
  const end = endOf(entries.length, list.length, place)

  return {
    size: place + list.length + end.length,
    async *content() {
      for (const { entry, head } of parts) {
        yield head
        let left = entry.size
        for await (const piece of entry.content()) {
          left -= piece.length
          yield piece
        }
        // It has been deleted since it began. Without the rest of it, all that goes after would be in another place.
        if (left !== 0) throw new Error('A file is not whole.')
      }
      yield list
      yield end
    },
  }
}

const whatItIs = ({ size, crc, date }: Entry, name: Buffer, extra: number): Field[] => [
  [2, extra > 0 ? version64 : usualVersion],
  [2, nameIsUtf8],
  // Not compressed.
  [2, 0],
  ...momentOf(date),
  [4, crc],
  [4, size],
  [4, size],
  [2, name.length],
  [2, extra],
]

/** The list of what there is, and where it begins. */
function endOf(total: number, size: number, start: number): Buffer {
  const is64 = total >= most16 || size >= most32 || start >= most32
  const more = pack(
    [4, signatures.end64],
    [8, 44],
    [2, version64],
    [2, version64],
    [4, 0],
    [4, 0],
    [8, total],
    [8, total],
    [8, size],
    [8, start],
    [4, signatures.place64],
    [4, 0],
    [8, start + size],
    [4, 1],
  )
  const end = pack(
    [4, signatures.end],
    [2, 0],
    [2, 0],
    [2, Math.min(total, most16)],
    [2, Math.min(total, most16)],
    [4, Math.min(size, most32)],
    [4, Math.min(start, most32)],
    [2, 0],
  )
  return is64 ? Buffer.concat([more, end]) : end
}

/** As in 1980: the seconds, two by two. */
function momentOf(date: string): Field[] {
  const [year, month, day, hour, minute, second] = date.split(/\D/).map(Number) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ]
  return [
    [2, (hour << 11) | (minute << 5) | (second >> 1)],
    [2, ((year - 1980) << 9) | (month << 5) | day],
  ]
}

/** A number, and how many bytes it has there. */
type Field = [bytes: 2 | 4 | 8, value: number]

function pack(...fields: Field[]): Buffer {
  const packed = Buffer.alloc(fields.reduce((sum, [bytes]) => sum + bytes, 0))
  let place = 0
  for (const [bytes, value] of fields) {
    if (bytes === 8) packed.writeBigUInt64LE(BigInt(value), place)
    else packed.writeUIntLE(value, place, bytes)
    place += bytes
  }
  return packed
}
