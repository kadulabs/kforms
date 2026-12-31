import { type SpawnSyncReturns, spawnSync } from 'node:child_process'
import {
  appendFileSync,
  copyFileSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Installation } from '../../packages/api/src/index.ts'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

const version = '0.0.0-test'
const url = 'http://localhost:18080'
/** Kadu Forms, for Keycloak. */
const client = '00000000-0000-4000-8000-000000000000'
const directory = mkdtempSync(join(tmpdir(), 'kforms-'))

type Result = SpawnSyncReturns<string>
const run = (command: string, args: string[], input = '', cwd = directory): Result =>
  spawnSync(command, args, {
    cwd,
    input,
    encoding: 'utf8',
    env: { ...process.env, KFORMS_VERSION: version, E2E_URL: url },
  })
const kforms = (args: string[], input?: string) => run('./kforms', args, input)
/** As a person does it: with a terminal. */
const kformsInTerminal = (args: string, input: string) =>
  run('script', ['--quiet', '--return', '--command', `./kforms ${args}`, '/dev/null'], input)

const read = (file: string) => readFileSync(join(directory, file), 'utf8')
const files = () => readdirSync(directory).toSorted()
const institution = async () =>
  ((await (await fetch(`${url}/api/installation`)).json()) as Installation).institution
const brand = async () => (await fetch(`${url}/brand/style.css`)).text()
const inDatabase = (query: string) =>
  run('docker', [
    'compose',
    'exec',
    '--no-TTY',
    'database',
    'psql',
    '--username=kforms',
    '-Atc',
    query,
  ]).stdout.trim()
/** As its administrator would do it. */
const inKeycloak = (...args: string[]) =>
  run('docker', [
    'compose',
    'exec',
    '--no-TTY',
    'keycloak',
    'bash',
    '-c',
    `/opt/keycloak/bin/kcadm.sh ${args.join(' ')} --target-realm kforms --no-config --server http://localhost:8080/auth \
      --realm master --user admin --password "$KC_BOOTSTRAP_ADMIN_PASSWORD"`,
  ])
const signInPage = async () => (await fetch(`${url}/api/sign-in`)).text()
const left = (kind: 'container' | 'volume' | 'network') =>
  run('docker', [
    kind,
    'ls',
    ...(kind === 'container' ? ['--all'] : []),
    '--quiet',
    '--filter',
    'label=com.docker.compose.project=kforms-trial',
  ]).stdout.trim()

function expectOk(result: Result) {
  expect(result.status, result.stdout + result.stderr).toBe(0)
}
function expectRefused(result: Result, ...words: string[]) {
  expect(result.status).not.toBe(0)
  for (const word of words) expect(result.stdout + result.stderr).toContain(word)
}

beforeAll(() => {
  // A test that stopped in the middle, or a person that is trying it: it is not known, so nothing is deleted.
  expect(left('container'), 'there is already a trial in this machine').toBe('')
  for (const [image, file] of [
    ['kforms', 'Dockerfile'],
    ['kforms-keycloak', 'deploy/keycloak/Dockerfile'],
  ] as const) {
    const tag = `ghcr.io/kadulabs/${image}:${version}`
    const args = ['build', '--quiet', '--build-arg', `RELEASE=${version}`, '--file', file, '--tag', tag, '.']
    expectOk(run('docker', args, '', process.cwd()))
  }
  copyFileSync('kforms', join(directory, 'kforms'))
})
afterAll(() => {
  if (files().includes('compose.yaml')) expectOk(kforms(['uninstall', '--data'], 'sí\n'))
  rmSync(directory, { recursive: true })
})

describe('before installing', () => {
  test('without a terminal it does not ask: it says what is missing, and installs nothing', () => {
    expectRefused(kforms(['install']), 'DEPLOYMENT')
    expectRefused(kforms(['install', 'DEPLOYMENT=production']), 'INSTITUTION_NAME', 'PUBLIC_URL')
    expect(files()).toEqual(['kforms'])
  })

  test('a trial open to the network and a production without HTTPS are refused', () => {
    expectRefused(kforms(['install', 'DEPLOYMENT=trial', 'PUBLIC_URL=http://192.0.2.7:8080']), 'PUBLIC_URL')
    expectRefused(
      kforms([
        'install',
        'DEPLOYMENT=production',
        'INSTITUTION_NAME=X',
        'PUBLIC_URL=http://forms.example.org',
      ]),
      'PUBLIC_URL',
    )
    expect(files()).toEqual(['kforms'])
  })

  test('in a terminal it asks, and another answer installs nothing', () => {
    expectRefused(kformsInTerminal('install', 'demo\n'), '¿Para qué es?', 'No se ha instalado nada')
    expectRefused(
      kformsInTerminal('install', 'producción\nUniversidad de Ejemplo\nforms.example.org\n'),
      'PUBLIC_URL',
    )
    expect(files()).toEqual(['kforms'])
  })

  test('the other commands say that it is not installed', () => {
    for (const command of ['start', 'stop', 'status', 'logs', 'logo', 'try-email', 'uninstall'])
      expectRefused(kforms([command]), './kforms install')
    expectRefused(kforms(['delete']), 'delete')
  })
})

