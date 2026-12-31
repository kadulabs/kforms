import { Type, type Static } from 'typebox'

/** One that is already in the server. A form says which one it is with its fingerprint. */
export const KeptImage = Type.Object({
  sha256: Type.String(),
  width: Type.Integer({ description: 'In pixels, like the next one' }),
  height: Type.Integer(),
})
export type KeptImage = Static<typeof KeptImage>
