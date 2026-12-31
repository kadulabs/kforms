/** The options of the installation, read from the environment. */
export interface Config {
  institution: string
  /** A trial has forms of example. */
  isTrial: boolean
  /** Address of PostgreSQL, with its user and its password. */
  databaseUrl: string
  host: string
  port: number
}

/** Check everything, and say at once all that is wrong. */
export function readConfig(env: Record<string, string | undefined>): Config {
  const problems: string[] = []

  const institution = env.INSTITUTION_NAME?.trim() ?? ''
  if (!institution) problems.push('Falta INSTITUTION_NAME: es el nombre de la universidad.')

  const deployment = env.DEPLOYMENT ?? 'production'
  if (!['trial', 'production'].includes(deployment))
    problems.push('DEPLOYMENT tiene que ser trial o production.')

  const databaseUrl = env.DATABASE_URL ?? ''
  // Without repeating it: it has a password.
  if (!/^postgres(ql)?:\/\//.test(databaseUrl))
    problems.push('Falta DATABASE_URL, o no empieza por postgres://: es la dirección de la base de datos.')

  const port = env.PORT ?? '3000'
  if (!/^\d{1,5}$/.test(port) || Number(port) > 65535)
    problems.push('PORT tiene que ser un número hasta 65535.')

  if (problems.length > 0) throw new Error(problems.join('\n'))
  return {
    institution,
    isTrial: deployment === 'trial',
    databaseUrl,
    host: env.HOST ?? '127.0.0.1',
    port: Number(port),
  }
}
