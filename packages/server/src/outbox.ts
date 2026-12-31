import { sendCopies } from './copies.ts'
import type { Database } from './database.ts'
import type { Email } from './email.ts'
import { sendNotices } from './notices.ts'

export interface Sender {
  database: Database
  email: Email
  institution: string
  publicUrl: string
  /** The one of the university, for the dates that are written in an email. */
  timeZone: string
}

const everyFewSeconds = 5_000

/** Send the emails that are waiting, while the server is running. What it returns stops it, after the one that is being sent. */
export function startSending(sender: Sender, onError: (error: unknown) => void): () => Promise<void> {
  let isStopped = false
  let timer: NodeJS.Timeout
  let sending: Promise<unknown> = Promise.resolve()
  const wait = () => {
    if (!isStopped) timer = setTimeout(send, everyFewSeconds)
  }
  const send = () => {
    // What cannot be sent in one of them does not stop the other.
    const each = [sendNotices, sendCopies].map((kind) => kind(sender).catch(onError))
    sending = Promise.all(each).then(wait)
  }
  wait()
  return async () => {
    isStopped = true
    clearTimeout(timer)
    await sending
  }
}
