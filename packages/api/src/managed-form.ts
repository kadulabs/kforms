import { Told } from '@kaduforms/core'
import { Type, type Static } from 'typebox'
import { Collection } from './collection.ts'
import { MessageIn, Term } from './form.ts'
import { Handover } from './handover.ts'
import { Role } from './member.ts'
import { FormState } from './state.ts'

/** What who runs the installation has done with a form, after somebody has told that it looks like a trick. */
export const Stopped = Type.Object({
  at: Type.String({ format: 'date-time' }),
  isForGood: Type.Boolean({ description: 'Or only while it is reviewed' }),
  hidesSubmissions: Type.Boolean({ description: 'Nobody can see what it has received' }),
  message: Type.Optional(Type.String({ description: 'What it says to its owner' })),
})
export type Stopped = Static<typeof Stopped>

/** A form for who has created it, can change it or can see its submissions. */
export const ManagedForm = Type.Object({
  slug: Type.String(),
  short: Type.Optional(
    Type.String({ description: 'Another address, with a few letters. Only if it has been asked for' }),
  ),
  template: Type.Optional(
    Type.String({
      description: 'The code of the link to make a copy. Only for who can change it, if there is one',
    }),
  ),
  title: Type.String(),
  state: FormState,
  stopped: Type.Optional(Stopped),
  ...Term.properties,
  closedMessage: Type.Optional(Type.String({ description: 'For who arrives when it is closed' })),
  closedMessageIn: MessageIn,
  timeLimit: Type.Optional(Type.Integer({ description: 'The minutes that there are to answer it' })),
  isListed: Type.Boolean({ description: 'Whether it is in the home page, while it is open' }),
  section: Type.Optional(
    Type.String({ description: 'In which section of the home page. Only if it is in it, and in some' }),
  ),
  isDelivered: Type.Boolean({
    description:
      'Nobody answers it: who can change it writes one submission for each person, who only reads its own. The rest of what is decided of who answers has no effect',
  }),
  needsAccount: Type.Boolean({ description: 'Only who has signed in can answer it' }),
  isLimited: Type.Boolean({ description: 'Only who is in its list. Only if it asks for the account' }),
  isAnonymous: Type.Boolean({
    description: 'Who has sent each submission is not kept. Only if it asks for the account',
  }),
  isOnce: Type.Boolean({ description: 'One submission from each person. Only if it asks for the account' }),
  allowsChanges: Type.Boolean({
    description:
      'Who has answered can change it, while it is open. Only if it asks for the account, is not anonymous and has no time limit',
  }),
  allowsWithdrawal: Type.Boolean({
    description:
      'Who has sent a request can withdraw it, while nobody has decided it. Only if it is a request',
  }),
  takesDoubts: Type.Boolean({ description: 'Who is answering it can ask something about it' }),
  doubts: Type.Optional(
    Type.Integer({
      description:
        'How many of the ones that have been asked are waiting for an answer. Only if it takes them, or has any, and for who sees all that it receives',
    }),
  ),
  finalMessage: Type.Optional(Type.String({ description: 'For who has just answered' })),
  finalMessageIn: MessageIn,
  offersAnother: Type.Boolean({
    description: 'After sending one, another. Not if it takes one from each person',
  }),
  sendsCopy: Type.Boolean({
    description:
      'What has been sent, by email to who sends it. Only if it asks for the account and is not anonymous',
  }),
  isQuiz: Type.Boolean({
    description: 'It is a questionnaire, or it is going to be one when it is published',
  }),
  isRequest: Type.Boolean({ description: 'The same: somebody reviews what arrives, and accepts it or not' }),
  isExpecting: Type.Boolean({
    description:
      'A question of the published one says of what each submission is, and one is awaited for each of its options',
  }),
  told: Told,
  isToldLater: Type.Boolean({
    description: 'It is told when somebody publishes the scores, and not as soon as it is sent',
  }),
  emailQuestion: Type.Optional(
    Type.String({
      description:
        'What it says where who answers writes its email. There arrives the link to read its score, if it is not known who it is',
    }),
  ),
  isPractice: Type.Boolean({
    description:
      'Each answer can be checked before sending them. Only if everything is told at once and there is no time limit',
  }),
  allowed: Type.Integer({ description: 'How many people and groups are in its list' }),
  submissions: Type.Integer({ description: 'How many it has received' }),
  lastSubmissionAt: Type.Optional(Type.String({ format: 'date-time' })),
  toReview: Type.Optional(
    Type.Integer({
      description:
        'Of a request, how many of them wait for somebody to review them. Only if they can be seen',
    }),
  ),
  role: Role,
  sees: Type.Optional(
    Type.Array(Type.Object({ question: Type.String(), options: Type.Array(Type.String()) }), {
      description:
        'For who only sees some of the submissions, which ones: the ones with any of these answers. All that is counted here is only of them',
    }),
  ),
  languages: Type.Optional(
    Type.Array(Type.String(), {
      description:
        'The one in which it is being written, and then the ones to which it is translated. Only for who can change it',
    }),
  ),
  owner: Type.String({ description: 'The name of whose it is: a person, or a group' }),
  isOfGroup: Type.Optional(Type.Boolean({ description: 'It is of all the people of a group' })),
  ownerEmail: Type.Optional(
    Type.String({ description: 'Its address, for the others. Only if somebody has checked it' }),
  ),
  notified: Type.Optional(
    Type.Integer({
      description:
        'How many people receive an email with each submission, only for who can change it. Nothing if no email is sent here',
    }),
  ),
})
export type ManagedForm = Static<typeof ManagedForm>

export const ManagedFormList = Type.Object({
  forms: Type.Array(ManagedForm),
  trashed: Type.Integer({ description: 'How many of its own are in the trash' }),
  handovers: Type.Array(Handover, { description: 'The ones that others want to hand over to it' }),
  collections: Type.Array(Collection, { description: 'How it has put them together, by their name' }),
})
export type ManagedFormList = Static<typeof ManagedFormList>

/** A day, in minutes. */
export const longestTime = 1440
const dateOrNothing = Type.Union([Type.Null(), Type.String({ format: 'date-time' })])

/** What is decided about it, apart from what it says. */
export const FormSettings = Type.Partial(
  Type.Object(
    {
      state: Type.Enum(['open', 'closed'], { description: 'Now, whatever its dates say' }),
      opensAt: dateOrNothing,
      closesAt: dateOrNothing,
      closedMessage: Type.String({ maxLength: 1000 }),
      // The languages that do not come stay as they are.
      closedMessageIn: MessageIn,
      timeLimit: Type.Union([Type.Null(), Type.Integer({ minimum: 1, maximum: longestTime })]),
      finalMessage: Type.String({ maxLength: 1000 }),
      finalMessageIn: MessageIn,
      section: Type.Union([Type.Null(), Type.String({ format: 'uuid' })]),
      ...Type.Pick(ManagedForm, [
        'isListed',
        'isDelivered',
        'needsAccount',
        'isLimited',
        'isAnonymous',
        'isOnce',
        'allowsChanges',
        'allowsWithdrawal',
        'takesDoubts',
        'offersAnother',
        'sendsCopy',
        'told',
        'isToldLater',
        'isPractice',
      ]).properties,
    },
    { additionalProperties: false, minProperties: 1 },
  ),
)
export type FormSettings = Static<typeof FormSettings>
