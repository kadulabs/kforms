import { type Static, Type } from 'typebox'

const strict = { additionalProperties: false }
const mostPixels = 10_000

/** What is kept of the file of an image, wherever it is. */
export const imageFile = {
  /** The fingerprint of its content. It says which one it is: the same image is only kept once, wherever it is used. */
  sha256: Type.String({ pattern: '^[0-9a-f]{64}$' }),
  /** In pixels. With them there is already room for it when it arrives, and what goes after does not move. */
  width: Type.Integer({ minimum: 1, maximum: mostPixels }),
  height: Type.Integer({ minimum: 1, maximum: mostPixels }),
  /** What is seen in it, for who does not see it. */
  alt: Type.Optional(Type.String({ maxLength: 500 })),
}

/** The one of an option. Its label already says what it is. */
export const OptionImage = Type.Object(imageFile, strict)
export type OptionImage = Static<typeof OptionImage>

export const Image = Type.Object(
  {
    ...imageFile,
    /** It says nothing that is not already written: who does not see it does not need to know that it is there. */
    decorative: Type.Optional(Type.Boolean()),
    /** From side to side. If not, it is small. */
    wide: Type.Optional(Type.Boolean()),
  },
  strict,
)
export type Image = Static<typeof Image>
