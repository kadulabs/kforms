import { Type, type Static } from 'typebox'

/** The question for which somebody attaches a file. The file itself is the body, as it is. */
export const NewFile = Type.Object({
  question: Type.String({ description: 'Its identifier' }),
  name: Type.String({ minLength: 1, maxLength: 1000 }),
})
export type NewFile = Static<typeof NewFile>

/** What goes in the answers. */
export const ArrivedFile = Type.Object({
  id: Type.String({ format: 'uuid', description: 'Who has it can use it, until it is sent' }),
  name: Type.String({ description: 'Almost always, the one that it had' }),
  size: Type.Integer({ description: 'In bytes' }),
  until: Type.String({ format: 'date-time', description: 'When it goes, if it has not been sent' }),
})
export type ArrivedFile = Static<typeof ArrivedFile>
