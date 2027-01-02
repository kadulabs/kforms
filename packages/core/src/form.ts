import { type Static, type TSchema, Type } from 'typebox'
import { showIf, Target } from './questions/branches.ts'
import { languagePattern } from './languages.ts'
import { FormLook } from './look.ts'
import { type Question, questionTypes } from './questions/index.ts'
import { formatOf } from './questions/format.ts'
import { Id } from './questions/id.ts'
import { Letter, mostLetters } from './letter.ts'
import { Documents } from './questions/document.ts'
import { Image } from './questions/image.ts'
import { Video } from './questions/video.ts'
import { Label, LongText } from './questions/type.ts'
import { mostOwnStates, OwnState } from './request.ts'
import { Translations } from './translations.ts'

/** The version of the format. When it changes, what is written with the previous ones is converted when it is read. */
export const schemaVersion = 1

/** What a block can be, besides a part of a page. */
export const notices = ['warning', 'stop'] as const
export type Notice = (typeof notices)[number]

const strict = { additionalProperties: false }

const blocksWith = <Question extends TSchema>(Question: Question) =>
  Type.Array(
    Type.Object(
      {
        id: Id,
        title: Type.Optional(Label),
        description: Type.Optional(LongText),
        /** What only some need to know. It is closed until somebody asks for it. */
        moreHelp: Type.Optional(LongText),
        format: formatOf(['description', 'moreHelp']),
        image: Type.Optional(Image),
        video: Type.Optional(Video),
        documents: Type.Optional(Documents),
        showIf,
        /** It says something that matters to who sees it. With `stop`, they cannot go on, nor send the form. */
        notice: Type.Optional(Type.Enum([...notices])),
        /** Each person sees its questions in another order. */
        shuffle: Type.Optional(Type.Boolean()),
        questions: Type.Array(Question),
      },
      strict,
    ),
  )

const formWith = <Question extends TSchema>(Question: Question) =>
  Type.Object(
    {
      schemaVersion: Type.Literal(schemaVersion),
      /** The language of its texts, such as `es` or `es-MX`. */
      language: Type.String({ pattern: languagePattern }),
      title: Label,
      /** One line, to choose it in a list. */
      summary: Type.Optional(Label),
      description: Type.Optional(LongText),
      format: formatOf(['description']),
      /** The part of the university that looks after it. */
      responsible: Type.Optional(Label),
      /** Who should answer it. */
      audience: Type.Optional(Label),
      /** Where to ask: an address of mail, a telephone… */
      contact: Type.Optional(Label),
      /** What the data that it asks for is going to be used for. */
      purpose: Type.Optional(Label),
      /** How long the data is kept. It is only said: nothing is deleted by itself. */
      retention: Type.Optional(Label),
      /** Who answers sees the number of each question. */
      numbered: Type.Optional(Type.Boolean()),
      /** Who answers does not see which pages there are, only how many questions. */
      hideSteps: Type.Optional(Type.Boolean()),
      /** Its questions can have points and right answers. Without it, the ones that they have are only kept. */
      quiz: Type.Optional(Type.Boolean()),
      /** Somebody reviews what arrives, to accept it or not, and who has sent it sees in what state it is. */
      request: Type.Optional(Type.Boolean()),
      /** The names that it gives to some of those states. Without them, they are the usual ones. */
      requestStates: Type.Optional(Type.Array(OwnState, { maxItems: mostOwnStates })),
      look: Type.Optional(FormLook),
      pages: Type.Array(
        Type.Object(
          {
            id: Id,
            title: Label,
            description: Type.Optional(LongText),
            moreHelp: Type.Optional(LongText),
            format: formatOf(['description', 'moreHelp']),
            showIf,
            goTo: Type.Optional(Target),
            blocks: blocksWith(Question),
          },
          strict,
        ),
        { minItems: 1 },
      ),
      /**
       * What the unit fills in of each submission when it has already arrived. It is not with the pages, so that nothing of it is
       * ever with what who answers receives.
       */
      team: Type.Optional(
        Type.Object(
          {
            id: Id,
            title: Label,
            description: Type.Optional(LongText),
            moreHelp: Type.Optional(LongText),
            format: formatOf(['description', 'moreHelp']),
            blocks: blocksWith(Question),
          },
          strict,
        ),
      ),
      /** What is written with what each submission says. Who answers does not receive it with the form, but already written. */
      letters: Type.Optional(Type.Array(Letter, { maxItems: mostLetters })),
      /** Its texts in other languages, by the code of each one. */
      translations: Type.Optional(Translations),
    },
    strict,
  )

/** The form, without looking inside the questions: each one is checked with its type, to say what is wrong. */
export const Outline = formWith(Type.Unknown())

/** The whole form, for the routes of the API. */
export const Form = Type.Unsafe<Form>(
  formWith(Type.Union(Object.values(questionTypes).map(({ schema }) => schema))),
)

type OutlinePage = Static<typeof Outline>['pages'][number]
export type Block = Omit<OutlinePage['blocks'][number], 'questions'> & { questions: Question[] }
export type Page = Omit<OutlinePage, 'blocks'> & { blocks: Block[] }
export type Form = Omit<Static<typeof Outline>, 'pages' | 'team'> & { pages: Page[]; team?: Page }

/** All the questions, in the order in which they are seen. */
export const questionsOf = (pages: Page[]): Question[] =>
  pages.flatMap(({ blocks }) => blocks.flatMap(({ questions }) => questions))

/** The pages, and then what the unit fills in, if there is something. */
export const everyPage = ({ pages, team }: Pick<Form, 'pages' | 'team'>): Page[] =>
  team ? [...pages, team] : pages

/** The same form, with another thing in each one of them. */
export const inEveryPage = <Each extends Pick<Form, 'pages' | 'team'>>(
  form: Each,
  change: (page: Page) => Page,
): Each => ({ ...form, pages: form.pages.map(change), ...(form.team && { team: change(form.team) }) })

/** Without what the unit fills in, nor what is written with it, for who answers. */
export function withoutTeam<Each extends Partial<Form>>(form: Each): Each {
  const { team: _team, letters: _letters, ...rest } = form
  return rest as Each
}
