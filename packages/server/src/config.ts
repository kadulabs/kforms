/** The options of the installation, read from the environment. */
export interface Config {
  institution: string
  host: string
  port: number
}

/** Check everything, and say at once all that is wrong. */
export function readConfig(env: Record<string, string | undefined>): Config {
  const problems: string[] = []

  const institution = env.INSTITUTION_NAME?.trim() ?? ''
  if (!institution) problems.push('Falta INSTITUTION_NAME: es el nombre de la universidad.')

  const port = env.PORT ?? '3000'
  if (!/^\d{1,5}$/.test(port) || Number(port) > 65535)
    problems.push('PORT tiene que ser un número hasta 65535.')

  if (problems.length > 0) throw new Error(problems.join('\n'))
  return { institution, host: env.HOST ?? '127.0.0.1', port: Number(port) }
}
