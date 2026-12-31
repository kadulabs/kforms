import { Type, type Static } from 'typebox'
import { FormState } from './state.ts'

/** A form that somebody wants to hand over to who asks, or to a group in which it is. */
export const Handover = Type.Object({
  slug: Type.String(),
  title: Type.String(),
  by: Type.String({ description: 'The name of who wants to hand it over' }),
  group: Type.Optional(
    Type.String({ description: 'The one to which it is offered. Nothing if it is to a person' }),
  ),
  until: Type.String({ format: 'date-time', description: 'The last moment to accept it' }),
})
export type Handover = Static<typeof Handover>

/** What has to be known before accepting it. */
export const OpenedHandover = Type.Object({
  ...Handover.properties,
  byEmail: Type.Optional(Type.String({ description: 'Only if somebody has checked it' })),
  roleAfter: Type.Optional(
    Type.Enum(['viewer', 'editor'], { description: 'What who has it now can do then. Nothing if it leaves' }),
  ),
  from: Type.Optional(Type.String({ description: 'The group that has it now, if it is of one' })),
  state: FormState,
  submissions: Type.Integer(),
  lastSubmissionAt: Type.Optional(Type.String({ format: 'date-time' })),
  people: Type.Integer({ description: 'How many can enter, besides the ones of the groups' }),
  groups: Type.Array(Type.String()),
  contact: Type.Optional(Type.String({ description: 'What is read in the form' })),
})
export type OpenedHandover = Static<typeof OpenedHandover>

/** What has to be known before handing it over. */
export const HandoverChoices = Type.Object({
  groups: Type.Array(
    Type.Object({
      name: Type.String(),
      people: Type.Integer({ description: 'How many have entered' }),
      isYours: Type.Boolean({ description: 'Who asks is in it: then nobody has to accept it' }),
    }),
    { description: 'The ones that are known' },
  ),
  contact: Type.Optional(Type.String({ description: 'What is read in the form' })),
})
export type HandoverChoices = Static<typeof HandoverChoices>

/** For who has asked, while it is answered, and also afterwards if the answer is not a yes. */
export const AskedHandover = Type.Object({
  to: Type.String({ description: 'A name, an address if it has never entered, or a group' }),
  isGroup: Type.Boolean(),
  by: Type.Optional(Type.String({ description: 'Who asked it. Nothing if it is who looks at it' })),
  until: Type.String({ format: 'date-time' }),
  ended: Type.Optional(
    Type.Enum(['declined', 'expired'], { description: 'It has said no, or it has not answered in time' }),
  ),
})
export type AskedHandover = Static<typeof AskedHandover>

export const NewHandover = Type.Object({
  email: Type.Optional(Type.String({ maxLength: 254 })),
  group: Type.Optional(Type.String({ maxLength: 200, description: 'If there is no address' })),
  roleAfter: Type.Optional(
    Type.Enum(['viewer', 'editor'], { description: 'What who asks can do then. Nothing to leave the form' }),
  ),
})
export type NewHandover = Static<typeof NewHandover>

export const HandedOver = Type.Object({
  isDone: Type.Boolean({ description: 'It is already of the other one, because who asks is in the group' }),
})
export type HandedOver = Static<typeof HandedOver>
