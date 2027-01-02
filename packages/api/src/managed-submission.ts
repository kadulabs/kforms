import { phases, usualStates, Verdict } from '@kaduforms/core'
import { Type, type Static } from 'typebox'
import { SubmissionEmail } from './by-email.ts'
import { RequestMessage } from './conversation.ts'
import { DeliveryNotice } from './delivery.ts'
import { EmailFailure } from './invitations.ts'
import { LetterTitle, WrittenLetter } from './letter.ts'
import { LinkedSubmission } from './linked-submission.ts'
import { WrittenForm } from './written-form.ts'

/** What they can be put in order by, besides the questions. No question has a capital letter in its identifier. */
export const byDate = 'submittedAt'
export const byChange = 'changedAt'
export const byNumber = 'submissionNumber'
export const byPersonName = 'personName'
export const byPersonEmail = 'personEmail'
export const byLanguage = 'answerLanguage'
export const byScore = 'quizScore'
export const byState = 'requestState'

/** In which state a request is. */
export const RequestState = Type.Object({
  id: Type.String({ description: 'The one that its form gives it, or the name of its kind' }),
  kind: Type.Enum([...usualStates], { description: 'The usual one that it is as' }),
  phase: Type.Enum([...phases], { description: 'Whether it is already decided' }),
  label: Type.Optional(Type.String({ description: 'Only if its form gives it a name' })),
  meaning: Type.Optional(Type.String({ description: 'For who has sent it, if its form says it' })),
  needsReason: Type.Optional(Type.Boolean({ description: 'Who has sent it has to read why' })),
})
export type RequestState = Static<typeof RequestState>
const stateId = Type.String({ maxLength: 64 })

/** Another request of the same person. */
const OtherRequest = Type.Object({
  number: Type.String(),
  submittedAt: Type.String({ format: 'date-time' }),
  state: RequestState,
})
export type OtherRequest = Static<typeof OtherRequest>

/** What is seen of the submissions of a form: all of these together, and by default all of them, the last ones first. */
export const SubmissionQuery = Type.Object({
  search: Type.Optional(Type.String({ maxLength: 200, description: 'Words that have to be in them' })),
  sort: Type.Optional(
    Type.String({
      maxLength: 129,
      description:
        '`submittedAt`, `changedAt`, `submissionNumber`, `personName`, `personEmail`, `answerLanguage`, `quizScore`, `requestState` or the identifier of a column',
    }),
  ),
  order: Type.Optional(Type.Union([Type.Literal('asc'), Type.Literal('desc')])),
  pile: Type.Optional(
    Type.Enum(['pending', 'corrected', 'unreleased', 'released', 'changed'], {
      description:
        'Of a questionnaire, the ones with something that a person has to correct, or the others: all of them, or by whether their score is published. With `changed`, the ones that have another score because what is right was changed later',
    }),
  ),
  state: Type.Optional(
    Type.String({
      maxLength: 64,
      description: 'Of a request, only the ones in the one with that identifier',
    }),
  ),
})
export type SubmissionQuery = Static<typeof SubmissionQuery>

export const SubmissionColumn = Type.Object({
  id: Type.String({
    description: 'The one of its question. In a scale each row is a column, and it is `question.row`',
  }),
  label: Type.String(),
  kind: Type.Union(
    [
      Type.Literal('number'),
      Type.Literal('day'),
      Type.Literal('time'),
      Type.Literal('text'),
      Type.Literal('file'),
    ],
    {
      description: 'The names of several files are separated by ` / `',
    },
  ),
  isOfTeam: Type.Optional(Type.Boolean({ description: 'The unit fills it in, and not who answers' })),
})
export type SubmissionColumn = Static<typeof SubmissionColumn>

/** When it was changed for the last time. Nothing if it never was. */
const changedAt = Type.Optional(Type.String({ format: 'date-time' }))

/** When its person began to answer. Nothing if it is not known. */
const startedAt = Type.Optional(Type.String({ format: 'date-time' }))

/** It was sent because the time was over: something that has to be answered can be missing. */
const isTimeOver = Type.Optional(Type.Boolean())

/** Who has sent it. Nothing if the form did not ask for the account, or if it was anonymous. */
const person = Type.Optional(Type.Object({ name: Type.String(), email: Type.String() }))

/** Nothing if it is its person who has sent it. */
const deliveredTo = Type.Optional(
  Type.String({ description: 'Whose it is, if who manages the form has written it. It may have no account' }),
)

