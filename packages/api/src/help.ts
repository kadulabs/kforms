import { type HelpText, Mark } from '@kaduforms/core'
import { Type, type Static } from 'typebox'

/** What who has read the help of a part says of it. Nobody knows who said it. */
export const HelpOpinion = Type.Object({
  version: Type.Integer({ description: 'The one of the form that is open' }),
  part: Type.String({ description: 'The identifier of a page, of a block or of a question' }),
  isSolved: Type.Boolean({ description: 'It solved its doubt' }),
})
export type HelpOpinion = Static<typeof HelpOpinion>

/** What a published form explains, and nothing else of it. */
export const HelpChange = Type.Object({
  version: Type.Integer({
    description:
      'The one that has been seen. If there is another one where some of these texts say something else, it is refused',
  }),
  texts: Type.Array(
    Type.Unsafe<HelpText>(
      Type.Object({
        place: Type.String({
          maxLength: 200,
          description: 'As `people.help`, with its language before if it is a translation: `en/people.help`',
        }),
        text: Type.String({ maxLength: 10_000, description: 'Blank, it is not there any more' }),
        marks: Type.Optional(Type.Array(Mark)),
      }),
    ),
    { minItems: 1, maxItems: 200 },
  ),
})
export type HelpChange = Static<typeof HelpChange>

export const PublishedHelp = Type.Object({
  version: Type.Integer(),
  isInDraft: Type.Boolean({
    description: 'If not, in the draft some of these texts already said something else, and they still do',
  }),
})
export type PublishedHelp = Static<typeof PublishedHelp>
