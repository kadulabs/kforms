import { Type, type Static } from 'typebox'
import { FormSummary } from './form.ts'
import { RequestState } from './managed-submission.ts'
import { FormState } from './state.ts'
import { WrittenForm } from './written-form.ts'

/** More would be a menu, and not what goes next. */
export const mostNextForms = 5

/** A form that is offered to who has sent another one. */
export const NextForm = Type.Object({
  ...FormSummary.properties,
  personId: Type.Optional(
    Type.String({
      description: 'The one that its person has in it, if it asks for the account and it is known',
    }),
  ),
  answers: Type.Record(Type.String(), Type.Unknown(), {
    description: 'What is already answered when it is opened, by the identifier of each question',
  }),
  after: Type.Optional(
    Type.String({
      format: 'uuid',
      description: 'What has to be said when it is sent, to link both submissions. Nothing if they cannot be',
    }),
  ),
})
export type NextForm = Static<typeof NextForm>

const states = Type.Optional(
  Type.Array(Type.String({ maxLength: 64 }), {
    minItems: 1,
    maxItems: 30,
    description: 'Of a request, in which ones it is offered. Nothing: as soon as it is sent',
  }),
)
const brought = Type.Record(Type.String({ maxLength: 64 }), Type.String({ maxLength: 64 }), {
  maxProperties: 1000,
  description:
    'With what each question begins, by its identifier: a question of the form before, or `submissionNumber`, its number',
})

/** What is decided of one of them. */
export const NextFormChoice = Type.Object({ states, brought }, { additionalProperties: false })
export type NextFormChoice = Static<typeof NextFormChoice>

/** The ones of a form, for who can change it. */
export const NextFormList = Type.Object({
  next: Type.Array(
    Type.Object({
      slug: Type.String(),
      title: Type.String(),
      state: FormState,
      states: Type.Optional(Type.Array(RequestState)),
      brought: Type.Integer({ description: 'How many questions begin with something' }),
    }),
  ),
})
export type NextFormList = Static<typeof NextFormList>

/** What is needed to decide with what it begins. */
export const NextFormDraft = Type.Object({
  form: WrittenForm,
  next: WrittenForm,
  isHidden: Type.Optional(
    Type.Literal(true, {
      description: 'Of the next one only its title is said: it is not published, and who asks cannot see it',
    }),
  ),
  state: FormState,
  unlinked: Type.Optional(
    Type.Union([Type.Literal('anonymous'), Type.Literal('account'), Type.Literal('time-limit')], {
      description:
        'Why both submissions will not be linked: one is anonymous, only one of them keeps who sends it, or the next one has a time limit',
    }),
  ),
  states: Type.Array(RequestState, { description: 'All the ones of a request. None if it is not one' }),
  choice: Type.Optional(NextFormChoice),
})
export type NextFormDraft = Static<typeof NextFormDraft>
