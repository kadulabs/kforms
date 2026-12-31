import type { Cover } from '@kaduforms/core'

/** What each piece is, and where: from the left, from the top, how wide and how high. */
type Piece = [
  name: 'sheet' | 'photo' | 'ink' | 'soft' | 'brand',
  x: number,
  y: number,
  width: number,
  height: number,
]

const pieces: Record<Cover, Piece[]> = {
  column: [
    ['sheet', 0, 0, 28, 58],
    ['photo', 0, 0, 28, 13],
    ['ink', 4, 17, 19, 3],
    ['soft', 4, 23, 16, 1.5],
    ['soft', 4, 27, 18, 1.5],
    ['soft', 4, 31, 13, 1.5],
    ['sheet', 33, 6, 58, 20],
    ['sheet', 33, 29, 58, 16],
    ['soft', 37, 10, 20, 1.5],
    ['soft', 37, 17, 30, 1.5],
    ['soft', 37, 33, 24, 1.5],
    ['brand', 77, 49, 14, 5],
  ],
  top: [
    ['photo', 0, 0, 96, 15],
    ['sheet', 0, 15, 96, 14],
    ['ink', 8, 18.5, 32, 3],
    ['soft', 8, 24, 38, 1.5],
    ['soft', 64, 19, 22, 1.5],
    ['soft', 64, 23, 18, 1.5],
    ['sheet', 8, 33, 80, 15],
    ['soft', 12, 37, 24, 1.5],
    ['soft', 12, 42, 34, 1.5],
    ['brand', 74, 51, 14, 5],
  ],
  page: [
    ['sheet', 0, 0, 96, 58],
    ['photo', 42, 0, 54, 58],
    ['ink', 6, 13, 28, 4],
    ['soft', 6, 21, 29, 1.5],
    ['soft', 6, 25, 25, 1.5],
    ['soft', 6, 29, 28, 1.5],
    ['brand', 6, 36, 18, 6],
  ],
  title: [
    ['sheet', 0, 0, 96, 9],
    ['ink', 8, 3, 32, 3],
    ['soft', 46, 3.75, 12, 1.5],
    ['sheet', 8, 13, 80, 17],
    ['sheet', 8, 33, 80, 14],
    ['soft', 12, 17, 24, 1.5],
    ['soft', 12, 23, 36, 1.5],
    ['soft', 12, 37, 28, 1.5],
    ['brand', 74, 50, 14, 5],
  ],
}

/** How the first page is with each one. Its name is beside it. */
export const CoverDrawing = ({ cover }: { cover: Cover }) => (
  <svg className="draw" viewBox="0 0 96 58" aria-hidden="true">
    <rect className="draw__ground" width="96" height="58" />
    {pieces[cover].map(([name, x, y, width, height]) => (
      <rect key={`${x} ${y}`} className={`draw__${name}`} x={x} y={y} width={width} height={height} />
    ))}
  </svg>
)
