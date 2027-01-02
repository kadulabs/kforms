import { sendAccess } from './access-emails.ts'
import { sendCopies } from './copies.ts'
import type { Database } from './database.ts'
import { sendDoubtReplies } from './doubt-emails.ts'
import { sendDoubtNotices } from './doubt-notices.ts'
import type { Email } from './email.ts'
import { sendInvitations } from './mailings.ts'
import { sendNotices } from './notices.ts'
import { sendMessages } from './message-emails.ts'
import { sendReminders } from './reminders.ts'
import { sendReports } from './reports.ts'
import { repeat } from './repeat.ts'
import { sendReplies } from './reply-emails.ts'

export interface Sender {
  database: Database
  email: Email
  institution: string
  publicUrl: string
  /** The one of the university, for the dates that are written in an email. */
  timeZone: string
  /** The address of the mailbox, if what people send by email arrives here. */
  inbox?: string | undefined
  /** The colour of the university, such as `#7b1e3a`. Without it, the one of Kadu Forms. */
  color?: string | undefined
  /** The addresses of who runs the installation. */
  administrators?: string[]
  /** Where who has a doubt writes. */
  contact?: string | undefined
}

/** Send the emails that are waiting, while the server is running. What it returns stops it, after the one that is being sent. */
export function startSending(sender: Sender, onError: (error: unknown) => void): () => Promise<void> {
  // What cannot be sent in one of them does not stop the others, and they do not wait for all the invitations.
  const kinds = [
    sendNotices,
    sendAccess,
    sendCopies,
    sendInvitations,
    sendReminders,
    sendReports,
    sendReplies,
    sendMessages,
    sendDoubtReplies,
    sendDoubtNotices,
  ]
  const stops = kinds.map((kind) => repeat((isStopped) => kind(sender, isStopped), onError))
  return async () => {
    await Promise.all(stops.map((stop) => stop()))
  }
}
