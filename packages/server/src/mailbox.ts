import { setTimeout as wait } from 'node:timers/promises'
import { ImapFlow } from 'imapflow'

// The mailbox of the installation, that is read with IMAP. What is in its inbox is what has not been read yet: each email is put in
// another folder once it is kept, so it does not matter if the server stops in the middle, nor if somebody opens the mailbox.

export interface MailboxOptions {
  /** Such as `imap.example.org:993`. */
  server: string
  /** Where people write, without what goes after the plus sign. */
  address: string
  user: string
  password?: string | undefined
  /** In place of the password: for the services that no longer take one. */
  token?: { url: string; client: string; secret: string; scope: string } | undefined
  /** In a trial nobody is listening. */
  canBeOpen?: boolean
}

/** What is done with each email. It says to how many forms it has gone. */
export type Receive = (raw: Uint8Array) => Promise<number>

export const folders = { received: 'Kadu Forms - Recibidos', unknown: 'Kadu Forms - Sin formulario' } as const
/** What has already been read is there for these days, in case the installation has to go back to a copy. */
export const daysInFolders = 30

const tlsPort = 993
const seconds = 1000
/** More than what any server of email lets somebody send. */
const largestEmail = 100_000_000
/** How long it waits for new ones before looking again by itself. */
const longestWait = 60 * seconds
const day = 86_400 * seconds

export async function openMailbox(options: MailboxOptions): Promise<ImapFlow> {
  const { server, user, password, token, canBeOpen = false } = options
  const { hostname: host, port } = new URL(`imap://${server}`)
  const isSecure = Number(port) === tlsPort
  const client = new ImapFlow({
    host,
    port: Number(port),
    secure: isSecure,
    // In another port it begins without encryption, and it does not go on without it.
    ...(!isSecure && !canBeOpen && { doSTARTTLS: true }),
    auth: token ? { user, accessToken: await askForToken(token) } : { user, pass: password! },
    logger: false,
    connectionTimeout: 15 * seconds,
    greetingTimeout: 15 * seconds,
  })
  // What goes wrong is also said by what was being done. Without this, it would stop the server.
  client.on('error', () => undefined)
  await client.connect()
  return client
}

/** With what the installation is registered as in the service of the university: nobody has to sign in. */
async function askForToken({ url, client, secret, scope }: NonNullable<MailboxOptions['token']>) {
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: client,
    client_secret: secret,
    scope,
  })
  let said: string
  try {
    const response = await fetch(url, { method: 'POST', body, signal: AbortSignal.timeout(15 * seconds) })
    const answer = (await response.json()) as Record<string, unknown>
    if (response.ok && typeof answer.access_token === 'string') return answer.access_token
    said = String(answer.error_description ?? answer.error ?? response.status)
  } catch (error) {
    said = (error as Error).message
  }
  throw Object.assign(new Error(said), { code: 'ETOKEN' })
}

/** Give each one that is in the inbox, and put it away. One that fails stays there, and the next ones go on. */
export async function readMailbox(
  client: ImapFlow,
  receive: Receive,
  onError: (error: unknown) => void,
  isStopped = () => false,
): Promise<void> {
  const uids = (await client.search({ all: true }, { uid: true })) || []
  for (const uid of uids) {
    if (isStopped()) return
    try {
      // oxlint-disable-next-line no-await-in-loop -- One after another, as they arrived.
      const folder = (await receiveOne(client, `${uid}`, receive)) ? folders.received : folders.unknown
      // oxlint-disable-next-line no-await-in-loop
      await client.messageMove(`${uid}`, folder, { uid: true })
    } catch (error) {
      if (!client.usable) throw error
      onError(error)
    }
  }
}

async function receiveOne(client: ImapFlow, uid: string, receive: Receive): Promise<number> {
  const found = await client.fetchOne(uid, { size: true }, { uid: true })
  if (!found || (found.size ?? 0) > largestEmail) return 0
  const whole = await client.fetchOne(uid, { source: true }, { uid: true })
  return whole && whole.source ? receive(whole.source) : 0
}

async function prepareFolders(client: ImapFlow): Promise<void> {
  const there = new Set((await client.list()).map(({ path }) => path))
  for (const folder of Object.values(folders))
    // oxlint-disable-next-line no-await-in-loop -- The connection only does one thing at a time.
    if (!there.has(folder)) await client.mailboxCreate(folder)
}

/** From the two folders, and nothing else: what is in the others is not of Kadu Forms. */
async function forgetOld(client: ImapFlow): Promise<void> {
  for (const folder of Object.values(folders)) {
    // oxlint-disable-next-line no-await-in-loop
    await client.mailboxOpen(folder)
    // oxlint-disable-next-line no-await-in-loop
    const old = await client.search({ before: new Date(Date.now() - daysInFolders * day) }, { uid: true })
    // oxlint-disable-next-line no-await-in-loop
    if (old && old.length > 0) await client.messageDelete(old, { uid: true })
  }
}

/** When there is a new one, also if it arrives while the others are being read, or there is no connection any more. */
function nextArrival(client: ImapFlow): AbortSignal {
  const arrived = new AbortController()
  const wake = () => {
    client.off('exists', wake).off('close', wake)
    arrived.abort()
  }
  client.on('exists', wake).on('close', wake)
  return arrived.signal
}

/** Or a while. The server tells what arrives, until something else is asked. */
async function waitUntil(client: ImapFlow, signal: AbortSignal): Promise<void> {
  client.idle().catch(() => undefined)
  await wait(longestWait, undefined, { signal }).catch(() => undefined)
}

/**
 * Read the mailbox while the server is running. What it returns stops it, after the one that is being read. If it cannot be read,
 * it waits more and more: who asks again and again with a wrong password is left outside.
 */
export function watchMailbox(
  options: MailboxOptions,
  receive: Receive,
  onError: (error: unknown) => void,
): () => Promise<void> {
  const stopping = new AbortController()
  const isStopped = () => stopping.signal.aborted
  let failures = 0
  const read = async () => {
    const client = await openMailbox(options)
    try {
      await prepareFolders(client)
      await forgetOld(client)
      await client.mailboxOpen('INBOX')
      const end = Date.now() + day
      let arrival = nextArrival(client)
      while (!isStopped() && Date.now() < end) {
        if (arrival.aborted) arrival = nextArrival(client)
        // oxlint-disable-next-line no-await-in-loop
        await readMailbox(client, receive, onError, isStopped)
        failures = 0
        // oxlint-disable-next-line no-await-in-loop
        await waitUntil(client, AbortSignal.any([arrival, stopping.signal]))
        if (!client.usable) return
      }
      await client.logout()
    } finally {
      client.close()
    }
  }
  const running = (async () => {
    while (!isStopped()) {
      // oxlint-disable-next-line no-await-in-loop
      await read().catch((error: unknown) => {
        failures += 1
        onError(error)
      })
      const pause = Math.min(5 * 60, 5 * 2 ** failures) * seconds
      // oxlint-disable-next-line no-await-in-loop
      await wait(pause, undefined, { signal: stopping.signal }).catch(() => undefined)
    }
  })()
  return async () => {
    stopping.abort()
    await running
  }
}

/** Why it could not be read, without anything that the server has repeated. */
export function mailboxProblem(error: unknown): { code: string | undefined } {
  const { code, authenticationFailed, serverResponseCode } = error as Record<string, unknown>
  return { code: authenticationFailed ? 'EAUTH' : String(code ?? serverResponseCode ?? '') || undefined }
}
