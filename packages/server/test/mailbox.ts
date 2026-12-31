/** Where the server of compose.dev.yaml receives what would be sent. */
export const smtp = '127.0.0.1:5482'
const mailbox = 'http://127.0.0.1:5483/api/v1'

interface Received {
  From: { Name: string; Address: string }
  To: { Address: string }[]
  Subject: string
  Text: string
}

/** The last email that somebody has received. All the tests have the same mailbox: each one uses its own addresses. */
export async function lastEmailTo(address: string): Promise<Received | undefined> {
  const found = await fetch(`${mailbox}/search?query=${encodeURIComponent(`to:"${address}"`)}`)
  const { messages } = (await found.json()) as { messages: { ID: string }[] }
  if (!messages[0]) return undefined
  return (await fetch(`${mailbox}/message/${messages[0].ID}`)).json() as Promise<Received>
}

export async function headersOfLastEmailTo(address: string): Promise<Record<string, string[]>> {
  const { ID } = (await lastEmailTo(address)) as unknown as { ID: string }
  return (await fetch(`${mailbox}/message/${ID}/headers`)).json() as Promise<Record<string, string[]>>
}
