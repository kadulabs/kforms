import { fileURLToPath } from 'node:url'
import { type Config, readConfig } from './config.ts'
import { readForms } from './forms.ts'
import { buildApp } from './http/app.ts'

let config: Config
try {
  config = readConfig(process.env)
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n`)
  process.exit(1)
}

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url))

const app = buildApp({
  institution: config.institution,
  web: fromHere('../../web/dist'),
  // The ones of a university will come from its database.
  forms: config.isTrial ? readForms(fromHere('../../../examples')) : new Map(),
})

// The requests that have already arrived are finished before leaving.
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void app.close())

await app.listen({ host: config.host, port: config.port })
