import { Form } from '@kforms/core'
import { Type, type Static } from 'typebox'

/** What somebody has sent with its account, in the list of all of them. */
export const OwnSubmission = Type.Object({
  number: Type.String(),
  submittedAt: Type.String({ format: 'date-time' }),
  title: Type.String({ description: 'The one that the form had' }),
})
export type OwnSubmission = Static<typeof OwnSubmission>

export const OwnSubmissionList = Type.Object({
  submissions: Type.Array(OwnSubmission, { description: 'The last ones first' }),
})
export type OwnSubmissionList = Static<typeof OwnSubmissionList>

/** One, with what is needed to read it as it was answered. */
export const AnsweredForm = Type.Object({
  number: Type.String(),
  submittedAt: Type.String({ format: 'date-time' }),
  form: Form,
  answers: Type.Record(Type.String(), Type.Unknown()),
})
export type AnsweredForm = Static<typeof AnsweredForm>
