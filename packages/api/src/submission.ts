import { Type, type Static } from 'typebox'

/** What is sent when a form is finished. */
export const Submission = Type.Object({
  version: Type.Integer({
    minimum: 1,
    maximum: 2_147_483_647,
    description: 'The version of the form that was open',
  }),
  key: Type.String({
    format: 'uuid',
    description: 'It is chosen before sending. If it is repeated, there is only one submission',
  }),
  answers: Type.Record(Type.String(), Type.Unknown(), { description: 'By the identifier of each question' }),
})
export type Submission = Static<typeof Submission>

export const Receipt = Type.Object({
  number: Type.String({ description: 'To ask about the submission' }),
  submittedAt: Type.String({ format: 'date-time' }),
})
export type Receipt = Static<typeof Receipt>
