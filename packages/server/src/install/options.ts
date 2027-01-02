import { randomBytes } from 'node:crypto'
import { isIP, isIPv4 } from 'node:net'
import { parseEnv } from 'node:util'
import { largestSize } from '@kaduforms/core'
import {
  areAddresses,
  areLanguages,
  isAddress,
  isInvitations,
  isLargestFile,
  isPage,
  isTimeZone,
  usualInboxScope,
  usualInvitations,
  usualLanguages,
  usualLargestFile,
  usualTimeZone,
} from '../config.ts'

type Values = Record<string, string>

interface Option {
  explanation: string
  /** What it is when nobody says it. Without it, the option has to be given. */
  initial?: (values: Values) => string | undefined
  /** What a wrong value should be, written to follow «NAME tiene que ser». */
  problem: (value: string, values: Values) => string | undefined
  /** It can have signs that mean something in the file. Then it goes between single quotes, and it is what it says. */
  isLiteral?: boolean
}

const isTrial = (values: Values) => values.DEPLOYMENT === 'trial'
/** The container that keeps the emails of a trial. */
const trialMailbox = 'mail:1025'
const literalProblem = (value: string) =>
  /^[ -&(-~]{0,200}$/.test(value)
    ? undefined
    : 'de hasta 200 letras sin acentos, números y signos, sin comillas simples'

const pageProblem = (value: string) =>
  value === '' || isPage(value)
    ? undefined
    : 'la dirección de una página, como https://www.example.org/datos, o nada'

/** The options of an installation: the file, its explanations and its checks come from here. */
const options: Record<string, Option> = {
  DEPLOYMENT: {
    explanation:
      'trial, de prueba, con ejemplos y sólo para esta máquina; o production, de producción. No se puede cambiar.',
    problem: (value) =>
      ['trial', 'production'].includes(value) ? undefined : 'trial (de prueba) o production (de producción)',
  },
  INSTITUTION_NAME: {
    explanation: 'Nombre de la universidad, como lo leerá la gente.',
    initial: (values) => (isTrial(values) ? 'Universidad de Ejemplo' : undefined),
    // The rest of the signs mean something for Compose, or are never in a name.
    problem: (value) =>
      /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,:;'’()&/ªº·«»–-]{0,119}$/u.test(value)
        ? undefined
        : 'un nombre de hasta 120 letras, números y signos habituales, que empiece por letra o número',
  },
  INSTITUTION_COLOR: {
    explanation: 'Color de la universidad, como #7b1e3a. Si está vacío, el de Kadu Forms.',
    initial: () => '',
    problem: (value) =>
      /^(#[0-9a-f]{6})?$/i.test(value)
        ? undefined
        : '# y seis cifras o letras de la A a la F, como #7b1e3a, o nada',
  },
  PUBLIC_URL: {
    explanation: 'Dirección que se escribe en el navegador.',
    initial: (values) => (isTrial(values) ? 'http://localhost:8080' : undefined),
    problem: (value, values) => {
      if (isTrial(values))
        return /^http:\/\/localhost:\d{2,5}$/.test(value) && isPort(value.split(':')[2])
          ? undefined
          : 'http://localhost:PUERTO, porque una instalación de prueba es sólo para esta máquina'
      return /^https:\/\/([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(value)
        ? undefined
        : 'https:// y un nombre, como https://forms.example.org, sin puerto ni ruta'
    },
  },
  HTTPS: {
    explanation:
      'automatic, con un certificado de Let’s Encrypt y los puertos 80 y 443; o external, detrás de otro proxy.',
    initial: (values) => (isTrial(values) ? 'external' : 'automatic'),
    problem: (value, values) => {
      if (isTrial(values)) return value === 'external' ? undefined : 'external en una instalación de prueba'
      return ['automatic', 'external'].includes(value) ? undefined : 'automatic o external'
    },
  },
  LISTEN: {
    explanation: 'Con HTTPS=external, dirección y puerto de esta máquina donde escucha.',
    initial: (values) => (isTrial(values) ? localAddress(values) : '127.0.0.1:8080'),
    problem: (value, values) => {
      if (isTrial(values))
        return value === localAddress(values)
          ? undefined
          : `${localAddress(values)}, con el puerto de PUBLIC_URL`
      const [address = '', port, ...rest] = value.split(':')
      return isIPv4(address) && isPort(port) && rest.length === 0
        ? undefined
        : 'una dirección IPv4 y un puerto, como 127.0.0.1:8080'
    },
  },
  PROXY_ADDRESS: {
    explanation:
      'Dirección IP de ese proxy, si está en otra máquina. Si son varios, separadas por comas. Sólo a ellos se les cree quién hace cada petición.',
    initial: () => '',
    problem: (value, { HTTPS: https, LISTEN: listen = '' }) => {
      if (value === '' && https === 'external' && !listen.startsWith('127.'))
        return 'la dirección IP del proxy, como 192.0.2.7, porque con ese LISTEN está en otra máquina'
      return value === '' || value.split(',').every(isNetwork)
        ? undefined
        : 'una dirección IP, como 192.0.2.7, o varias separadas por comas y sin espacios, o nada'
    },
  },
  TIME_ZONE: {
    explanation: 'Zona horaria de la universidad, como Europe/Madrid o Atlantic/Canary.',
    initial: () => usualTimeZone,
    problem: (value) =>
      isTimeZone(value) ? undefined : 'una zona horaria, como Europe/Madrid o Atlantic/Canary',
  },
  LANGUAGES: {
    explanation:
      'Idiomas de la página de inicio y de «Mis envíos», separados por comas. El primero, para quien no lea ninguno.',
    initial: () => usualLanguages,
    problem: (value) =>
      areLanguages(value)
        ? undefined
        : `uno o varios de ${usualLanguages}, separados por comas y sin espacios`,
  },
  FORM_CREATORS_GROUP: {
    explanation: 'Grupo cuyos miembros pueden crear formularios. Si está vacío, cualquiera que entre.',
    initial: (values) => (isTrial(values) ? 'form-creators' : ''),
    problem: (value) =>
      /^[\p{L}\p{N} ._:/@-]{0,120}$/u.test(value)
        ? undefined
        : 'el nombre de un grupo, de hasta 120 letras, números, espacios y los signos . _ : / @ -',
  },
  ANTIVIRUS: {
    explanation:
      'yes, con un antivirus que mira los ficheros que se adjuntan y usa 1 GB de memoria; o no. En producción, sin él no se pueden pedir ficheros.',
    initial: (values) => (isTrial(values) ? 'no' : 'yes'),
    problem: (value) => (['yes', 'no'].includes(value) ? undefined : 'yes o no'),
  },
  LARGEST_FILE: {
    explanation: 'Lo que puede ocupar cada fichero, en megabytes, diga lo que diga el formulario.',
    initial: () => String(usualLargestFile),
    problem: (value) => (isLargestFile(value) ? undefined : `un número entre 1 y ${largestSize}`),
  },
  DELETE_SUBMISSIONS: {
    explanation:
      'yes, quien crea un formulario puede eliminar sus respuestas; o no, y nadie puede, ni un formulario que las tenga.',
    initial: () => 'yes',
    problem: (value) => (['yes', 'no'].includes(value) ? undefined : 'yes o no'),
  },
  EMAIL_SERVER: {
    explanation:
      'Servidor de correo de la universidad, como smtp.example.org:587. Si está vacío, no se envía ninguno.',
    initial: (values) => (isTrial(values) ? trialMailbox : ''),
    problem: (value, values) => {
      if (isTrial(values))
        return value === trialMailbox
          ? undefined
          : `${trialMailbox}, porque una instalación de prueba no envía correos`
      const [host = '', port, ...rest] = value.split(':')
      return value === '' || (/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/i.test(host) && isPort(port) && !rest.length)
        ? undefined
        : 'un nombre y un puerto, como smtp.example.org:587, o nada'
    },
  },
  EMAIL_FROM: {
    explanation: 'Dirección desde la que se envían los correos.',
    initial: (values) => (isTrial(values) ? 'formularios@example.org' : ''),
    problem: (value, { EMAIL_SERVER: server }) =>
      (value === '' && !server) || isAddress(value)
        ? undefined
        : 'la dirección desde la que se envían los correos, como formularios@example.org',
  },
  EMAIL_USER: {
    explanation: 'Usuario y contraseña del servidor de correo, si los pide. Entre comillas simples.',
    initial: () => '',
    problem: literalProblem,
    isLiteral: true,
  },
  EMAIL_PASSWORD: {
    explanation: '',
    initial: () => '',
    problem: (value, { EMAIL_USER: user }) => {
      if (Boolean(value) === Boolean(user)) return literalProblem(value)
      return user ? 'la contraseña de EMAIL_USER' : 'nada, si EMAIL_USER está vacío'
    },
    isLiteral: true,
  },
  INBOX_SERVER: {
    explanation:
      'Servidor IMAP del buzón donde llegan las solicitudes por correo, como imap.example.org:993. Si está vacío, no se reciben.',
    initial: () => '',
    problem: (value, { EMAIL_SERVER: server }) => {
      const [host = '', port, ...rest] = value.split(':')
      if (value === '') return undefined
      if (!server) return 'nada, si EMAIL_SERVER está vacío, porque a quien escribe se le contesta'
      return /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/i.test(host) && isPort(port) && !rest.length
        ? undefined
        : 'un nombre y un puerto, como imap.example.org:993, o nada'
    },
  },
  INBOX_ADDRESS: {
    explanation:
      'Dirección de ese buzón. La de cada formulario es la misma con un signo más: solicitudes+ayudas@example.org. Tiene que ser sólo para esto.',
    initial: () => '',
    problem: (value, { INBOX_SERVER: server }) =>
      (value === '' && !server) || (isAddress(value) && !value.includes('+'))
        ? undefined
        : 'la dirección del buzón, como solicitudes@example.org, sin ningún signo más',
  },
  INBOX_USER: {
    explanation:
      'Usuario y contraseña del buzón, entre comillas simples. Sin usuario, es la dirección. Microsoft 365 no deja entrar con contraseña: deja INBOX_PASSWORD vacía y usa las cuatro siguientes.',
    initial: () => '',
    problem: literalProblem,
    isLiteral: true,
  },
  INBOX_PASSWORD: {
    explanation: '',
    initial: () => '',
    problem: literalProblem,
    isLiteral: true,
  },
  INBOX_TOKEN_URL: {
    explanation:
      'Para entrar con OAuth, sin contraseña: la dirección que da los permisos, y el identificador y el secreto de la aplicación registrada.',
    initial: () => '',
    problem: (value) =>
      value === '' || (isPage(value) && value.startsWith('https://'))
        ? undefined
        : 'una dirección que empiece por https://, o nada',
  },
  INBOX_CLIENT_ID: {
    explanation: '',
    initial: () => '',
    problem: literalProblem,
    isLiteral: true,
  },
  INBOX_CLIENT_SECRET: {
    explanation: '',
    initial: () => '',
    problem: (value, values) => {
      const given = [values.INBOX_TOKEN_URL, values.INBOX_CLIENT_ID, value].filter(Boolean).length
      if (given > 0 && given < 3)
        return 'el secreto de la aplicación, y van juntas las tres: la dirección, el identificador y el secreto'
      if (values.INBOX_SERVER && (given === 3) === Boolean(values.INBOX_PASSWORD))
        return given === 3
          ? 'nada, si INBOX_PASSWORD no está vacía'
          : 'el secreto de la aplicación, si INBOX_PASSWORD está vacía'
      return literalProblem(value)
    },
    isLiteral: true,
  },
  INBOX_SCOPE: {
    explanation: 'Qué permiso se pide. El de Microsoft 365, si no se cambia.',
    initial: () => usualInboxScope,
    problem: literalProblem,
    isLiteral: true,
  },
  ADMINISTRATORS: {
    explanation:
      'Correos de quienes administran los formularios, separados por comas. Les llega si alguien avisa de uno que parece un engaño. Si está vacío, no se puede avisar.',
    initial: (values) => (isTrial(values) ? 'lorena@example.org' : ''),
    problem: (value) =>
      value === '' || areAddresses(value)
        ? undefined
        : 'una dirección de correo, o varias separadas por comas y sin espacios, como lorena@example.org, o nada',
  },
  CONTACT_EMAIL: {
    explanation: 'Correo al que escribe quien tiene dudas. Se ve en algunas páginas.',
    initial: (values) => (isTrial(values) ? 'formularios@example.org' : ''),
    problem: (value, { ADMINISTRATORS: administrators }) =>
      (value === '' && !administrators) || isAddress(value)
        ? undefined
        : 'una dirección de correo, como formularios@example.org, y hace falta con ADMINISTRATORS',
  },
  PRIVACY_URL: {
    explanation:
      'Página de la universidad que explica cómo protege los datos personales. Está al pie de todas, y en los formularios que dicen para qué son los datos.',
    initial: () => '',
    problem: pageProblem,
  },
  ACCESSIBILITY_URL: {
    explanation: 'Página con la declaración de accesibilidad. Está al pie de todas.',
    initial: () => '',
    problem: pageProblem,
  },
  LEGAL_NOTICE_URL: {
    explanation: 'Página con el aviso legal. Está al pie de todas.',
    initial: () => '',
    problem: pageProblem,
  },
  INVITATIONS_PER_DAY: {
    explanation:
      'A cuántas personas puede escribir cada una en un día, para invitarlas a responder o para avisarles de lo que ha añadido para ellas. No cuentan los recordatorios.',
    initial: () => String(usualInvitations),
    problem: (value) => (isInvitations(value) ? undefined : 'un número entre 1 y 999999'),
  },
}

const isPort = (value = '') => /^[1-9]\d{0,4}$/.test(value) && Number(value) < 65536
/** An address, or all the ones that begin in the same way, as `192.0.2.0/24`. Not half of Internet. */
function isNetwork(value: string): boolean {
  const [address = '', size = '8', ...rest] = value.split('/')
  const most = { 0: 0, 4: 32, 6: 128 }[isIP(address)] ?? 0
  return /^[1-9]\d{0,2}$/.test(size) && Number(size) >= 8 && Number(size) <= most && rest.length === 0
}
const localAddress = ({ PUBLIC_URL = '' }: Values) => `127.0.0.1:${PUBLIC_URL.split(':')[2]}`

/** Each installation has its own. They are only written the first time. */
const secrets: Record<string, string> = {
  KEYCLOAK_ADMIN_PASSWORD:
    'Para entrar como admin en la administración de las cuentas, que está en /auth/admin. Vale hasta que se cambie allí.',
  DATABASE_PASSWORD:
    'Generadas al instalar. No las cambies aquí: la base de datos y Keycloak seguirían con las anteriores.',
  KEYCLOAK_DATABASE_PASSWORD: '',
  KEYCLOAK_SETUP_SECRET: '',
  IDENTITY_SECRET: '',
}

/** What Compose needs to know, from the options. A person does not change it. */
const calculated = (values: Values): Values => ({
  INSTALLED_AS: values.DEPLOYMENT ?? '',
  // A trial and a production deployment can be in the same machine, and share nothing.
  COMPOSE_PROJECT_NAME: isTrial(values) ? 'kaduforms-trial' : 'kaduforms',
  COMPOSE_PROFILES: [
    values.HTTPS === 'automatic' ? 'https' : 'http',
    ...(isTrial(values) ? ['trial'] : []),
    ...(values.ANTIVIRUS === 'yes' ? ['antivirus'] : []),
  ].join(),
  ANTIVIRUS_SERVER: values.ANTIVIRUS === 'yes' ? 'antivirus:3310' : '',
  PUBLIC_HOST: new URL(values.PUBLIC_URL ?? '').hostname,
  PUBLIC_SCHEME: new URL(values.PUBLIC_URL ?? '').protocol.slice(0, -1),
})

/** Check all the options, and write what is missing. The other lines of the file are kept as they are. */
export function updateOptions(env: string, changes: Values): string {
  const before = parseEnv(env) as Values
  const problems = Object.keys(changes)
    .filter((name) => !(name in options))
    .map((name) => `${name} no es una opción. Las que hay son: ${Object.keys(options).join(', ')}.`)

  const values: Values = {}
  for (const [name, { initial, problem }] of Object.entries(options)) {
    const value = changes[name] ?? before[name] ?? initial?.(values)
    if (value === undefined) problems.push(`Falta ${name}.`)
    else {
      const expected = problem(value, values)
      if (expected) problems.push(`${name} tiene que ser ${expected}.`)
      values[name] = value
    }
  }
  if (before.INSTALLED_AS && before.INSTALLED_AS !== values.DEPLOYMENT)
    problems.push(
      `DEPLOYMENT tiene que ser ${before.INSTALLED_AS}. Para cambiarlo, instálalo en otro directorio.`,
    )
  if (problems.length > 0) throw new Error(problems.join('\n'))

  let result = env || '# Las opciones de Kadu Forms. Después de un cambio, ejecuta: ./kaduforms start\n'
  for (const [name, { explanation, isLiteral }] of Object.entries(options))
    result = writeLine(result, name, values[name] ?? '', explanation && `\n# ${explanation}\n`, isLiteral)
  for (const [name, explanation] of Object.entries(secrets))
    result = writeLine(
      result,
      name,
      before[name] ?? randomBytes(24).toString('base64url'),
      explanation && `\n# ${explanation}\n`,
    )
  let explanation = '\n# Calculado a partir de las opciones: se vuelve a escribir cada vez.\n'
  for (const [name, value] of Object.entries(calculated(values))) {
    result = writeLine(result, name, value, explanation)
    explanation = ''
  }
  return result
}

/** The checks do not accept any sign that would have to be escaped. */
function writeLine(env: string, name: string, value: string, explanation: string, isLiteral = false): string {
  const line = isLiteral ? `${name}='${value}'` : `${name}="${value}"`
  const current = new RegExp(`^${name}=.*$`, 'm')
  return current.test(env) ? env.replace(current, () => line) : `${env}${explanation}${line}\n`
}