/** Nothing if it did not arrive by email. */
const sender = Type.Optional(
  Type.Object(
    { name: Type.Optional(Type.String()), email: Type.String() },
    { description: 'Who sent it by email, as it says. Nobody has checked it' },
  ),
)

/** The one in which it was answered. Nothing if the form only had one. */
const language = Type.Optional(Type.String())

/** Whether who has sent it knows its score, with what a person has said of it. */
export const Release = Type.Enum(['released', 'unreleased'], {
  description: 'Nothing if its score is never told',
})
export type Release = Static<typeof Release>

/** How who has sent something reads its score, or in which state it is. */
export const Reader = Type.Enum(['account', 'link', 'nobody'], {
  description:
    'With its account, only with the link that it has or that arrives by email, or in no way: it is not known who it is, nor its email',
})
export type Reader = Static<typeof Reader>

export const SubmissionRow = Type.Object({
  number: Type.String(),
  submittedAt: Type.String({ format: 'date-time' }),
  changedAt,
  person,
  deliveredTo,
  sender,
  language,
  texts: Type.Array(Type.String(), { description: 'What is read in each column. Blank without an answer' }),
  score: Type.Optional(
    Type.Object(
      {
        points: Type.Number(),
        of: Type.Number({ description: 'With what is still to be corrected' }),
        pending: Type.Optional(Type.Integer({ minimum: 1, description: 'How many questions' })),
        before: Type.Optional(
          Type.Number({ description: 'The points that it had, if what is right was changed later' }),
        ),
      },
      { description: 'If it is of a questionnaire' },
    ),
  ),
  verdicts: Type.Optional(
    Type.Record(Type.String(), Verdict, { description: 'By column. Only the questions with points' }),
  ),
  release: Type.Optional(Release),
  canChangeRelease: Type.Optional(
    Type.Boolean({ description: 'Its score can be published, or hidden if it already is' }),
  ),
  state: Type.Optional(RequestState),
  correctUntil: Type.Optional(
    Type.String({
      format: 'date-time',
      description: 'Until when who has sent it can correct it, if it has been asked to',
    }),
  ),
  notes: Type.Optional(Type.Integer({ minimum: 1, description: 'How many have been written down of it' })),
  isUnanswered: Type.Optional(
    Type.Literal(true, { description: 'Who has sent it has written something that nobody has answered' }),
  ),
})
export type SubmissionRow = Static<typeof SubmissionRow>

export const SubmissionTable = Type.Object({
  columns: Type.Array(SubmissionColumn, {
    description: 'The questions of all the versions. First, the ones of the last one',
  }),
  hidden: Type.Array(Type.String(), {
    description:
      'The columns that who asks for it has chosen not to see. Also the date, the account and the language: `submittedAt`, `changedAt`, `personName`, `personEmail` and `answerLanguage`',
  }),
  hasChanges: Type.Boolean({ description: 'Some of them have been changed' }),
  hasPeople: Type.Boolean({ description: 'It is known who has sent some of them, or whose they are' }),
  hasEmails: Type.Optional(Type.Literal(true, { description: 'Some of them have arrived by email' })),
  discarded: Type.Optional(
    Type.Integer({
      description:
        'How many emails have arrived that did not look like a request. Only for who sees all that it receives, if there is some',
    }),
  ),
  hasLanguages: Type.Boolean({ description: 'Some of them could be answered in several languages' }),
  hasScores: Type.Boolean({ description: 'Some of them are of a questionnaire' }),
  untold: Type.Optional(
    Type.Integer({
      description:
        'Of all of them, how many have a person that nobody has told by email. Only if they can be told, and there is some',
    }),
  ),
  unreached: Type.Optional(
    Type.Object(
      {
        total: Type.Integer(),
        first: Type.Array(
          Type.Object({ number: Type.String(), email: Type.String(), failure: EmailFailure }),
        ),
      },
      {
        description:
          'Of all of them, the ones whose person could not be told by email. Only if there is some',
      },
    ),
  ),
  hasTeamSheet: Type.Optional(
    Type.Literal(true, { description: 'The unit can fill in something of many of them with a spreadsheet' }),
  ),
  piles: Type.Optional(
    Type.Object(
      {
        all: Type.Integer(),
        pending: Type.Optional(Type.Integer({ description: 'Only if a person corrects some question' })),
        corrected: Type.Optional(Type.Integer({ description: 'Only if no score is published' })),
        unreleased: Type.Optional(Type.Integer()),
        released: Type.Optional(Type.Integer()),
        changed: Type.Optional(Type.Integer({ description: 'Only if there is some' })),
      },
      {
        description:
          'Of the ones that have what is searched. Only if a person corrects some question, or publishes the scores, or if some score has changed',
      },
    ),
  ),
  states: Type.Optional(
    Type.Array(Type.Object({ ...RequestState.properties, total: Type.Integer() }), {
      description: 'Only of a request: how many of the ones that have what is searched are in each one',
    }),
  ),
  toRelease: Type.Optional(
    Type.Array(Type.String(), {
      description:
        'The numbers of the ones whose score can be published now, of the ones that have what is searched',
    }),
  ),
  toHide: Type.Optional(
    Type.Array(Type.String(), { description: 'The ones whose score is published, and can be hidden' }),
  ),
  readByLink: Type.Optional(
    Type.Array(Type.String(), {
      description:
        'Of the ones whose score can be published, the ones of who can only read it with the link that arrives by email',
    }),
  ),
  notRead: Type.Optional(
    Type.Array(Type.String(), {
      description: 'And the ones of who will not be able to: it is not known who it is, nor its email',
    }),
  ),
  submissions: Type.Array(SubmissionRow),
  total: Type.Integer({ description: 'All that the form has received' }),
  found: Type.Integer({ description: 'The ones that have what is searched, in that pile' }),
  page: Type.Integer({ description: 'The last one, if the one that was asked for does not exist' }),
  pageSize: Type.Integer(),
  filesSize: Type.Optional(
    Type.Integer({
      description: 'What the files of the ones found take up, in bytes. Nothing if they have none',
    }),
  ),
})
export type SubmissionTable = Static<typeof SubmissionTable>

