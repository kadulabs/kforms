import { Score } from '@kaduforms/core'
import { Type, type Static } from 'typebox'
import { OwnMessage } from './conversation.ts'
import { OwnDoubt } from './doubt.ts'
import { LetterTitle } from './letter.ts'
import { LinkedSubmission } from './linked-submission.ts'
import { FormSummary, PublishedForm, Term } from './form.ts'
import { Asked, RequestState } from './managed-submission.ts'
import { NextForm } from './next-form.ts'
import { Submission } from './submission.ts'
import { WrittenForm } from './written-form.ts'

/** What somebody knows of the score of what it has sent. */
export const OwnScore = Type.Enum(['ready', 'partly', 'waiting'], {
  description:
    'All of it, only what does not have to be corrected by a person, or nothing until somebody publishes it',
})
export type OwnScore = Static<typeof OwnScore>

/** In which state a request is, for who has sent it. What it says is in the language in which it was answered. */
export const OwnState = Type.Object({
  ...RequestState.properties,
  until: Type.Optional(
    Type.String({ format: 'date-time', description: 'Until when it can be corrected, if it has been asked' }),
  ),
})
export type OwnState = Static<typeof OwnState>

const Own = Type.Object({
  number: Type.String(),
  submittedAt: Type.String({ format: 'date-time' }),
  isReceived: Type.Optional(
    Type.Literal(true, { description: 'Its person has not sent it: who manages the form has written it' }),
  ),
  changes: Type.Enum(['never', 'open', 'over'], {
    description: 'Whether it can be changed: the form does not let it, it can be done now, or not any more',
  }),
  closesAt: Type.Optional(Term.properties.closesAt),
  /** Nothing if it has none, or if it is never told. */
  scoreState: Type.Optional(OwnScore),
  /** Only if it is a request. */
  state: Type.Optional(OwnState),
})

/** What somebody has sent with its account, in the list of all of them. */
export const OwnSubmission = Type.Object({
  ...Own.properties,
  title: Type.String({ description: 'The one that the form had, in the language in which it was answered' }),
  language: Type.String({ description: 'The one of the title' }),
})
export type OwnSubmission = Static<typeof OwnSubmission>

/** A form in which something that somebody is in charge of has not arrived. */
export const MissingForm = Type.Object({
  ...FormSummary.properties,
  closesAt: Type.Optional(Type.String({ format: 'date-time', description: 'Until when it can be sent' })),
  options: Type.Array(
    Type.Object({
      label: Type.String(),
      key: Type.String({ description: 'Where the translations say its label' }),
      given: Type.String({
        description: 'What goes after `#` in the address of the form, so that it is already chosen',
      }),
    }),
  ),
})
export type MissingForm = Static<typeof MissingForm>

/** Something that somebody has asked about a form, in the list of all that is its own. */
export const AskedDoubt = Type.Object({
  ...OwnDoubt.properties,
  title: Type.String({ description: 'The one of the form, in the language in which it was asked' }),
  language: Type.String({ description: 'The one of the title' }),
  about: Type.Optional(
    Type.String({ description: 'The name of what it is about. Nothing if it is about all of it' }),
  ),
  slug: Type.Optional(Type.String({ description: 'The address of the form, if it can be answered now' })),
})
export type AskedDoubt = Static<typeof AskedDoubt>

export const OwnSubmissionList = Type.Object({
  submissions: Type.Array(OwnSubmission, { description: 'The last ones first' }),
  missing: Type.Optional(Type.Array(MissingForm, { description: 'The one that closes before, first' })),
  doubts: Type.Optional(
    Type.Array(AskedDoubt, { description: 'First, the one that has been asked or answered last' }),
  ),
  filesSize: Type.Optional(
    Type.Integer({ description: 'What the files of all of them take up, in bytes, if there are any' }),
  ),
})
export type OwnSubmissionList = Static<typeof OwnSubmissionList>

const answers = Type.Record(Type.String(), Type.Unknown(), {
  description: 'By the identifier of each question',
})

/** Nothing if the form only had one. */
const language = Type.Optional(Type.String({ description: 'The one in which it was answered' }))

/** What somebody has to correct of what it has sent. */
export const Correction = Type.Object({
  asked: Asked,
  message: Type.Optional(Type.String({ description: 'Of all of it together' })),
  until: Type.String({ format: 'date-time' }),
})
export type Correction = Static<typeof Correction>

