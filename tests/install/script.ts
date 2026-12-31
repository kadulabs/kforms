import { type SpawnSyncReturns, spawnSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect } from 'vitest'

export type Result = SpawnSyncReturns<string>

/** A directory with only the script, as who installs it has. `url` is where it will be seen. */
export function newDirectory(url: string, usualVersion: string) {
  const directory = mkdtempSync(join(tmpdir(), 'kforms-'))
  copyFileSync('kforms', join(directory, 'kforms'))
  const run = (command: string, args: string[], input = '', version = usualVersion): Result =>
    spawnSync(command, args, {
      cwd: directory,
      input,
      encoding: 'utf8',
      env: { ...process.env, KFORMS_VERSION: version, E2E_URL: url },
    })
  const inService = (service: string, command: string[]) =>
    run('docker', ['compose', 'exec', '--no-TTY', service, ...command])
  return {
    directory,
    run,
    /** The version is the one of the script. */
    kforms: (args: string[], input?: string, version?: string) => run('./kforms', args, input, version),
    read: (file: string) => readFileSync(join(directory, file), 'utf8'),
    files: () => readdirSync(directory).toSorted(),
    inDatabase: (query: string) =>
      inService('database', ['psql', '--username=kforms', '-Atc', query]).stdout.trim(),
    /** As its administrator would do it. */
    inKeycloak: (...args: string[]) =>
      inService('keycloak', [
        'bash',
        '-c',
        `/opt/keycloak/bin/kcadm.sh ${args.join(' ')} --target-realm kforms --no-config --server http://localhost:8080/auth \
          --realm master --user admin --password "$KC_BOOTSTRAP_ADMIN_PASSWORD"`,
      ]),
  }
}

/** What there is in this machine of an installation. */
export const left = (kind: 'container' | 'volume' | 'network', project: string) =>
  spawnSync(
    'docker',
    [
      kind,
      'ls',
      ...(kind === 'container' ? ['--all'] : []),
      '--quiet',
      '--filter',
      `label=com.docker.compose.project=${project}`,
    ],
    { encoding: 'utf8' },
  ).stdout.trim()

export function expectOk(result: Result) {
  expect(result.status, result.stdout + result.stderr).toBe(0)
}
export function expectRefused(result: Result, ...words: string[]) {
  expect(result.status).not.toBe(0)
  for (const word of words) expect(result.stdout + result.stderr).toContain(word)
}

/** The two images, as a release would publish them. */
export function buildImages(version: string) {
  for (const [image, file] of [
    ['kforms', 'Dockerfile'],
    ['kforms-keycloak', 'deploy/keycloak/Dockerfile'],
  ] as const) {
    const tag = `ghcr.io/kadulabs/${image}:${version}`
    const args = ['build', '--quiet', '--build-arg', `RELEASE=${version}`, '--file', file, '--tag', tag, '.']
    expectOk(spawnSync('docker', args, { encoding: 'utf8' }))
  }
}