/** The columns that who asks for it does not want to see. */
export const HiddenColumns = Type.Object(
  {
    hidden: Type.Array(Type.String({ minLength: 1, maxLength: 200 }), { maxItems: 2000, uniqueItems: true }),
  },
  { additionalProperties: false },
)
export type HiddenColumns = Static<typeof HiddenColumns>

/** What a person says of an answer. */
export const Mark = Type.Object({
  points: Type.Optional(
    Type.Number({
      description: 'Nothing if they are the ones that it has by itself, or if they are still to be given',
    }),
  ),
  givenBy: Type.Optional(Type.Object({ name: Type.String(), isYou: Type.Boolean() })),
  comment: Type.Optional(Type.String()),
})
export type Mark = Static<typeof Mark>

const comment = Type.String({ maxLength: 2000 })

export const MarkChange = Type.Object({
  points: Type.Optional(
    // With a union, one of the two would be read as the other one: a zero is not to have none.
    Type.Unsafe<number | null>({
      type: ['number', 'null'],
      minimum: 0,
      description: 'With two decimals at most. With `null`, the ones that it has by itself',
    }),
  ),
  comment: Type.Optional(comment),
})
export type MarkChange = Static<typeof MarkChange>

/** What is said of all of it together. */
export const SubmissionComment = Type.Object({ comment })
export type SubmissionComment = Static<typeof SubmissionComment>

/** What who has sent it has to correct. */
export const Asked = Type.Record(
  Type.String({ maxLength: 64 }),
  Type.String({ minLength: 1, maxLength: 2000 }),
  {
    description: 'Why, by question',
  },
)
export type Asked = Static<typeof Asked>

/** Without something before, it was not answered. Without it after, it has been left blank. */
const BeforeAndAfter = Type.Object({
  before: Type.Optional(Type.Unknown()),
  after: Type.Optional(Type.Unknown()),
})

/** Somebody has put it in another state. */
export const StateChange = Type.Object({
  state: RequestState,
  at: Type.String({ format: 'date-time' }),
  by: Type.Optional(Type.Object({ name: Type.String(), isYou: Type.Boolean() })),
  message: Type.Optional(Type.String()),
  isTold: Type.Boolean({ description: 'Who has sent it reads the message' }),
  isEmailed: Type.Boolean({ description: 'An email has told it that there was something new' }),
  asked: Type.Optional(Asked),
  until: Type.Optional(Type.String({ format: 'date-time', description: 'Until when it can be corrected' })),
  corrected: Type.Optional(
    Type.Record(Type.String(), BeforeAndAfter, {
      description:
        'Who has sent it has corrected it: what there was, and what there is after, by question. Only the ones that have changed. The message is its own',
    }),
  ),
})
export type StateChange = Static<typeof StateChange>

