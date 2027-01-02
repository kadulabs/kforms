import { type Static, Type } from 'typebox'
import { WrittenForm } from './written-form.ts'

/** Without a code, nobody can copy it. */
export const TemplateLink = Type.Object({
  code: Type.Optional(Type.String({ description: 'The last part of the address to make a copy' })),
})
export type TemplateLink = Static<typeof TemplateLink>

/** A form that somebody has shared for others to make their own copy. */
export const SharedTemplate = Type.Object({
  form: WrittenForm,
  owner: Type.String({ description: 'The name of whose it is: a person, or a group' }),
  isDelivered: Type.Boolean({
    description: 'Nobody answers it: its copy is not for anybody to answer either',
  }),
})
export type SharedTemplate = Static<typeof SharedTemplate>
