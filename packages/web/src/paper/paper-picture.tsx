import type { Image } from '@kaduforms/core'
import { altOf } from '../fill/alt.ts'
import { imageAddress } from '../fill/picture.tsx'

/** It is asked for at once, even if it is far down: what has not been seen would be printed blank. */
export const PaperPicture = ({ image }: { image: Image }) => (
  <img
    className="sheet__media"
    src={imageAddress(image)}
    alt={altOf(image)}
    width={image.width}
    height={image.height}
  />
)
