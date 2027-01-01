import { type Static, Type } from 'typebox'

// The unit fills in many submissions at once: it downloads them in a spreadsheet, writes in it, and the browser reads it again.

/** More do not go in one of them. */
export const mostSheetRows = 20_000
/** What is told of each thing: the rest is only counted. */
export const mostTold = 200

/** What can be filled in with a spreadsheet. */
export const TeamSheet = Type.Object({
  columns: Type.Array(
    Type.Object({
      id: Type.String({ description: 'In a scale each row is a column, and it is `question.row`' }),
      heading: Type.String({ description: 'As it is in the file that is downloaded' }),
      isTold: Type.Boolean({ description: 'Who has sent it reads it' }),
    }),
  ),
})
export type TeamSheet = Static<typeof TeamSheet>

/** What somebody has written in it, with only the columns that count. */
export const SheetToFillIn = Type.Object(
  {
    columns: Type.Array(Type.String({ maxLength: 200 }), { minItems: 1, maxItems: 500, uniqueItems: true }),
    rows: Type.Array(
      Type.Object(
        {
          number: Type.String({ maxLength: 100 }),
          cells: Type.Array(
            Type.Unsafe<string | number | boolean | null>({
              type: ['string', 'number', 'boolean', 'null'],
              maxLength: 40_000,
            }),
            { maxItems: 500, description: 'One for each column. Nothing if it is blank' },
          ),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: mostSheetRows },
    ),
    seen: Type.Optional(
      Type.String({
        maxLength: 100,
        description:
          'To keep it: the one that came with what would change. Without it, or if something is not as it was, nothing is kept',
      }),
    ),
  },
  { additionalProperties: false },
)
export type SheetToFillIn = Static<typeof SheetToFillIn>

/** What changes, or what would change, with a spreadsheet. */
export const FilledSheet = Type.Object({
  isSaved: Type.Boolean(),
  seen: Type.String({ description: 'To keep just this' }),
  total: Type.Integer({ description: 'The submissions that change' }),
  changes: Type.Array(
    Type.Object({
      number: Type.String(),
      changed: Type.Array(
        Type.Object({
          label: Type.String(),
          before: Type.Optional(Type.Array(Type.String())),
          after: Type.Optional(Type.Array(Type.String())),
        }),
      ),
    }),
    { description: 'The first ones' },
  ),
  same: Type.Integer({ description: 'The ones that stay as they are' }),
  unknown: Type.Array(Type.String(), { description: 'The numbers that are of no submission' }),
  wrong: Type.Integer({ description: 'How many things are wrong. With one, nothing is kept' }),
  problems: Type.Array(
    Type.Object({
      row: Type.Integer({ description: 'Its place in what was sent, from 0' }),
      number: Type.String(),
      label: Type.Optional(Type.String({ description: 'The question. Nothing if it is the whole row' })),
      problem: Type.String({ description: 'What is wrong, to be read' }),
    }),
    { description: 'The first ones' },
  ),
})
export type FilledSheet = Static<typeof FilledSheet>