/** Who reviews it has corrected something of what was sent. */
export const Amendment = Type.Object({
  at: Type.String({ format: 'date-time' }),
  by: Type.Optional(Type.Object({ name: Type.String(), isYou: Type.Boolean() })),
  reason: Type.String({ description: 'Who has sent it reads it too' }),
  isEmailed: Type.Boolean({ description: 'An email has told it that there was something new' }),
  changed: Type.Record(Type.String(), BeforeAndAfter, {
    description:
      'What there was, and what there is after, by question. Only the ones that have changed, also if they are calculated',
  }),
})
export type Amendment = Static<typeof Amendment>

/** To do it. If it is not as it was being seen, nothing is done. */
export const AmendedAnswers = Type.Object({
  answers: Type.Record(Type.String({ maxLength: 64 }), Type.Unknown(), {
    description:
      'All of them, also the ones that stay as they were. What was attached and what was accepted cannot change',
  }),
  changedAt: Type.Optional(
    Type.String({ format: 'date-time', description: 'When its answers changed, as it is being seen' }),
  ),
  reason: comment,
  isEmailed: Type.Optional(
    Type.Boolean({
      description:
        'An email tells who has sent it that there is something new, and not what. If there is where',
    }),
  ),
})
export type AmendedAnswers = Static<typeof AmendedAnswers>

/** Who sees only some submissions can have put it among the others. */
export const Amended = Type.Object({
  isSeen: Type.Boolean({ description: 'Whether who has done it still sees it' }),
})
export type Amended = Static<typeof Amended>

/** To put it in another one. If it is not as it was being seen, or what is needed for it is missing, nothing is done. */
export const StateMove = Type.Object({
  state: stateId,
  from: stateId,
  changedAt: Type.Optional(
    Type.String({ format: 'date-time', description: 'When its answers changed, as it is being seen' }),
  ),
  message: Type.Optional(comment),
  isTold: Type.Optional(Type.Boolean({ description: 'Who has sent it reads the message. A reason, always' })),
  isEmailed: Type.Optional(
    Type.Boolean({
      description:
        'An email tells who has sent it that there is something new, and not what. If there is where',
    }),
  ),
  asked: Type.Optional(Asked),
  until: Type.Optional(
    Type.String({
      format: 'date',
      description: 'The last day to correct it, in the time zone of the installation. Only to ask for it',
    }),
  ),
})
export type StateMove = Static<typeof StateMove>

/** What somebody writes down of a submission. Only who sees the submissions reads it. */
export const Note = Type.Object({
  id: Type.String({ format: 'uuid' }),
  at: Type.String({ format: 'date-time' }),
  by: Type.Optional(Type.Object({ name: Type.String(), isYou: Type.Boolean() })),
  text: Type.String(),
  canRemove: Type.Optional(Type.Boolean({ description: "One's own. Who owns the form, any of them" })),
})
export type Note = Static<typeof Note>

export const NewNote = Type.Object({
  text: Type.String({ maxLength: 2000, pattern: '\\S', description: 'It cannot be blank' }),
})
export type NewNote = Static<typeof NewNote>

/** Something that the unit has filled in, as it is read. */
const Line = Type.Object({ label: Type.String(), lines: Type.Array(Type.String()) })

/** What the unit fills in of a submission, when it has already arrived. */
export const Team = Type.Object({
  /** The last version, that says what is filled in. Nothing if it is the one that was answered. */
  form: Type.Optional(WrittenForm),
  isAsked: Type.Boolean({ description: 'Whether there is something to fill in now' }),
  answers: Type.Record(Type.String(), Type.Unknown(), { description: 'By the identifier of each question' }),
  revision: Type.Integer({ description: 'To keep it, it has to be the one that was being seen' }),
  others: Type.Array(Line, { description: 'What was filled in, and is no longer asked' }),
  changes: Type.Array(
    Type.Object({
      at: Type.String({ format: 'date-time' }),
      by: Type.Optional(Type.Object({ name: Type.String(), isYou: Type.Boolean() })),
      changed: Type.Array(
        Type.Object({
          label: Type.String(),
          before: Type.Optional(Type.Array(Type.String())),
          after: Type.Optional(Type.Array(Type.String())),
        }),
      ),
    }),
    { description: 'From the first one' },
  ),
})
export type Team = Static<typeof Team>

/** To keep it: all of it, also what stays the same. */
export const TeamAnswers = Type.Object({
  answers: Type.Record(Type.String({ maxLength: 64 }), Type.Unknown()),
  revision: Type.Integer({ minimum: 0, maximum: 2_147_483_647 }),
})
export type TeamAnswers = Static<typeof TeamAnswers>

