import { createTransport } from 'nodemailer'

export interface EmailOptions {
  /** The server of the university, such as `smtp.example.org:587`. */
  server: string
  from: string
  user?: string | undefined
  password?: string | undefined
}

export interface Message {
  to: string
  subject: string
  text: string
  /** The same, for who can see it with its look. */
  html?: string
  /** Who sends it, for who reads it. Without it, the university. */
  fromName?: string
  /** Who receives what is answered to it. */
  replyTo?: { name: string; address: string }
  headers?: Record<string, string>
}

export interface Email {
  /** It fails if the server does not accept it. */
  send: (message: Message) => Promise<void>
}

const tlsPort = 465
const startTlsPort = 587
const seconds = 1000

/** It connects when there is something to send. `name` is who sends it, for who reads it. */
export function connectEmail({ server, from, user, password }: EmailOptions, name: string): Email {
  const { hostname: host, port } = new URL(`smtp://${server}`)
  const transport = createTransport({
    host,
    port: Number(port),
    secure: Number(port) === tlsPort,
    // In another port and without a password, only if the server offers it.
    requireTLS: Number(port) === startTlsPort || Boolean(password),
    ...(user && password && { auth: { user, pass: password } }),
    // Less than what `notices` waits to try it again.
    dnsTimeout: 5 * seconds,
    connectionTimeout: 10 * seconds,
    greetingTimeout: 10 * seconds,
    socketTimeout: 20 * seconds,
  })
  return {
    send: async ({ fromName = name, headers, ...message }) => {
      await transport.sendMail({
        ...message,
        from: { name: fromName, address: from },
        // So that nobody answers it with another automatic message.
        headers: { ...headers, 'Auto-Submitted': 'auto-generated' },
      })
    },
  }
}

/** Why it could not be sent, without the address of anybody, that the server usually repeats. */
export function reasonOf(error: unknown) {
  const { code, command, responseCode } = error as { code?: string; command?: string; responseCode?: number }
  return { code, command, responseCode }
}
