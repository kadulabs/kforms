import { spawnSync } from 'node:child_process'
import { expect, test } from 'vitest'

interface Service {
  image: string
  read_only?: boolean
  cap_drop?: string[]
  security_opt?: string[]
  privileged?: boolean
  ports?: { host_ip?: string; published: string }[]
  volumes?: { type: string }[]
  healthcheck?: object
}

const options = {
  DATABASE_PASSWORD: 'x',
  DEPLOYMENT: 'production',
  IDENTITY_SECRET: 'x',
  INSTITUTION_NAME: 'X',
  KEYCLOAK_ADMIN_PASSWORD: 'x',
  KEYCLOAK_DATABASE_PASSWORD: 'x',
  KEYCLOAK_SETUP_SECRET: 'x',
  LISTEN: '127.0.0.1:8080',
  PUBLIC_HOST: 'forms.example.org',
  PUBLIC_SCHEME: 'https',
  PUBLIC_URL: 'https://forms.example.org',
}
const { stdout, stderr } = spawnSync(
  'docker',
  ['compose', '--file', 'compose.release.yaml', '--profile', '*', 'config', '--format', 'json'],
  { encoding: 'utf8', env: { ...process.env, ...options } },
)
if (!stdout) throw new Error(stderr)
const services = Object.entries((JSON.parse(stdout) as { services: Record<string, Service> }).services)

test.each(services)('%s has only the privileges that it needs', (_, service) => {
  expect(service).toMatchObject({
    read_only: true,
    cap_drop: ['ALL'],
    security_opt: ['no-new-privileges:true'],
  })
  expect(service.privileged ?? false).toBe(false)
  expect(service.healthcheck).toBeDefined()
})

test.each(services)('%s uses nothing of the machine, and an image that does not change', (_, service) => {
  expect((service.volumes ?? []).filter(({ type }) => type === 'bind')).toEqual([])
  expect(service.image).toMatch(/^ghcr\.io\/kadulabs\/kaduforms(-keycloak)?:edge$|@sha256:[0-9a-f]{64}$/)
})

test('only the entry listens outside', () => {
  const open = services.map(([name, { ports = [] }]) => [
    name,
    ports.map(({ host_ip, published }) => [host_ip, published].filter(Boolean).join(':')),
  ])
  expect(Object.fromEntries(open)).toEqual({
    server: [],
    database: [],
    keycloak: [],
    mail: [],
    antivirus: [],
    'entry-http': ['127.0.0.1:8080'],
    'entry-https': ['80', '443'],
  })
})
