import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { Client } from 'pg'

const server = 'postgres://postgres@127.0.0.1:5480'
const composeFile = fileURLToPath(new URL('../../../compose.dev.yaml', import.meta.url))

/** The real PostgreSQL. If it is already running, it is used as it is. */
export function startPostgres(): void {
  execFileSync('docker', ['compose', '--file', composeFile, 'up', '--detach', '--wait'], { stdio: 'pipe' })
}

/** An empty database, only for who asks for it. */
export async function createDatabase(name = `test_${randomUUID().replaceAll('-', '')}`) {
  const drop = `drop database if exists ${name} with (force)`
  await administer(drop, `create database ${name}`)
  return { url: `${server}/${name}`, drop: () => administer(drop) }
}

async function administer(...orders: string[]): Promise<void> {
  const client = new Client(`${server}/postgres`)
  await client.connect()
  for (const order of orders) await client.query(order)
  await client.end()
}
