import { type Static, Type } from 'typebox'

// What who reviews a form writes again and again, kept to be used in the next one.

export const longestSavedName = 80
/** Not more than what fits in all the places where it can be used. */
export const longestSavedText = 2000
export const mostSavedTexts = 100

const Name = Type.String({ minLength: 1, maxLength: longestSavedName, pattern: String.raw`\S` })
const Text = Type.String({ minLength: 1, maxLength: longestSavedText, pattern: String.raw`\S` })

export const SavedText = Type.Object({
  id: Type.String(),
  name: Type.String(),
  text: Type.String(),
  /** Who asks can change it or remove it: it has written it, or can edit the form. */
  isYours: Type.Optional(Type.Literal(true)),
})
export type SavedText = Static<typeof SavedText>

/** By name. */
export const SavedTexts = Type.Object({ texts: Type.Array(SavedText) })
export type SavedTexts = Static<typeof SavedTexts>

/** If there is already one with that name, it is changed. */
export const NewSavedText = Type.Object({ name: Name, text: Text }, { additionalProperties: false })
export type NewSavedText = Static<typeof NewSavedText>
