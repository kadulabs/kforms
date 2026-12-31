import { Type, type Static } from 'typebox'

/** The logo of the university. */
export const InstallationLogo = Type.Object({
  address: Type.String(),
  ratio: Type.Number({ description: 'How many times it is as wide as high' }),
  hasName: Type.Boolean({ description: 'The name of the university is already written in it' }),
  isOnDark: Type.Boolean({ description: 'It was made to be on something dark' }),
})
export type InstallationLogo = Static<typeof InstallationLogo>

/** What anybody can know about an installation. */
export const Installation = Type.Object({
  institution: Type.String({ description: 'Name of the university' }),
  logo: Type.Optional(InstallationLogo),
})
export type Installation = Static<typeof Installation>
