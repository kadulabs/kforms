import { randomBytes } from 'node:crypto'
import { isIPv4 } from 'node:net'
import { parseEnv } from 'node:util'

type Values = Record<string, string>

interface Option {
  explanation: string
  /** What it is when nobody says it. Without it, the option has to be given. */
  initial?: (values: Values) => string | undefined
  /** What a wrong value should be, written to follow «NAME tiene que ser». */
  problem: (value: string, values: Values) => string | undefined
}

const isTrial = (values: Values) => values.DEPLOYMENT === 'trial'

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
  FORM_CREATORS_GROUP: {
    explanation: 'Grupo cuyos miembros pueden crear formularios. Si está vacío, cualquiera que entre.',
    initial: (values) => (isTrial(values) ? 'form-creators' : ''),
    problem: (value) =>
      /^[\p{L}\p{N} ._:/@-]{0,120}$/u.test(value)
        ? undefined
        : 'el nombre de un grupo, de hasta 120 letras, números, espacios y los signos . _ : / @ -',
  },
}

const isPort = (value = '') => /^[1-9]\d{0,4}$/.test(value) && Number(value) < 65536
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
  COMPOSE_PROJECT_NAME: isTrial(values) ? 'kforms-trial' : 'kforms',
  COMPOSE_PROFILES: values.HTTPS === 'automatic' ? 'https' : 'http',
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

  let result = env || '# Las opciones de Kadu Forms. Después de un cambio, ejecuta: ./kforms start\n'
  for (const [name, { explanation }] of Object.entries(options))
    result = writeLine(result, name, values[name] ?? '', `\n# ${explanation}\n`)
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
function writeLine(env: string, name: string, value: string, explanation: string): string {
  const line = `${name}="${value}"`
  const current = new RegExp(`^${name}=.*$`, 'm')
  return current.test(env) ? env.replace(current, () => line) : `${env}${explanation}${line}\n`
}
