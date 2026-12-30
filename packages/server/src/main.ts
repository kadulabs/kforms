import { fileURLToPath } from 'node:url'
import { type Config, readConfig } from './config.ts'
import { buildApp } from './http/app.ts'

let config: Config
try {
  config = readConfig(process.env)
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n`)
  process.exit(1)
}

const app = buildApp({
  institution: config.institution,
  web: fileURLToPath(new URL('../../web/dist', import.meta.url)),
})

// The requests that have already arrived are finished before leaving.
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void app.close())

await app.listen({ host: config.host, port: config.port })
