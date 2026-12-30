import { Type, type Static } from 'typebox'

/** The body of every error. The browser chooses the text that people read from the code. */
export const ApiError = Type.Object({
  error: Type.String({ description: 'Code of the error, that does not change' }),
})
export type ApiError = Static<typeof ApiError>
