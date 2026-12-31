import { correction, generate } from 'lean-qr'
import { expect, test } from 'vitest'
import { qrOf } from '../src/share/qr.ts'

/** Where there is black, square by square, as who scans it sees it. */
function drawn(path: string): Set<string> {
  const pieces = path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)
  return new Set(
    [...pieces].flatMap(([, x, y, width]) =>
      Array.from({ length: Number(width) }, (_, index) => `${Number(x) + index} ${y}`),
    ),
  )
}

test('the code is drawn with its white border, and nothing is missing', () => {
  const text = 'https://forms.example.org/material-audiovisual'
  const { size, path } = qrOf(text)!
  const code = generate(text, { minCorrectionLevel: correction.M })
  expect(size).toBe(code.size + 8)
  const squares = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_each, x) => `${x} ${y}`).filter((_each, x) => code.get(x - 4, y - 4)),
  )
  expect(drawn(path)).toEqual(new Set(squares.flat()))
})

test('a text that does not fit has no code', () => {
  expect(qrOf('a'.repeat(2000))).toBeDefined()
  expect(qrOf('a'.repeat(4000))).toBeUndefined()
})
