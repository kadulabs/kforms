// Sends an email to the address of its argument, and says what is wrong if it cannot. The script runs it.
import { readEmail } from '@kaduforms/core'
import { readConfig } from '../config.ts'
import { connectEmail } from '../email.ts'
import { trialEmail } from '../messages.ts'

const causes: Record<string, string> = {
  EDNS: 'Ese nombre no existe, o esta máquina no lo encuentra. Revisa EMAIL_SERVER.',
  ESOCKET: 'No se ha podido conectar. Revisa el nombre y el puerto de EMAIL_SERVER, y si hay un cortafuegos.',
  ECONNECTION: 'El servidor ha cortado la conexión. Revisa el puerto de EMAIL_SERVER.',
  ETIMEDOUT: 'El servidor no contesta. Revisa el puerto de EMAIL_SERVER, y si hay un cortafuegos.',
  ETLS: 'No se ha podido cifrar la conexión, o su certificado no vale. Sin cifrar no se envía la contraseña.',
  EAUTH: 'No acepta el usuario o la contraseña. Revisa EMAIL_USER y EMAIL_PASSWORD.',
  EENVELOPE: 'No acepta el remitente o el destinatario. Revisa EMAIL_FROM, y si pide un usuario.',
}

async function tryEmail(address = ''): Promise<string> {
  const to = readEmail(address)
  if (!to) throw new Error('Di a qué dirección: ./kaduforms try-email nombre@example.org')
  const { email, institution, publicUrl, isTrial } = readConfig(process.env)
  if (!email)
    throw new Error('No hay ningún servidor de correo. Se dice con las opciones EMAIL_SERVER y EMAIL_FROM.')
  try {
    await connectEmail(email, institution).send({ to, ...trialEmail(institution, publicUrl) })
  } catch (error) {
    const { code = '', message } = error as { code?: string; message: string }
    throw new Error(`${email.server} no lo ha enviado. ${causes[code] ?? ''}\nLo que ha dicho: ${message}`, {
      cause: error,
    })
  }
  return isTrial
    ? `Enviado. En una instalación de prueba no sale de aquí: está en ${publicUrl}/mail/`
    : `Enviado a ${to}. Si no llega en unos minutos, mira en el correo no deseado.`
}

try {
  process.stdout.write(`${await tryEmail(process.argv[2])}\n`)
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n`)
  process.exitCode = 1
}
