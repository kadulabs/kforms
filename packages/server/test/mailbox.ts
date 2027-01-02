/** Where the server of compose.dev.yaml receives what would be sent. */
export const smtp = '127.0.0.1:5482'
/** Where the other one has what arrives. Anybody has a mailbox there, with the same password. */
export const imap = '127.0.0.1:5484'
/** The same place, or the one of the trial that is being tested. */
const mailbox = `${process.env.E2E_URL ? `${process.env.E2E_URL}/mail` : 'http://127.0.0.1:5483'}/api/v1`

interface Received {
  ID: string
  From: { Name: string; Address: string }
  To: { Address: string }[]
  ReplyTo: { Address: string }[]
  Subject: string
  Text: string
  HTML: string
}

/** The last email that somebody has received, with some words in its subject. All the tests have the same mailbox. */
export async function lastEmailTo(address: string, subject = ''): Promise<Received | undefined> {
  const query = `to:"${address}"${subject && ` subject:"${subject}"`}`
  const found = await fetch(`${mailbox}/search?query=${encodeURIComponent(query)}`)
  const { messages } = (await found.json()) as { messages: { ID: string }[] }
  if (!messages[0]) return undefined
  return (await fetch(`${mailbox}/message/${messages[0].ID}`)).json() as Promise<Received>
}

export async function headersOfLastEmailTo(address: string): Promise<Record<string, string[]>> {
  const { ID } = (await lastEmailTo(address))!
  return (await fetch(`${mailbox}/message/${ID}/headers`)).json() as Promise<Record<string, string[]>>
}