describe('installed', () => {
  test('one command leaves it working, and says its address', async () => {
    const result = kforms(['install', 'DEPLOYMENT=trial', `PUBLIC_URL=${url}`])
    expectOk(result)
    expect(result.stdout).toContain(url)
    expect(await institution()).toBe('Universidad de Ejemplo')
    expect(statSync(join(directory, '.env')).mode & 0o777).toBe(0o600)
    expect(kforms(['status']).stdout).toContain(version)
  })

  test('it only listens on the machine itself', () => {
    const { stdout } = run('docker', [
      'ps',
      '--filter',
      'label=com.docker.compose.project=kforms-trial',
      '--format',
      '{{.Ports}}',
    ])
    expect(stdout).toContain('127.0.0.1:18080->80/tcp')
    expect(stdout).not.toMatch(/0\.0\.0\.0|\[::\]/)
  })

  test('the tests of the browser pass here too', () => {
    // In its own directory: the usual one can be in use at the same time. With the image, a phone sees nothing else.
    const options = ['--output=test-results-install', '--project=computer']
    expectOk(run('pnpm', ['exec', 'playwright', 'test', ...options], '', process.cwd()))
  }, 300_000)

  test('its accounts are in its own address, and what is not needed outside is not there', async () => {
    expect((await fetch(`${url}/api/sign-in`, { redirect: 'manual' })).headers.get('location')).toMatch(
      new RegExp(`^${url}/auth/realms/kforms/`),
    )
    for (const path of ['/auth/health', '/auth/metrics'])
      expect((await fetch(url + path)).status, path).toBe(404)
  })

  test('a production has nobody of example', () => {
    const image = `ghcr.io/kadulabs/kforms-keycloak:${version}`
    // In place of starting, it says what it would import.
    const script = String.raw`printf '#!/bin/bash\nls data/import\n' > bin/kc.sh && exec kforms/start.sh start`
    const importedBy = (deployment: string) =>
      run('docker', [
        'run',
        '--rm',
        '--workdir=/opt/keycloak',
        `--env=DEPLOYMENT=${deployment}`,
        '--entrypoint=bash',
        image,
        '-c',
        script,
      ]).stdout.trim()
    expect(importedBy('production')).toBe('kforms-realm.json')
    expect(importedBy('trial').split('\n')).toEqual(['kforms-realm.json', 'kforms-users-0.json'])
  })

  test('to install it again changes nothing', () => {
    const before = read('.env')
    expectRefused(kforms(['install', 'DEPLOYMENT=trial']), 'Ya está instalado')
    expect(read('.env')).toBe(before)
  })

  test('its emails stay in it, also the one to try', async () => {
    const result = kforms(['try-email', 'ines@example.org'])
    expectOk(result)
    expect(result.stdout).toContain(`${url}/mail/`)
    expect((await fetch(`${url}/mail/`)).status).toBe(200)
    const { messages } = (await (await fetch(`${url}/mail/api/v1/messages`)).json()) as {
      messages: { Subject: string }[]
    }
    expect(messages.map(({ Subject }) => Subject)).toContain('Correo de prueba de Kadu Forms')
    expectRefused(kforms(['try-email', 'ines']), './kforms try-email')
  })

  test('the logo and the colour are seen in all the pages, also in the one to sign in', async () => {
    const logo = join(directory, 'logo.svg')
    writeFileSync(logo, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 16"></svg>')
    expectOk(kforms(['logo', logo, '--dark']))
    const { address } = ((await (await fetch(`${url}/api/installation`)).json()) as Installation).logo!
    expect((await fetch(url + address)).headers.get('content-type')).toBe('image/svg+xml')
    expect(await brand()).toContain(address)
    const sheet = /[^"]*sign-in\.css/.exec(await signInPage())![0]
    expect(await (await fetch(new URL(sheet, url))).text()).toContain("@import '/brand/style.css'")

    writeFileSync(logo, 'A photograph')
    expectRefused(kforms(['logo', logo]), 'SVG', 'PNG')
    expectRefused(kforms(['logo', `${logo}.old`]), 'No se puede leer')
    expect(await brand()).toContain(address)
    expectOk(kforms(['logo', '--none']))
    expect(await brand()).not.toContain('logo')
    rmSync(logo)
  })

  test('an option is changed with one command, and the rest of the file is the same', async () => {
    appendFileSync(join(directory, '.env'), '# Ask Ana before changing this\n')
    const before = read('.env')
    expectOk(kforms(['start', "INSTITUTION_NAME=Universitat d'Exemple", 'INSTITUTION_COLOR=#7b1e3a']))
    expect(await institution()).toBe("Universitat d'Exemple")
    expect(await signInPage()).toContain('Universitat d&#39;Exemple')
    expect(await brand()).toContain('--brand: #7b1e3a')
    expect(read('.env')).toBe(
      before
        .replace('Universidad de Ejemplo', "Universitat d'Exemple")
        .replace('INSTITUTION_COLOR=""', 'INSTITUTION_COLOR="#7b1e3a"'),
    )
    // Who may create forms is still known. Keycloak adds `multivalued` the first time that somebody signs in: if it is not
    // in the realm from the beginning, two people at once can make it forget the rest.
    const { stdout } = inKeycloak(`get clients/${client}/protocol-mappers/models`)
    expect(JSON.parse(stdout)).toMatchObject([
      { config: { 'claim.name': 'groups', 'id.token.claim': 'true', multivalued: 'true' } },
    ])
  })

  test('a wrong value changes nothing, and what runs goes on', async () => {
    const before = read('.env')
    expectRefused(kforms(['start', 'INSTITUTION_NAME=$HOME']), 'INSTITUTION_NAME', 'No se ha cambiado nada')
    expectRefused(
      kforms(['start', 'DEPLOYMENT=production', 'PUBLIC_URL=https://forms.example.org', 'HTTPS=automatic']),
      'DEPLOYMENT',
    )
    expect(read('.env')).toBe(before)
    expect(files()).toEqual(['.env', 'compose.yaml', 'kforms'])
    expect(await institution()).toBe("Universitat d'Exemple")
  })

  test('a second trial does not take the containers of the first one', () => {
    const other = mkdtempSync(join(tmpdir(), 'kforms-'))
    copyFileSync('kforms', join(other, 'kforms'))
    expectRefused(run('./kforms', ['install', 'DEPLOYMENT=trial'], '', other), directory)
    expect(readdirSync(other)).toEqual(['kforms'])
    rmSync(other, { recursive: true })
  })

  test('stopped, and removed without its data, it starts again as it was', async () => {
    const sent = inDatabase('select count(*) from submissions')
    expect(Number(sent), 'the tests of the browser send some').toBeGreaterThan(0)
    expectOk(inKeycloak('create users --set username=nuria'))
    expectOk(kforms(['stop']))
    await expect(institution()).rejects.toThrow()
    expectOk(kforms(['start']))
    expectOk(kforms(['uninstall']))
    expect(left('container')).toBe('')
    expectOk(kforms(['start']))
    expect(await institution()).toBe("Universitat d'Exemple")
    expect(inDatabase('select count(*) from submissions')).toBe(sent)
    expect(inKeycloak('get users --query username=nuria').stdout).toContain('"nuria"')
  })

  test('without the service of the accounts, the forms are still answered', async () => {
    expectOk(run('docker', ['compose', 'stop', 'keycloak']))
    const response = await fetch(`${url}/api/forms/encuesta-comedor/submissions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        version: 1,
        key: crypto.randomUUID(),
        answers: { 'how-often': { option: 'never' } },
      }),
    })
    expect(response.status).toBe(201)
    expect((await fetch(`${url}/api/sign-in`)).url).toBe(`${url}/manage?sign-in=failed`)
  })

  test('if the database stops, the status says it, and it works again when it comes back', async () => {
    expectOk(run('docker', ['compose', 'stop', 'database']))
    await expect
      .poll(() => kforms(['status']).stdout, { timeout: 60_000, interval: 1000 })
      .toContain('unhealthy')
    expectOk(kforms(['start']))
    expect(inDatabase('select 1')).toBe('1')
  })

  test('with a doubt nothing is deleted, and with a yes nothing is left', async () => {
    expectRefused(kforms(['uninstall', '--data'], 'no\n'), 'No se ha borrado nada')
    expect(await institution()).toBe("Universitat d'Exemple")
    expectOk(kforms(['uninstall', '--data'], 'sí\n'))
    expect(files()).toEqual(['kforms'])
    expect([left('container'), left('volume'), left('network')]).toEqual(['', '', ''])
  })
})
