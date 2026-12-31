import type { Image } from '@kaduforms/core'

/** What is seen in an image. Nothing, if who does not see it loses nothing. */
export const altOf = ({ alt = '', decorative = false }: Image): string => (decorative ? '' : alt.trim())
