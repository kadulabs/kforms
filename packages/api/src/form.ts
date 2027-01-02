import { languagePattern, OfferedScore, Outline } from '@kaduforms/core'
import { Type, type Static } from 'typebox'
import { Doubts } from './doubt.ts'
import { WrittenForm } from './written-form.ts'

/** What the owner of a form says apart from it, in the other languages that it has. What is not here is not translated. */
export const MessageIn = Type.Record(
  Type.String({ pattern: languagePattern }),
  Type.String({ maxLength: 1000 }),
  { additionalProperties: false, description: 'The same message in other languages, by their code' },
)

/** What is read in a list. */
export const FormSummary = Type.Object({
  slug: Type.String({ description: 'Its address, after the name of the server' }),
  ...Type.Pick(Outline, ['language', 'title', 'summary', 'translations']).properties,
})
export type FormSummary = Static<typeof FormSummary>

/** The ones of the home page, for who asks. */
export const FormList = Type.Object({
  forms: Type.Array(
    Type.Object({
      ...FormSummary.properties,
      section: Type.Optional(Type.String({ description: 'The address of the one in which it is' })),
    }),
  ),
  sections: Type.Array(
    Type.Object({ slug: Type.String(), name: Type.String(), summary: Type.Optional(Type.String()) }),
    { description: 'The ones that have any of those forms, by their name' },
  ),
})
export type FormList = Static<typeof FormList>

/** Who is going to answer, if the form asks for the account. */
export const Respondent = Type.Object({
  id: Type.String(),
  name: Type.String(),
  email: Type.String(),
  isAnonymous: Type.Boolean({ description: 'Then its name is not kept with the submission' }),
  isOnce: Type.Boolean({ description: 'Then it is kept that it has answered, apart from the submission' }),
})
export type Respondent = Static<typeof Respondent>

/** When it can be answered. What has no date is done by hand. */
export const Term = Type.Object({
  opensAt: Type.Optional(Type.String({ format: 'date-time' })),
  closesAt: Type.Optional(Type.String({ format: 'date-time' })),
})
export type Term = Static<typeof Term>

/** What is said of the score before answering. Nothing if it is not a questionnaire. */
export const score = Type.Optional(OfferedScore)

export const helpOf = Type.Optional(
  Type.Integer({
    description: 'The first version with the same questions, if only the help has changed since then',
  }),
)

/** A form to answer it. */
export const PublishedForm = Type.Object({
  slug: Type.String(),
  version: Type.Integer(),
  helpOf,
  form: WrittenForm,
  score,
  closesAt: Type.Optional(Term.properties.closesAt),
  respondent: Type.Optional(Respondent),
  /** Nothing if it does not take them. */
  doubts: Type.Optional(Doubts),
})
export type PublishedForm = Static<typeof PublishedForm>

/** What is said of a form without its questions. */
const About = Type.Pick(Outline, [
  'language',
  'title',
  'description',
  'format',
  'audience',
  'responsible',
  'contact',
  'purpose',
  'retention',
  'look',
  'translations',
])

/** A form that has to be answered in some minutes, for who has not begun yet, or not in this browser. */
export const TimedForm = Type.Object({
  slug: Type.String(),
  minutes: Type.Integer({ description: 'Since somebody begins' }),
  available: Type.Integer({
    description: 'The ones that there are if it is now: less, if the form is closed before that',
  }),
  closesAt: Type.Optional(Term.properties.closesAt),
  respondent: Type.Optional(Respondent),
  attempt: Type.Optional(
    Type.String({ description: 'The one that this person has begun with its name, in any browser' }),
  ),
  score,
  ...About.properties,
})
export type TimedForm = Static<typeof TimedForm>

/** What is said of a form to who cannot answer it now. */
export const RefusedForm = Type.Object({
  slug: Type.String(),
  reason: Type.Enum(
    [
      'suspended',
      'closed_by_institution',
      'closed',
      'delivered',
      'not_open_yet',
      'not_signed_in',
      'not_allowed',
      'already_answered',
      'full',
      'complete',
    ],
    {
      description:
        'In the first two, who runs the installation has stopped it: only its title is said. A delivered one is not answered by anybody: each person reads there what it has been given. In a full one, there are no places left in something that everybody has to choose, and a complete one has already received what it was waiting for',
    },
  ),
  isAnonymous: Type.Optional(
    Type.Boolean({ description: 'For who has not signed in yet: whether its name will be kept' }),
  ),
  ...Term.properties,
  message: Type.Optional(Type.String({ description: 'Of a closed one, what its owner says' })),
  messageIn: Type.Optional(MessageIn),
  own: Type.Optional(
    Type.Object(
      {
        number: Type.String(),
        submittedAt: Type.String({ format: 'date-time' }),
        canChange: Type.Boolean(),
      },
      { description: 'For who has already answered, what it sent. Not if it was anonymous' },
    ),
  ),
  received: Type.Optional(
    Type.Array(Type.Object({ number: Type.String(), submittedAt: Type.String({ format: 'date-time' }) }), {
      description: 'What who has signed in has been given, from the last one to the first one',
    }),
  ),
  personId: Type.Optional(
    Type.String({ description: 'Who asks for it, if it has signed in and the form asks for the account' }),
  ),
  isMaybeRunning: Type.Optional(
    Type.Boolean({
      description:
        'For who has already answered: with a time limit and without its name, it can be half done in another browser',
    }),
  ),
  account: Type.Optional(
    Type.String({
      description:
        'The address that it has signed in with, for who is not in its list or has been given nothing with another one',
    }),
  ),
  ...About.properties,
})
export type RefusedForm = Static<typeof RefusedForm>
