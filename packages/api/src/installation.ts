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
  contact: Type.Optional(Type.String({ description: 'The address of who runs it' })),
  takesReports: Type.Boolean({ description: 'Somebody can be told that a form looks like a trick' }),
  keepsSubmissions: Type.Boolean({ description: 'Nobody can remove what a form has received' }),
  files: Type.Optional(
    Type.Object(
      {
        limit: Type.Integer({ description: 'The most that each one can have, in megabytes' }),
        areScanned: Type.Boolean({ description: 'Whether there is an antivirus' }),
      },
      { description: 'What can be attached. Without it, nothing' },
    ),
  ),
})
export type Installation = Static<typeof Installation>
