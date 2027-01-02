import { Type, type Static } from 'typebox'
import { LostFile, ReceivedFile } from './by-email.ts'
import { EmailFailure } from './invitations.ts'

// What who reviews a request and who has sent it write to each other.

export const longestRequestMessage = 5000

const id = Type.String({ format: 'uuid' })
const at = Type.String({ format: 'date-time' })
const from = Type.Optional(
  Type.String({
    description:
      'The address from which it arrived, if it is not the one that is known of who sent the request: nobody has checked who it is',
  }),
)

const arrivedAs = Type.Optional(
  Type.String({ description: 'The number that it had, if it was another request before' }),
)

/** One, for who reviews the request. */
export const RequestMessage = Type.Object({
  id,
  at,
  text: Type.String({ description: 'Of an email it can be blank: perhaps only its files matter' }),
  isOfUnit: Type.Optional(Type.Literal(true)),
  by: Type.Optional(
    Type.Object(
      { name: Type.String(), isYou: Type.Boolean() },
      { description: 'Who of the unit. Nothing if that person is no longer here' },
    ),
  ),
  sending: Type.Optional(
    Type.Enum(['waiting', 'sent', 'failed'], {
      description: 'How its email goes. Nothing if it is only read in the page of the request',
    }),
  ),
  failure: Type.Optional(EmailFailure),
  arrivedAs,
  email: Type.Optional(
    Type.Object(
      {
        from,
        files: Type.Array(ReceivedFile),
        lost: Type.Array(LostFile),
        original: Type.Optional(
          Type.String({ description: 'The identifier of the file that has it as it arrived' }),
        ),
      },
      { description: 'If it arrived by email' },
    ),
  ),
})
export type RequestMessage = Static<typeof RequestMessage>

/** One, for who sent the request. */
export const OwnMessage = Type.Object({
  id,
  at,
  text: Type.String(),
  isYours: Type.Optional(Type.Literal(true)),
  arrivedAs,
  from,
  files: Type.Optional(
    Type.Array(Type.String(), { description: 'The names of what came with it, if it was an email' }),
  ),
})
export type OwnMessage = Static<typeof OwnMessage>

const after = Type.Optional(
  Type.String({
    format: 'uuid',
    description: 'The last one that was being seen. If there is another one, nothing is done',
  }),
)
export const NewMessage = Type.Object({
  text: Type.String({ maxLength: longestRequestMessage, pattern: '\\S', description: 'It cannot be blank' }),
  after,
})
export type NewMessage = Static<typeof NewMessage>

/** What has been written does not need any answer. */
export const MessagesRead = Type.Object({ after })
export type MessagesRead = Static<typeof MessagesRead>
