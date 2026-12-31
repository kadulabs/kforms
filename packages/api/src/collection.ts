import { Type, type Static } from 'typebox'

/** How many letters the name of a collection can have. */
export const longestCollectionName = 60

const Name = Type.String({
  minLength: 1,
  maxLength: longestCollectionName,
  pattern: '\\S',
  description: 'There are not two with the same one, without looking at capital letters nor accents',
})
const Id = Type.String({ format: 'uuid' })

/** The forms that somebody has put together. Nobody else knows that it exists. */
export const Collection = Type.Object({
  id: Id,
  name: Type.String(),
  forms: Type.Array(Type.String(), { description: 'The addresses of the ones that it can still enter in' }),
})
export type Collection = Static<typeof Collection>

export const CollectionName = Type.Object({ name: Name })
export type CollectionName = Static<typeof CollectionName>

export const NewCollection = Type.Object({
  name: Name,
  forms: Type.Optional(
    Type.Array(Type.String(), {
      maxItems: 10_000,
      description: 'The addresses of the ones that it starts with',
    }),
  ),
})
export type NewCollection = Static<typeof NewCollection>

export const CollectionId = Type.Object({ id: Id })
export type CollectionId = Static<typeof CollectionId>

/** A form in a collection. */
export const Placement = Type.Object({
  collection: Id,
  form: Type.String({ description: 'Its address' }),
})
export type Placement = Static<typeof Placement>

const placements = Type.Optional(Type.Array(Placement, { maxItems: 10_000 }))
/** What is put in a collection, and what is taken out of it. */
export const PlacementChange = Type.Object({ add: placements, remove: placements })
export type PlacementChange = Static<typeof PlacementChange>

/** A collection with a copy of each form. */
export const CopiedCollection = Type.Object({
  id: Id,
  copied: Type.Integer({ description: 'How many forms have been copied. They are drafts' }),
  left: Type.Integer({ description: 'How many have not been, because who asks can only see them' }),
})
export type CopiedCollection = Static<typeof CopiedCollection>
