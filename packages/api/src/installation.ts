import { Type, type Static } from 'typebox'

/** The logo of the university. */
export const InstallationLogo = Type.Object({
  address: Type.String(),
  ratio: Type.Number({ description: 'How many times it is as wide as high' }),
  hasName: Type.Boolean({ description: 'The name of the university is already written in it' }),
  isOnDark: Type.Boolean({ description: 'It was made to be on something dark' }),
})
export type InstallationLogo = Static<typeof InstallationLogo>

/** Pages of the university, that are in the foot of all the ones of here. */
export const Links = Type.Object({
  privacy: Type.Optional(Type.String({ description: 'How it looks after the data of the people' })),
  accessibility: Type.Optional(Type.String({ description: 'What somebody could not be able to use' })),
  legal: Type.Optional(Type.String({ description: 'The legal notice' })),
})
export type Links = Static<typeof Links>

/** What anybody can know about an installation. */
export const Installation = Type.Object({
  institution: Type.String({ description: 'Name of the university' }),
  logo: Type.Optional(InstallationLogo),
  contact: Type.Optional(Type.String({ description: 'The address of who runs it' })),
  links: Links,
  takesReports: Type.Boolean({ description: 'Somebody can be told that a form looks like a trick' }),
  languages: Type.Array(Type.String(), {
    description: 'The ones of the pages that are not of a form. The first one is for who reads none of them',
  }),
  timeZone: Type.String({ description: 'Such as `Europe/Madrid`, to know which day it is there' }),
  keepsSubmissions: Type.Boolean({ description: 'Nobody can remove what a form has received' }),
  takesEmail: Type.Boolean({ description: 'There is a mailbox: a request can also arrive by email' }),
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
