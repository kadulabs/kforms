import type { Form } from './form.ts'
import type { Image, OptionImage } from './questions/image.ts'

/** Where it is: `path` is like `pages[0].blocks[1].image`. */
export interface PlacedImage {
  path: string
  image: Image | OptionImage
}

/** All the images of a form, in order. One that is used twice is twice. */
export const imagesOf = ({ pages }: Form): PlacedImage[] =>
  pages.flatMap(({ blocks }, p) =>
    blocks.flatMap((block, b) => [
      ...placed(`pages[${p}].blocks[${b}]`, block),
      ...block.questions.flatMap((question, q) => {
        const path = `pages[${p}].blocks[${b}].questions[${q}]`
        const options = 'options' in question ? question.options : []
        return [
          ...placed(path, question),
          ...options.flatMap((option, o) => placed(`${path}.options[${o}]`, option)),
        ]
      }),
    ]),
  )

const placed = (path: string, { image }: { id: string; image?: PlacedImage['image'] }): PlacedImage[] =>
  image ? [{ path: `${path}.image`, image }] : []

/** The content of each image, by its fingerprint, as an address `data:`. The file of a form has them inside. */
export type ImageContents = Record<string, string>

const imageData = /^data:image\/(?:jpeg|png|webp);base64,/
export const isImageData = (value: unknown): value is string =>
  typeof value === 'string' && imageData.test(value)
