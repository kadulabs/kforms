import { Type, type Static } from 'typebox'

/** What anybody can know about an installation. */
export const Installation = Type.Object({
  institution: Type.String({ description: 'Name of the university' }),
})
export type Installation = Static<typeof Installation>
