import { openMailbox } from '../packages/server/src/mailbox.ts'
import { emailWithFiles } from '../packages/server/test/emails.ts'
import { imap } from '../packages/server/test/mailbox.ts'

/** The mailbox in which the server of the tests receives requests. */
export const inbox = { address: 'solicitudes@example.org', password: 'inbox' }

interface Written {
  from: string
  subject: string
  text: string
  files?: { name: string; content: string | Buffer }[]
  headers?: Record<string, string>
}

/** Somebody writes to the address of a form, and the server of email has it. */
export async function writeTo(slug: string, { from, subject, text, files = [], headers = {} }: Written) {
  const [name, domain] = inbox.address.split('@')
  const email = emailWithFiles(
    {
      from,
      to: `${name}+${slug}@${domain}`,
      subject,
      date: new Date().toUTCString(),
      'message-id': `<${crypto.randomUUID()}@example.org>`,
      ...headers,
    },
    text,
    files,
  )
  const client = await openMailbox({ ...inbox, server: imap, user: inbox.address, canBeOpen: true })
  await client.append('INBOX', email)
  await client.logout()
}