/** One, with what is needed to read it as it was answered. */
export const AnsweredForm = Type.Object({
  ...Own.properties,
  changedAt: Type.Optional(Type.String({ format: 'date-time', description: 'The last time' })),
  /** With what it can know of the right answers, if it has a score. */
  form: WrittenForm,
  score: Type.Optional(Score),
  comment: Type.Optional(Type.String({ description: 'What who has corrected it says' })),
  comments: Type.Optional(
    Type.Record(Type.String(), Type.String(), { description: 'The same, of each question' }),
  ),
  stateChanges: Type.Optional(
    Type.Array(
      Type.Object({
        ...OwnState.properties,
        at: Type.String({ format: 'date-time' }),
        message: Type.Optional(
          Type.String({
            description:
              'What who reviews it says, or what its own person said when it corrected it or withdrew it',
          }),
        ),
        asked: Type.Optional(Asked),
        isYours: Type.Optional(
          Type.Boolean({ description: 'It is who has sent it who did it: it corrected it, or withdrew it' }),
        ),
      }),
      { description: 'In which ones it has been, from the last one to the first one' },
    ),
  ),
  amendments: Type.Optional(
    Type.Array(
      Type.Object({
        at: Type.String({ format: 'date-time' }),
        reason: Type.String(),
        changed: Type.Array(
          Type.Object({
            label: Type.String(),
            before: Type.Optional(Type.Array(Type.String())),
            after: Type.Optional(Type.Array(Type.String())),
          }),
          { description: 'Nothing before if it was not answered, or after if it is now blank' },
        ),
      }),
      {
        description:
          'What who reviews it has corrected, from the last time to the first one, in the language in which it was answered',
      },
    ),
  ),
  correction: Type.Optional(
    Type.Object(
      {
        ...Correction.properties,
        isOver: Type.Boolean({ description: 'It can no longer be corrected' }),
      },
      { description: 'Only while it waits for it' },
    ),
  ),
  canWithdraw: Type.Optional(
    Type.Boolean({ description: 'Who has sent it can say that it no longer wants it' }),
  ),
  messages: Type.Optional(
    Type.Array(OwnMessage, {
      description: 'What who reviews it and its person have written to each other, from the first one',
    }),
  ),
  canWrite: Type.Optional(Type.Boolean({ description: 'Its person can write something to who reviews it' })),
  again: Type.Optional(
    Type.Object(
      {
        slug: Type.String({ description: 'The address of the form' }),
        personId: Type.Optional(
          Type.String({ description: 'The one that it has in its form, if it asks for the account' }),
        ),
      },
      { description: 'Who has sent it can send another one now, that begins with these answers' },
    ),
  ),
  letters: Type.Optional(Type.Array(LetterTitle, { description: 'The ones that can be read now' })),
  next: Type.Optional(Type.Array(NextForm, { description: 'Other forms that can be answered now after it' })),
  follows: Type.Optional(LinkedSubmission),
  followedBy: Type.Optional(
    Type.Array(LinkedSubmission, { description: 'The first one that was sent, first' }),
  ),
  told: Type.Optional(
    Type.Array(Type.Object({ label: Type.String(), lines: Type.Array(Type.String()) }), {
      description:
        'What the unit has filled in for who has sent it, in the language in which it was answered',
    }),
  ),
  answers,
  language,
})
export type AnsweredForm = Static<typeof AnsweredForm>

/** What is said of one, for who opens its link: its score, if it is published, or in which state it is. */
export const Reply = Type.Omit(AnsweredForm, ['changes', 'closesAt', 'scoreState', 'state'])
export type Reply = Static<typeof Reply>

/** The link of a request that is now part of another one. */
export const JoinedRequest = Type.Object({
  error: Type.Literal('joined'),
  number: Type.String({ description: 'The one that it had' }),
  into: Type.String({ description: 'The one of the request where it is now' }),
  address: Type.Optional(
    Type.String({ description: 'Where it can be read, if it is known that it is of the same person' }),
  ),
})
export type JoinedRequest = Static<typeof JoinedRequest>

/** One, with what is needed to answer it again. */
export const ChangeableForm = Type.Object({
  ...Type.Omit(PublishedForm, ['respondent']).properties,
  number: Type.String(),
  submittedAt: Type.String({ format: 'date-time' }),
  isNewVersion: Type.Boolean({ description: 'The form does not ask the same as the one that was answered' }),
  correction: Type.Optional(Correction),
  answers,
  language,
})
export type ChangeableForm = Static<typeof ChangeableForm>

/** What is sent to change it: all of it, also what stays the same. */
export const SubmissionChange = Type.Object({
  version: PublishedForm.properties.version,
  helpOf: PublishedForm.properties.helpOf,
  answers,
  language: Submission.properties.language,
  message: Type.Optional(
    Type.String({ maxLength: 2000, description: 'For who reviews it, when it is to correct it' }),
  ),
})
export type SubmissionChange = Static<typeof SubmissionChange>

/** Who has sent a request no longer wants it. */
export const Withdrawal = Type.Object({
  message: Type.Optional(Type.String({ maxLength: 2000, description: 'For who reviews it' })),
})
export type Withdrawal = Static<typeof Withdrawal>

export const ChangeReceipt = Type.Object({
  isCorrected: Type.Optional(Type.Boolean({ description: 'It was asked for, and it is reviewed again' })),
  copyTo: Type.Optional(
    Type.String({ description: 'The address where a copy is going to arrive, if there is one' }),
  ),
})
export type ChangeReceipt = Static<typeof ChangeReceipt>
