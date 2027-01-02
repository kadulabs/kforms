import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { Client } from 'pg'

const server = 'postgres://postgres@127.0.0.1:5480'
export const addressOf = (database: string) => `${server}/${database}`
const composeFile = fileURLToPath(new URL('../../../compose.dev.yaml', import.meta.url))

/** The real ones, from compose.dev.yaml. If they are already running, they are used as they are. */
export function startServices(...names: ('database' | 'keycloak' | 'mail' | 'inbox')[]): void {
  const args = ['compose', '--file', composeFile, 'up', '--detach', '--wait', ...names]
  execFileSync('docker', args, { stdio: 'pipe' })
}

/** An empty database, only for who asks for it. */
export async function createDatabase(name = `test_${randomUUID().replaceAll('-', '')}`) {
  const drop = `drop database if exists ${name} with (force)`
  await administer(drop, `create database ${name}`)
  return { url: addressOf(name), drop: () => administer(drop) }
}

async function administer(...orders: string[]): Promise<void> {
  const client = new Client(addressOf('postgres'))
  await client.connect()
  for (const order of orders) await client.query(order)
  await client.end()
}
