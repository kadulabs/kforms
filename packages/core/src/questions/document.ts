import { type Static, Type } from 'typebox'
import { Id } from './id.ts'

/** In megabytes, of each one. */
export const largestDocument = 10
/** In the same place. */
export const mostDocuments = 5

/** Something to download before answering: a model to fill in and send, or some rules. */
export const FormDocument = Type.Object(
  {
    id: Id,
    /** What it is. It is what is pressed. */
    title: Type.String({ maxLength: 200 }),
    /** Of the file, with its ending. */
    name: Type.String({ minLength: 1, maxLength: 150 }),
    /** In bytes. */
    size: Type.Integer({ minimum: 1, maximum: largestDocument * 1_000_000 }),
    /** The fingerprint of its content. */
    sha256: Type.String({ pattern: '^[0-9a-f]{64}$' }),
  },
  { additionalProperties: false },
)
export type FormDocument = Static<typeof FormDocument>

/** A draft can have more: two people can add them at the same time. */
export const Documents = Type.Array(FormDocument)
