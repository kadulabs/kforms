import { Type, type Static } from 'typebox'
import { FormToAnswer } from './doubt.ts'
import { RequestState } from './managed-submission.ts'

/** Which ones are seen: of all its forms, or only of one. */
export const InboxQuery = Type.Object({
  form: Type.Optional(Type.String({ description: 'The address of one of its forms' })),
  page: Type.Optional(Type.Integer({ minimum: 1 })),
})
export type InboxQuery = Static<typeof InboxQuery>

/** A request that somebody has to review. */
export const RequestToReview = Type.Object({
  number: Type.String(),
  slug: Type.String({ description: 'The address of its form' }),
  title: Type.String({ description: 'Of its form' }),
  submittedAt: Type.String({ format: 'date-time' }),
  state: RequestState,
  person: Type.Optional(Type.String({ description: 'The name of who has sent it, if it is known' })),
  by: Type.Optional(
    Type.Union([Type.Object({ isYou: Type.Literal(true) }), Type.Object({ name: Type.String() })], {
      description: 'Who has begun to review it',
    }),
  ),
  isLate: Type.Optional(
    Type.Literal(true, { description: 'Who has sent it had to correct it, and has not done it in time' }),
  ),
  isCorrected: Type.Optional(
    Type.Literal(true, { description: 'Who has sent it has just corrected what it was asked for' }),
  ),
  hasWritten: Type.Optional(
    Type.Literal(true, {
      description:
        'Who has sent it has written something that nobody has answered. It can be already decided',
    }),
  ),
})
export type RequestToReview = Static<typeof RequestToReview>

/** What somebody has to review, from what has waited the most. */
export const Inbox = Type.Object({
  forms: Type.Array(
    Type.Object({
      slug: Type.String(),
      title: Type.String(),
      toReview: Type.Integer({ description: 'How many of its requests somebody has to review' }),
      waiting: Type.Integer({ description: 'And how many wait for who has sent them to correct them' }),
    }),
    { description: 'All the ones of this person that are requests, by their title' },
  ),
  doubts: Type.Array(FormToAnswer, {
    description: 'The ones in which somebody has asked something that nobody has answered',
  }),
  form: Type.Optional(Type.String({ description: 'The only one that is seen' })),
  requests: Type.Array(RequestToReview),
  page: Type.Integer(),
  pageSize: Type.Integer(),
})
export type Inbox = Static<typeof Inbox>
