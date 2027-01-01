import { type Static, Type } from 'typebox'

/** One that is already in the server, as a form says which one it is. */
export const KeptDocument = Type.Object({
  sha256: Type.String(),
  name: Type.String({ description: 'Almost always, the one that it had' }),
  size: Type.Integer({ description: 'In bytes' }),
})
export type KeptDocument = Static<typeof KeptDocument>
