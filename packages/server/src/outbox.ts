import { sendCopies } from './copies.ts'
import type { Database } from './database.ts'
import type { Email } from './email.ts'
import { sendNotices } from './notices.ts'
import { repeat } from './repeat.ts'

export interface Sender {
  database: Database
  email: Email
  institution: string
  publicUrl: string
  /** The one of the university, for the dates that are written in an email. */
  timeZone: string
}

/** Send the emails that are waiting, while the server is running. What it returns stops it, after the one that is being sent. */
export const startSending = (sender: Sender, onError: (error: unknown) => void) =>
  // What cannot be sent in one of them does not stop the other.
  repeat(() => Promise.all([sendNotices, sendCopies].map((kind) => kind(sender).catch(onError))), onError)
