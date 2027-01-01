import type { Form, Page } from './form.ts'
import type { Background, Banner, FormLogo } from './look.ts'
import type { Image, OptionImage } from './questions/image.ts'

/** Where it is: `path` is like `pages[0].blocks[1].image`, or `look.banner`. */
export interface PlacedImage {
  path: string
  image: Image | OptionImage | Banner | FormLogo | Background
}

/** All the images of a form, in order. One that is used twice is twice. */
export const imagesOf = ({ look, pages, team }: Form): PlacedImage[] => [
  ...(['banner', 'logo', 'background'] as const).flatMap((name) => {
    const image = look?.[name]
    return image ? [{ path: `look.${name}`, image }] : []
  }),
  ...pages.flatMap((page, p) => imagesIn(page, `pages[${p}]`)),
  ...(team ? imagesIn(team, 'team') : []),
]

const imagesIn = ({ blocks }: Page, inPage: string): PlacedImage[] =>
  blocks.flatMap((block, b) => [
    ...placed(`${inPage}.blocks[${b}]`, block),
    ...block.questions.flatMap((question, q) => {
      const path = `${inPage}.blocks[${b}].questions[${q}]`
      const options = 'options' in question ? question.options : []
      return [
        ...placed(path, question),
        ...options.flatMap((option, o) => placed(`${path}.options[${o}]`, option)),
      ]
    }),
  ])

const placed = (path: string, { image }: { id: string; image?: PlacedImage['image'] }): PlacedImage[] =>
  image ? [{ path: `${path}.image`, image }] : []

/** The content of each image, by its fingerprint, as an address `data:`. The file of a form has them inside. */
export type ImageContents = Record<string, string>

const imageData = /^data:image\/(?:jpeg|png|webp);base64,/
export const isImageData = (value: unknown): value is string =>
  typeof value === 'string' && imageData.test(value)
