import { correction, generate } from 'lean-qr'

/** A QR code, drawn with squares of 1 by 1. It is always black over white: with other colours, some telephones do not read it. */
export interface Qr {
  /** How long each side is, with its white border. */
  size: number
  path: string
}

/** The white that the standard asks for around it. */
const border = 4
/** It can be read with something spilt over a sixth of it. */
const enough = correction.M

/** Nothing if the text does not fit in one. */
export function qrOf(text: string): Qr | undefined {
  try {
    const code = generate(text, { minCorrectionLevel: enough })
    const rows = Array.from({ length: code.size }, (_, y) => {
      const isDark = Array.from({ length: code.size }, (_each, x) => code.get(x, y))
      // The ones that go together are only one piece: between two of them, some printers leave a line.
      return isDark.map((dark, x) => {
        if (!dark || isDark[x - 1]) return ''
        const end = isDark.indexOf(false, x)
        const width = (end === -1 ? code.size : end) - x
        return `M${x + border} ${y + border}h${width}v1h-${width}z`
      })
    })
    return { size: code.size + 2 * border, path: rows.flat().join('') }
  } catch {
    return undefined
  }
}

/** For a poster: it can be made as big as it is needed. */
export const toSvg = ({ size, path }: Qr) =>
  new Blob(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="100mm" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path d="${path}"/></svg>\n`,
    ],
    { type: 'image/svg+xml' },
  )

/** For a document. Each square takes a whole number of points, so that its sides are sharp. */
export async function toPng({ size, path }: Qr): Promise<Blob> {
  const each = Math.ceil(1200 / size)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size * each
  const drawing = canvas.getContext('2d')!
  drawing.fillStyle = '#fff'
  drawing.fillRect(0, 0, canvas.width, canvas.height)
  drawing.scale(each, each)
  drawing.fillStyle = '#000'
  // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type -- It is a drawing.
  drawing.fill(new Path2D(path))
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/png')
  })
}