const ManagedLetter = Type.Object({
  ...LetterTitle.properties,
  isDraft: WrittenLetter.properties.isDraft,
  isOnlyForTeam: WrittenLetter.properties.isOnlyForTeam,
})
export type ManagedLetter = Static<typeof ManagedLetter>

/** One, with what is needed to read it as it was answered. */
export const ManagedSubmission = Type.Object({
  number: Type.String(),
  submittedAt: Type.String({ format: 'date-time' }),
  startedAt,
  changedAt,
  isTimeOver,
  person,
  deliveredTo,
  sender,
  email: Type.Optional(SubmissionEmail),
  notice: Type.Optional(DeliveryNotice),
  language,
  form: WrittenForm,
  versionBefore: Type.Optional(
    Type.Integer({ description: 'The version of the form that was answered, if there is another one now' }),
  ),
  answers: Type.Record(Type.String(), Type.Unknown()),
  marks: Type.Optional(
    Type.Record(Type.String(), Mark, { description: 'By question. Only if it is of a questionnaire' }),
  ),
  comment: Type.Optional(Type.String({ description: 'Of all of it together' })),
  release: Type.Optional(Release),
  canChangeRelease: SubmissionRow.properties.canChangeRelease,
  reader: Type.Optional(Reader),
  nextPending: Type.Optional(
    Type.String({
      description:
        'The next one with something that a person has to correct or, of a request, that waits for who reviews it. After the last one, the first one',
    }),
  ),
  request: Type.Optional(
    Type.Object(
      {
        state: RequestState,
        next: Type.Array(RequestState, { description: 'To which ones it can go now' }),
        changes: Type.Array(StateChange, { description: 'From the first one' }),
        amendments: Type.Array(Amendment, { description: 'From the first one' }),
        reader: Reader,
        email: Type.Optional(
          Type.String({
            description: 'Where who has sent it can be told that there is something new, if emails are sent',
          }),
        ),
        messages: Type.Array(RequestMessage, {
          description: 'What has been written about it, from the first one',
        }),
        isUnanswered: SubmissionRow.properties.isUnanswered,
        takesEmail: Type.Optional(
          Type.Literal(true, { description: 'What its person answers to an email also arrives here' }),
        ),
        others: Type.Optional(
          Type.Array(OtherRequest, {
            description: 'What the same person has sent to this form, from the last one. Not more than 20',
          }),
        ),
        canJoin: Type.Optional(
          Type.Literal(true, {
            description: 'It is only an email, and it can become a message of another request',
          }),
        ),
      },
      { description: 'Only if the form is one' },
    ),
  ),
  notes: Type.Array(Note, { description: 'From the first one' }),
  team: Type.Optional(Team),
  letters: Type.Array(ManagedLetter, { description: 'What the form writes with it' }),
  follows: Type.Optional(LinkedSubmission),
  followedBy: Type.Optional(
    Type.Array(LinkedSubmission, { description: 'The first one that was sent, first' }),
  ),
  place: Type.Optional(
    Type.Object(
      {
        position: Type.Integer({ description: 'It begins in 1' }),
        found: Type.Integer(),
        page: Type.Integer({ description: 'Where it is in the table' }),
        previous: Type.Optional(Type.String()),
        next: Type.Optional(Type.String()),
      },
      { description: 'Among the ones that have what is searched, if it is one of them' },
    ),
  ),
})
export type ManagedSubmission = Static<typeof ManagedSubmission>

/** It arrived by email, and it is the same as another one: what it says is now among the messages of that one. */
export const RequestJoin = Type.Object(
  { into: Type.String({ maxLength: 20, description: 'The number of the other one' }) },
  { additionalProperties: false },
)
export type RequestJoin = Static<typeof RequestJoin>

/** To publish some scores, or to hide them again. */
export const ScoreRelease = Type.Object({
  isReleased: Type.Boolean(),
  numbers: Type.Array(Type.String({ maxLength: 20 }), {
    minItems: 1,
    maxItems: 50_000,
    description: 'The ones that are still to be corrected are not published',
  }),
  isTold: Type.Optional(
    Type.Boolean({ description: 'Who has sent them receives an email, that does not say the score' }),
  ),
})
export type ScoreRelease = Static<typeof ScoreRelease>

export const ReleasedScores = Type.Object({
  changed: Type.Integer({ description: 'How many scores' }),
  told: Type.Integer({ description: 'How many emails are going to be sent' }),
})
export type ReleasedScores = Static<typeof ReleasedScores>
