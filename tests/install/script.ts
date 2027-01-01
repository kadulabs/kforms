import { type SpawnSyncReturns, spawnSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect } from 'vitest'

export type Result = SpawnSyncReturns<string>

/** A directory with only the script, as who installs it has. `url` is where it will be seen. */
export function newDirectory(url: string, usualVersion: string) {
  const directory = mkdtempSync(join(tmpdir(), 'kaduforms-'))
  copyFileSync('kaduforms', join(directory, 'kaduforms'))
  const run = (command: string, args: string[], input = '', version = usualVersion): Result =>
    spawnSync(command, args, {
      cwd: directory,
      input,
      encoding: 'utf8',
      env: { ...process.env, KADUFORMS_VERSION: version, E2E_URL: url },
    })
  const inService = (service: string, command: string[]) =>
    run('docker', ['compose', 'exec', '--no-TTY', service, ...command])
  return {
    directory,
    run,
    /** The version is the one of the script. */
    kaduforms: (args: string[], input?: string, version?: string) => run('./kaduforms', args, input, version),
    read: (file: string) => readFileSync(join(directory, file), 'utf8'),
    files: () => readdirSync(directory).toSorted(),
    inDatabase: (query: string) =>
      inService('database', ['psql', '--username=kaduforms', '-Atc', query]).stdout.trim(),
    /** As its administrator would do it. If it cannot be done, it says why. */
    inKeycloak(...args: string[]) {
      const result = inService('keycloak', [
        'bash',
        '-c',
        // It can begin with a hyphen: after `--password` it would be taken as another option.
        `KC_CLI_PASSWORD="$KC_BOOTSTRAP_ADMIN_PASSWORD" /opt/keycloak/bin/kcadm.sh ${args.join(' ')} \
          --target-realm kaduforms --no-config --server http://localhost:8080/auth --realm master --user admin`,
      ])
      expectOk(result)
      return result.stdout
    },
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
  expectOk(spawnSync('scripts/images.sh', [version], { encoding: 'utf8' }))
}
