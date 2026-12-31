import { Type, type Static } from 'typebox'

/** What a form is in the trash before it is deleted. */
export const daysInTrash = 30

/** A form that its owner has removed, and that can be recovered. */
export const TrashedForm = Type.Object({
  id: Type.String(),
  slug: Type.String({ description: 'Its address, that is still its own' }),
  title: Type.String(),
  trashedAt: Type.String({ format: 'date-time' }),
  until: Type.String({ format: 'date-time', description: 'When it is going to be deleted' }),
  isPublished: Type.Boolean({ description: 'A draft comes back as a draft, and the other ones, closed' }),
  submissions: Type.Integer({ description: 'The ones that are going to be deleted with it' }),
})
export type TrashedForm = Static<typeof TrashedForm>

export const Trash = Type.Object({
  forms: Type.Array(TrashedForm, { description: 'From the last one to the first one' }),
})
export type Trash = Static<typeof Trash>
