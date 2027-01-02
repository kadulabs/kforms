// Opens the mailbox where the requests by email arrive, and says what is wrong if it cannot. It changes nothing. The script runs it.
import { readConfig } from '../config.ts'
import { openMailbox } from '../mailbox.ts'

const wrongName = 'Ese nombre no existe, o esta máquina no lo encuentra. Revisa INBOX_SERVER.'
const noAnswer = 'No contesta. Revisa el nombre y el puerto de INBOX_SERVER, y si hay un cortafuegos.'
const causes: Record<string, string> = {
  ENOTFOUND: wrongName,
  EAI_AGAIN: wrongName,
  ECONNREFUSED: noAnswer,
  EHOSTUNREACH: noAnswer,
  ETIMEDOUT: noAnswer,
  CONNECT_TIMEOUT: noAnswer,
  GREETING_TIMEOUT: noAnswer,
  ETOKEN:
    'El servicio no ha dado permiso. Revisa INBOX_TOKEN_URL, INBOX_CLIENT_ID, INBOX_CLIENT_SECRET e INBOX_SCOPE.',
}

async function tryInbox(): Promise<string> {
  const { inbox } = readConfig(process.env)
  if (!inbox)
    throw new Error(
      'No hay ningún buzón. Se dice con las opciones INBOX_SERVER, INBOX_ADDRESS e INBOX_PASSWORD.',
    )
  const { server, address } = inbox
  let waiting = 0
  try {
    const client = await openMailbox(inbox)
    const status = await client.status('INBOX', { messages: true })
    if (status) waiting = status.messages ?? 0
    await client.logout()
  } catch (error) {
    const {
      code = '',
      message,
      authenticationFailed,
      tlsFailed,
      responseText,
    } = error as {
      code?: string
      message: string
      authenticationFailed?: boolean
      tlsFailed?: boolean
      responseText?: string
    }
    const cause = authenticationFailed
      ? 'No acepta el usuario o la contraseña, o no deja leer el buzón así. Revisa INBOX_USER e INBOX_PASSWORD.'
      : tlsFailed
        ? 'No se ha podido cifrar la conexión, o su certificado no vale. Sin cifrar no se envía la contraseña.'
        : causes[code]
    throw new Error(
      `No se ha podido entrar en ${server}. ${cause ?? ''}\nLo que ha dicho: ${responseText || message}`,
      { cause: error },
    )
  }
  return [
    `Ha entrado en el buzón de ${address}. Correos por recoger: ${waiting}.`,
    `La dirección de cada formulario es ${address.replace('@', '+DIRECCIÓN@')}, con la suya en lugar de DIRECCIÓN.`,
  ].join('\n')
}

try {
  process.stdout.write(`${await tryInbox()}\n`)
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n`)
  process.exitCode = 1
}
