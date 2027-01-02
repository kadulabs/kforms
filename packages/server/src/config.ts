import type { Links } from '@kaduforms/api'
import { largestSize, wordLanguages } from '@kaduforms/core'
import type { EmailOptions } from './email.ts'
import type { MailboxOptions } from './mailbox.ts'

/** What Microsoft 365 asks for, that is where it is almost always needed. */
export const usualInboxScope = 'https://outlook.office365.com/.default'
export const usualTimeZone = 'Europe/Madrid'
/** The ones of the pages that are not of a form: all the ones that there are. */
export const usualLanguages = wordLanguages.join()
/** The ones that somebody can choose, and none of them twice. */
export function areLanguages(text: string): boolean {
  const chosen = text.split(',')
  return (
    new Set(chosen).size === chosen.length &&
    chosen.every((each) => wordLanguages.some((one) => one === each))
  )
}

/** In megabytes. */
export const usualLargestFile = 50
export const usualInvitations = 2000
export const isInvitations = (text: string): boolean => /^[1-9]\d{0,5}$/.test(text)
export const isLargestFile = (text: string): boolean => /^[1-9]\d*$/.test(text) && Number(text) <= largestSize

/** Whether it is the name of a zone, and not only a difference of hours, that would not change in summer. */
export function isTimeZone(name: string): boolean {
  try {
    return /^[a-z]/i.test(name) && Boolean(new Intl.DateTimeFormat('es', { timeZone: name }))
  } catch {
    return false
  }
}

/** Without what is not usual in an address, that could mean something in an email or in a file of options. */
const address = '[a-z0-9._+-]+@[a-z0-9-]+(\\.[a-z0-9-]+)+'
export const isAddress = (text: string): boolean => new RegExp(`^${address}$`, 'i').test(text)
/** One or several, with commas between them. */
export const areAddresses = (text: string): boolean => text.split(',').every(isAddress)

