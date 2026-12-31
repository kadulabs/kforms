import { expect, test } from 'vitest'
import { fit } from '../src/edit/images.ts'

test.each([
  ['a photo of a telephone', [4032, 3024], [2000, 1500]],
  ['one that is upright', [3024, 4032], [1500, 2000]],
  ['one that already fits', [1600, 900], [1600, 900]],
  ['a very long line', [9000, 2], [2000, 1]],
])('%s keeps its shape', (_, [width, height], expected) => {
  expect(fit(width!, height!, 2000)).toEqual(expected)
})
