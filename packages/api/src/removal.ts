import { Type, type Static } from 'typebox'

/** What has been removed of a form, that is not anywhere. */
export const Removal = Type.Object({
  removedAt: Type.String({ format: 'date-time' }),
  by: Type.String({ description: 'The name of who did it' }),
  number: Type.Optional(Type.String({ description: 'The one of the submission, when it was only one' })),
  total: Type.Integer({ description: 'How many submissions' }),
})
export type Removal = Static<typeof Removal>

/** The ones that are told. The other ones are kept too. */
export const mostRemovals = 50

export const RemovalList = Type.Object({
  removals: Type.Array(Removal, {
    maxItems: mostRemovals,
    description: `From the last one to the first one. Only the last ${mostRemovals}`,
  }),
  hasFiles: Type.Boolean({
    description: 'Whether somebody has attached files to what has been sent. They go with it',
  }),
})
export type RemovalList = Static<typeof RemovalList>