/** Of a page of the university. Without the signs that mean something in a file of options. */
export const isPage = (text: string): boolean =>
  text.length <= 500 &&
  /^https?:\/\/[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{1,5})?([/?#][\w./~%?=&+,;:@!*()#-]*)?$/i.test(text) &&
  URL.canParse(text)

/** The options of the installation, read from the environment. */
export interface Config {
  institution: string
  /** The colour of the university, such as `#7b1e3a`. */
  color?: string | undefined
  /** A trial has forms of example. */
  isTrial: boolean
  /** Address of PostgreSQL, with its user and its password. */
  databaseUrl: string
  /** What is written in the browser to arrive here, without a slash at the end. */
  publicUrl: string
  /** The service that knows who each person is. */
  identity: { issuer: string; url?: string | undefined; secret: string }
  /** The one of the university, such as `Europe/Madrid`. */
  timeZone: string
  languages: string[]
  /** The group that can create forms. Without it, anybody who signs in. */
  creatorsGroup?: string | undefined
  /** Without it, no email is sent. */
  email?: EmailOptions | undefined
  /** Where the requests by email arrive. Without it, there are none. */
  inbox?: MailboxOptions | undefined
  /** The addresses of who reviews the forms that look like a trick. Without them, nobody can tell it. */
  administrators: string[]
  /** Where people write when they have a doubt. */
  contact?: string | undefined
  /** Its pages about the data, the accessibility and the legal notice. */
  links: Links
  /** How many people somebody can invite in a day. */
  invitationsPerDay: number
  /** What people can attach. Without it, nothing. */
  files?: { limit: number; antivirus?: string | undefined } | undefined
  /** Nobody can remove what a form has received. */
  keepsSubmissions: boolean
  host: string
  port: number
}

/** Check everything, and say at once all that is wrong. */
export function readConfig(env: Record<string, string | undefined>): Config {
  const problems: string[] = []

  const institution = env.INSTITUTION_NAME?.trim() ?? ''
  if (!institution) problems.push('Falta INSTITUTION_NAME: es el nombre de la universidad.')

  const color = env.INSTITUTION_COLOR || undefined
  if (color && !/^#[0-9a-f]{6}$/i.test(color))
    problems.push('INSTITUTION_COLOR tiene que ser # y seis cifras o letras de la A a la F, como #7b1e3a.')

  const deployment = env.DEPLOYMENT ?? 'production'
  if (!['trial', 'production'].includes(deployment))
    problems.push('DEPLOYMENT tiene que ser trial o production.')

  const databaseUrl = env.DATABASE_URL ?? ''
  // Without repeating it: it has a password.
  if (!/^postgres(ql)?:\/\//.test(databaseUrl))
    problems.push('Falta DATABASE_URL, o no empieza por postgres://: es la dirección de la base de datos.')

  const publicUrl = env.PUBLIC_URL ?? ''
  if (!URL.canParse(publicUrl) || new URL(publicUrl).origin !== publicUrl)
    problems.push(
      'PUBLIC_URL tiene que ser la dirección que se escribe en el navegador, como https://forms.example.org, sin nada detrás.',
    )
  const secret = env.IDENTITY_SECRET ?? ''
  if (!secret)
    problems.push('Falta IDENTITY_SECRET: es lo que demuestra a Keycloak que quien pregunta es Kadu Forms.')

  const server = env.EMAIL_SERVER ?? ''
  if (server && !/^[^\s:/@]+:\d{1,5}$/.test(server))
    problems.push('EMAIL_SERVER tiene que ser un nombre y un puerto, como smtp.example.org:587.')
  const from = env.EMAIL_FROM ?? ''
  if (server && !from) problems.push('Falta EMAIL_FROM: es la dirección desde la que se envían los correos.')
  const [user, password] = [env.EMAIL_USER || undefined, env.EMAIL_PASSWORD || undefined]
  if (Boolean(user) !== Boolean(password))
    problems.push('EMAIL_USER y EMAIL_PASSWORD van juntas: falta una de las dos.')

  const inbox = readInbox(env, problems)

  const administrators = env.ADMINISTRATORS || undefined
  if (administrators && !areAddresses(administrators))
    problems.push(
      'ADMINISTRATORS tiene que ser una dirección de correo, o varias separadas por comas, como lorena@example.org.',
    )
  const contact = env.CONTACT_EMAIL || undefined
  if (contact && !isAddress(contact))
    problems.push('CONTACT_EMAIL tiene que ser una dirección de correo, como formularios@example.org.')
  if (administrators && !contact)
    problems.push(
      'Falta CONTACT_EMAIL: es a donde escribe quien tiene dudas, y hace falta con ADMINISTRATORS.',
    )

  const links: Links = {}
  for (const [name, link] of [
    ['PRIVACY_URL', 'privacy'],
    ['ACCESSIBILITY_URL', 'accessibility'],
    ['LEGAL_NOTICE_URL', 'legal'],
  ] as const) {
    const page = env[name]
    if (!page) continue
    if (isPage(page)) links[link] = page
    else
      problems.push(`${name} tiene que ser la dirección de una página, como https://www.example.org/datos.`)
  }

  const invitations = env.INVITATIONS_PER_DAY || String(usualInvitations)
  if (!isInvitations(invitations))
    problems.push('INVITATIONS_PER_DAY tiene que ser un número entre 1 y 999999.')

  const timeZone = env.TIME_ZONE || usualTimeZone
  if (!isTimeZone(timeZone))
    problems.push('TIME_ZONE tiene que ser una zona horaria, como Europe/Madrid o Atlantic/Canary.')

  const languages = env.LANGUAGES || usualLanguages
  if (!areLanguages(languages))
    problems.push(`LANGUAGES tiene que ser uno o varios de ${usualLanguages}, separados por comas.`)

  const antivirus = env.ANTIVIRUS_SERVER || undefined
  if (antivirus && !/^[^\s:/@]+:\d{1,5}$/.test(antivirus))
    problems.push('ANTIVIRUS_SERVER tiene que ser un nombre y un puerto, como antivirus:3310.')
  const limit = env.LARGEST_FILE || String(usualLargestFile)
  if (!isLargestFile(limit))
    problems.push(`LARGEST_FILE tiene que ser un número de megabytes entre 1 y ${largestSize}.`)

  const deletes = env.DELETE_SUBMISSIONS || 'yes'
  if (!['yes', 'no'].includes(deletes)) problems.push('DELETE_SUBMISSIONS tiene que ser yes o no.')

  const port = env.PORT ?? '3000'
  if (!/^\d{1,5}$/.test(port) || Number(port) > 65535)
    problems.push('PORT tiene que ser un número hasta 65535.')

  if (problems.length > 0) throw new Error(problems.join('\n'))
  return {
    institution,
    color,
    isTrial: deployment === 'trial',
    databaseUrl,
    publicUrl,
    identity: {
      issuer: env.IDENTITY_ISSUER ?? `${publicUrl}/auth/realms/kaduforms`,
      url: env.IDENTITY_URL,
      secret,
    },
    timeZone,
    languages: languages.split(','),
    creatorsGroup: env.FORM_CREATORS_GROUP || undefined,
    email: server ? { server, from, user, password } : undefined,
    inbox: inbox && { ...inbox, canBeOpen: deployment === 'trial' },
    administrators: administrators?.toLowerCase().split(',') ?? [],
    contact,
    links,
    invitationsPerDay: Number(invitations),
    // In a trial they are not of anybody, and an antivirus needs more memory than all the rest.
    files: antivirus || deployment === 'trial' ? { limit: Number(limit), antivirus } : undefined,
    keepsSubmissions: deletes === 'no',
    host: env.HOST ?? '127.0.0.1',
    port: Number(port),
  }
}

/** With a password, or with what the installation is registered as in the service of email of the university. */
function readInbox(env: Record<string, string | undefined>, problems: string[]): MailboxOptions | undefined {
  const server = env.INBOX_SERVER
  if (!server) return undefined
  const mailbox = env.INBOX_ADDRESS ?? ''
  const password = env.INBOX_PASSWORD || undefined
  const [url, client, secret] = [env.INBOX_TOKEN_URL, env.INBOX_CLIENT_ID, env.INBOX_CLIENT_SECRET]
  if (!/^[^\s:/@]+:\d{1,5}$/.test(server))
    problems.push('INBOX_SERVER tiene que ser un nombre y un puerto, como imap.example.org:993.')
  if (!isAddress(mailbox) || mailbox.includes('+'))
    problems.push(
      'INBOX_ADDRESS tiene que ser la dirección del buzón, como solicitudes@example.org, sin ningún signo más.',
    )
  if (!env.EMAIL_SERVER)
    problems.push('Falta EMAIL_SERVER: a quien escribe se le contesta, y hace falta con INBOX_SERVER.')
  const hasToken = Boolean(url && client && secret)
  if (!hasToken && (url || client || secret))
    problems.push(
      'INBOX_TOKEN_URL, INBOX_CLIENT_ID e INBOX_CLIENT_SECRET van juntas: falta alguna de las tres.',
    )
  else if (hasToken === Boolean(password))
    problems.push(
      'Para leer el buzón hace falta INBOX_PASSWORD, o INBOX_TOKEN_URL, INBOX_CLIENT_ID e INBOX_CLIENT_SECRET, y no las dos cosas.',
    )
  if (url && !isPage(url))
    problems.push('INBOX_TOKEN_URL tiene que ser una dirección que empiece por https://.')
  return {
    server,
    address: mailbox.toLowerCase(),
    user: env.INBOX_USER || mailbox,
    password,
    token: hasToken
      ? { url: url!, client: client!, secret: secret!, scope: env.INBOX_SCOPE || usualInboxScope }
      : undefined,
  }
}
