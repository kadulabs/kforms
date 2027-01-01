import { Type, type Static } from 'typebox'
import { FormState } from './state.ts'
import { WrittenForm } from './written-form.ts'

/** What somebody finds strange in a form. */
export const ReportReason = Type.Enum(['passwords', 'impostor', 'personal', 'offensive', 'other'], {
  description:
    'It asks for passwords or for data of the bank, somebody pretends to be another one, it asks for personal data without saying what for, it is offensive, or something else',
})
export type ReportReason = Static<typeof ReportReason>

const Told = Type.Object({
  reasons: Type.Array(ReportReason, { minItems: 1, maxItems: 5, uniqueItems: true }),
  details: Type.Optional(Type.String({ maxLength: 1000, description: 'It is needed for something else' })),
  email: Type.Optional(Type.String({ maxLength: 254, description: 'To ask something to who tells it' })),
})

/** To tell who runs the installation that a form looks like a trick. */
export const NewReport = Type.Object({
  key: Type.String({
    format: 'uuid',
    description: 'The browser makes it. If it is sent again, it takes the place of what it had told',
  }),
  ...Told.properties,
})
export type NewReport = Static<typeof NewReport>

/** What has been decided about a form that somebody has told about. */
export const ReviewStatus = Type.Enum(['pending', 'fine', 'suspended', 'closed'], {
  description:
    'Nothing yet, that there is nothing wrong with it, that nobody can answer it while it is reviewed, or never more. If somebody tells again one that was fine, it is pending',
})
export type ReviewStatus = Static<typeof ReviewStatus>

/** A form that somebody has told about, in the list of who runs the installation. */
export const ReportedForm = Type.Object({
  slug: Type.String(),
  title: Type.String(),
  state: FormState,
  status: ReviewStatus,
  /** The one that is told most. */
  reason: ReportReason,
  reports: Type.Integer({ description: 'How many times it has been told' }),
  lastToldAt: Type.String({ format: 'date-time' }),
  owner: Type.String({ description: 'The name of whose it is: a person, or a group' }),
  isOfGroup: Type.Boolean(),
})
export type ReportedForm = Static<typeof ReportedForm>

export const ReportedFormList = Type.Object({
  forms: Type.Array(ReportedForm, { description: 'First, the ones that have been told more times' }),
})
export type ReportedFormList = Static<typeof ReportedFormList>

export const Report = Type.Object({ ...Told.properties, toldAt: Type.String({ format: 'date-time' }) })
export type Report = Static<typeof Report>

/** Something that who runs the installation has done with a form. */
export const ReviewAction = Type.Object({
  what: Type.Enum(['fine', 'suspended', 'opened', 'closed']),
  by: Type.String({ description: 'The name of who did it' }),
  at: Type.String({ format: 'date-time' }),
  message: Type.Optional(Type.String({ description: 'What its owner was told' })),
})
export type ReviewAction = Static<typeof ReviewAction>

/** What can be said to the owner of a form, by email and in the form. */
export const longestMessage = 500

/** All that helps to decide about one. Of what it has received, only how much. */
export const FormToReview = Type.Object({
  ...ReportedForm.properties,
  ownerEmail: Type.Optional(Type.String({ description: 'If it has been checked that it is its own' })),
  createdAt: Type.String({ format: 'date-time' }),
  isDelivered: Type.Boolean({ description: 'Nobody answers it: who manages it writes one for each person' }),
  needsAccount: Type.Boolean(),
  isLimited: Type.Boolean({ description: 'Only who is in a list can answer' }),
  submissions: Type.Integer(),
  lastSubmissionAt: Type.Optional(Type.String({ format: 'date-time' })),
  others: Type.Integer({ description: 'How many more forms its owner has' }),
  form: WrittenForm,
  told: Type.Array(Report, { description: 'From the last one to the first one' }),
  hidesSubmissions: Type.Boolean({
    description: 'Nobody can see what it has received. Only if it is stopped',
  }),
  writesTo: Type.Array(Type.String(), {
    description:
      'The names of who receives an email when it is stopped or opened again. Nobody, if they have no address that has been checked or there is no server of email',
  }),
  actions: Type.Array(ReviewAction, { description: 'From the last one to the first one' }),
})
export type FormToReview = Static<typeof FormToReview>

/** What is decided about one. */
export const Decision = Type.Object({
  status: ReviewStatus,
  from: Type.Enum(['pending', 'fine', 'suspended', 'closed'], {
    description: 'How it was for who decides. If it is not like that any more, nothing is decided',
  }),
  seen: Type.Optional(
    Type.Integer({
      description: 'How many reports had been read. If there are others by then, nothing is decided',
    }),
  ),
  message: Type.Optional(
    Type.String({ maxLength: longestMessage, description: 'For its owner. To close it, it is needed' }),
  ),
  hidesSubmissions: Type.Optional(
    Type.Boolean({ description: 'To suspend it: its owner does not see what it has received' }),
  ),
})
export type Decision = Static<typeof Decision>
