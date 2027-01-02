import { Type, type Static } from 'typebox'
import { Term, TimedForm } from './form.ts'

/** How many can be sent at once. How many in a day is of each installation. */
export const mostEmails = 10_000

const emails = Type.Array(Type.String({ maxLength: 254 }), { minItems: 1, maxItems: mostEmails })

/** What the owner of a form writes. The rest of the email is always there: what it is about, until when, and how to answer. */
export const Mailing = Type.Object({
  subject: Type.String({ minLength: 1, maxLength: 200, pattern: '\\S' }),
  message: Type.String({ maxLength: 3000 }),
})
export type Mailing = Static<typeof Mailing>

export const NewInvitations = Type.Object({ emails, ...Mailing.properties })
export type NewInvitations = Static<typeof NewInvitations>

/** To see it in one's own mailbox before sending it. */
export const TrialMailing = Type.Object({ isReminder: Type.Boolean(), ...Mailing.properties })
export type TrialMailing = Static<typeof TrialMailing>

export const SentTrial = Type.Object({ to: Type.String() })
export type SentTrial = Static<typeof SentTrial>

export const EmailsToCheck = Type.Object({ emails })
export type EmailsToCheck = Static<typeof EmailsToCheck>

/** Before inviting anybody. The rest can be invited. */
export const EmailCheck = Type.Object({
  invited: Type.Array(Type.String(), {
    description: 'They have already been invited, and will not be again',
  }),
  notAllowed: Type.Array(Type.String(), {
    description: 'They are not in the list of who can answer, if there is one',
  }),
})
export type EmailCheck = Static<typeof EmailCheck>

/** What the page to write one begins with. */
export const MailingProposal = Type.Object({
  from: Type.String({ description: 'Who sends it, for who reads it' }),
  ...Mailing.properties,
  allowed: Type.Array(Type.String(), { description: 'The addresses of the list of who can answer' }),
  groups: Type.Integer({
    description: 'How many groups are in that list: the addresses of who is in them are not known',
  }),
  left: Type.Integer({ description: 'How many more can be invited today' }),
})
export type MailingProposal = Static<typeof MailingProposal>

/**
 * `sent` is of an anonymous form, where it is not said who has answered. The rest are of the ones that have not, or of all in an
 * anonymous one.
 */
export const InviteeState = Type.Enum(['answered', 'unanswered', 'sent', 'waiting', 'failed', 'opted_out'])
export type InviteeState = Static<typeof InviteeState>

export const EmailFailure = Type.Enum(['unknown', 'full', 'refused'], {
  description: 'Why it could not be sent: nobody has that address, its mailbox is full, or it was refused',
})
export type EmailFailure = Static<typeof EmailFailure>

/** Somebody that has been invited to answer. */
export const Invitee = Type.Object({
  id: Type.String(),
  email: Type.String(),
  state: InviteeState,
  failure: Type.Optional(EmailFailure),
  invitedAt: Type.Optional(Type.String({ format: 'date-time' })),
  remindedAt: Type.Optional(
    Type.String({
      format: 'date-time',
      description: 'Not of an anonymous form: it would say who had not answered',
    }),
  ),
})
export type Invitee = Static<typeof Invitee>

export const InvitationTable = Type.Object({
  isAnonymous: Type.Boolean({ description: 'Then only how many have answered is said, and not who' }),
  invited: Type.Integer({
    description: 'All of them. Of an anonymous form, also the ones that have been taken away',
  }),
  answered: Type.Optional(
    Type.Integer({
      description:
        'In an anonymous form, at least these: it goes up in steps of three, and with so few that it would say who it is not said',
    }),
  ),
  states: Type.Object({
    unanswered: Type.Optional(Type.Integer()),
    sent: Type.Optional(Type.Integer()),
    waiting: Type.Optional(Type.Integer()),
    failed: Type.Optional(Type.Integer()),
    opted_out: Type.Optional(Type.Integer()),
  }),
  sending: Type.Optional(
    Type.Object(
      {
        isReminder: Type.Boolean(),
        sent: Type.Optional(Type.Integer()),
        total: Type.Optional(
          Type.Integer({
            description: 'Not of the reminders of an anonymous form: it would say how many are missing',
          }),
        ),
      },
      { description: 'What is on its way' },
    ),
  ),
  canRemind: Type.Boolean({ description: 'Somebody received the last email more than a day ago' }),
  toRemind: Type.Optional(Type.Integer({ description: 'How many of them. Not in an anonymous form' })),
  invitees: Type.Array(Invitee, { description: 'The ones of the page, by their address' }),
  found: Type.Integer(),
  page: Type.Integer(),
  pageSize: Type.Integer(),
})
export type InvitationTable = Static<typeof InvitationTable>

export const InviteeQuery = Type.Object({
  state: Type.Optional(InviteeState),
  search: Type.Optional(Type.String({ maxLength: 254 })),
  page: Type.Optional(Type.Integer({ minimum: 1, maximum: 100_000 })),
})
export type InviteeQuery = Static<typeof InviteeQuery>

/** For who has been invited, of what it was invited to. */
export const Invitation = Type.Object({
  ...Type.Omit(TimedForm, ['minutes', 'available', 'respondent', 'attempt', 'closesAt']).properties,
  hasOptedOut: Type.Boolean({ description: 'It does not want more emails of this form' }),
  isClosed: Type.Boolean(),
  closesAt: Type.Optional(Term.properties.closesAt),
})
export type Invitation = Static<typeof Invitation>
