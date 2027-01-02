import { spawnSync } from 'node:child_process'
import { appendFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { Installation } from '../../packages/api/src/index.ts'
import { buildImages, expectOk, expectRefused, left, newDirectory } from './script.ts'

const version = '0.0.0-test'
const url = 'http://localhost:18080'
const project = 'kaduforms-trial'
/** Kadu Forms, for Keycloak. */
const client = '00000000-0000-4000-8000-000000000000'
const { directory, run, kaduforms, read, files, inDatabase, inKeycloak } = newDirectory(url, version)
/** As a person does it: with a terminal. */
const kaduformsInTerminal = (args: string, input: string) =>
  run('script', ['--quiet', '--return', '--command', `./kaduforms ${args}`, '/dev/null'], input)

const institution = async () =>
  ((await (await fetch(`${url}/api/installation`)).json()) as Installation).institution
const brand = async () => (await fetch(`${url}/brand/style.css`)).text()
const signInPage = async () => (await fetch(`${url}/api/sign-in`)).text()

/** Something that somebody sends in one of the examples. */
const attach = async (content: string) => {
  const address = `${url}/api/forms/ayudas-estancia/files?version=1&question=others&name=prueba.txt`
  const headers = { 'content-type': 'application/octet-stream' }
  const response = await fetch(address, { method: 'POST', headers, body: content })
  return [response.status, ((await response.json()) as { error?: string }).error]
}

beforeAll(() => {
  // A test that stopped in the middle, or a person that is trying it: it is not known, so nothing is deleted.
  expect(left('container', project), 'there is already a trial in this machine').toBe('')
  buildImages(version)
})
afterAll(() => {
  if (files().includes('compose.yaml')) expectOk(kaduforms(['uninstall', '--data'], 'sí\n'))
  rmSync(directory, { recursive: true })
})

describe('before installing', () => {
  test('without a terminal it does not ask: it says what is missing, and installs nothing', () => {
    expectRefused(kaduforms(['install']), 'DEPLOYMENT')
    expectRefused(kaduforms(['install', 'DEPLOYMENT=production']), 'INSTITUTION_NAME', 'PUBLIC_URL')
    expect(files()).toEqual(['kaduforms'])
  })

  test('a trial open to the network and a production without HTTPS are refused', () => {
    expectRefused(
      kaduforms(['install', 'DEPLOYMENT=trial', 'PUBLIC_URL=http://192.0.2.7:8080']),
      'PUBLIC_URL',
    )
    expectRefused(
      kaduforms([
        'install',
        'DEPLOYMENT=production',
        'INSTITUTION_NAME=X',
        'PUBLIC_URL=http://forms.example.org',
      ]),
      'PUBLIC_URL',
    )
    expect(files()).toEqual(['kaduforms'])
  })

  test('in a terminal it asks, and another answer installs nothing', () => {
    expectRefused(kaduformsInTerminal('install', 'demo\n'), '¿Para qué es?', 'No se ha instalado nada')
    expectRefused(
      kaduformsInTerminal('install', 'producción\nUniversidad de Ejemplo\nforms.example.org\n'),
      'PUBLIC_URL',
    )
    expect(files()).toEqual(['kaduforms'])
  })

  test('the other commands say that it is not installed', () => {
    for (const command of [
      'start',
      'stop',
      'status',
      'logs',
      'backup',
      'upgrade',
      'logo',
      'try-email',
      'try-inbox',
      'uninstall',
    ])
      expectRefused(kaduforms([command]), './kaduforms install')
    expectRefused(kaduforms(['delete']), 'delete')
  })
})

describe('installed', () => {
  test('one command leaves it working, and says its address', async () => {
    const result = kaduforms(['install', 'DEPLOYMENT=trial', `PUBLIC_URL=${url}`])
    expectOk(result)
    expect(result.stdout).toContain(url)
    expect(result.stdout).toContain('con el usuario ines y la contraseña ines')
    // What Compose says when it is asked to remove nothing.
    expect(result.stdout + result.stderr).not.toContain('No stopped containers')
    expect(await institution()).toBe('Universidad de Ejemplo')
    expect(statSync(join(directory, '.env')).mode & 0o777).toBe(0o600)
    expect(kaduforms(['status']).stdout).toContain(version)
  })

  test('it only listens on the machine itself', () => {
    const { stdout } = run('docker', [
      'ps',
      '--filter',
      'label=com.docker.compose.project=kaduforms-trial',
      '--format',
      '{{.Ports}}',
    ])
    expect(stdout).toContain('127.0.0.1:18080->80/tcp')
    expect(stdout).not.toMatch(/0\.0\.0\.0|\[::\]/)
  })

  test('the tests of the browser pass here too', () => {
    // The ones of what an installation can break: its entry, its accounts, its emails and the page inside another one. The
    // rest would be the same as with the server of the tests, where all of them run.
    const specs = ['home', 'send', 'publish', 'submissions', 'members', 'email'].map(
      (name) => `e2e/${name}.spec.ts`,
    )
    // In its own directory: the usual one can be in use at the same time. With the image, a phone sees nothing else.
    const options = ['--output=test-results-install', '--project=computer']
    const env = { ...process.env, E2E_URL: url }
    expectOk(
      spawnSync('pnpm', ['exec', 'playwright', 'test', ...specs, ...options], { encoding: 'utf8', env }),
    )
  }, 300_000)

  test('its accounts are in its own address, and what is not needed outside is not there', async () => {
    expect((await fetch(`${url}/api/sign-in`, { redirect: 'manual' })).headers.get('location')).toMatch(
      new RegExp(`^${url}/auth/realms/kaduforms/`),
    )
    for (const path of ['/auth/health', '/auth/metrics'])
      expect((await fetch(url + path)).status, path).toBe(404)
  })

  test('nobody can try passwords without an end, and the ones of a trial are short', () => {
    expect(JSON.parse(inKeycloak('get realms/master'))).toMatchObject({
      bruteForceProtected: true,
      defaultLocale: 'es',
    })
    const realm = JSON.parse(inKeycloak('get realms/kaduforms')) as { passwordPolicy?: string }
    expect(realm).toMatchObject({ bruteForceProtected: true })
    expect(realm.passwordPolicy ?? '').toBe('')
  })

  test('a production has nobody of example', () => {
    const image = `ghcr.io/kadulabs/kaduforms-keycloak:${version}`
    // In place of starting, it says what it would import.
    const script = String.raw`printf '#!/bin/bash\nls data/import\n' > bin/kc.sh && exec kaduforms/start.sh start`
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
    expect(importedBy('production')).toBe('kaduforms-realm.json')
    expect(importedBy('trial').split('\n')).toEqual(['kaduforms-realm.json', 'kaduforms-users-0.json'])
  })

  test('to install it again changes nothing', () => {
    const before = read('.env')
    expectRefused(kaduforms(['install', 'DEPLOYMENT=trial']), 'Ya está instalado')
    expect(read('.env')).toBe(before)
  })

  test('its emails stay in it, also the one to try', async () => {
    const result = kaduforms(['try-email', 'ines@example.org'])
    expectOk(result)
    expect(result.stdout).toContain(`${url}/mail/`)
    expect((await fetch(`${url}/mail/`)).status).toBe(200)
    const { messages } = (await (await fetch(`${url}/mail/api/v1/messages`)).json()) as {
      messages: { Subject: string }[]
    }
    expect(messages.map(({ Subject }) => Subject)).toContain('Correo de prueba de Kadu Forms')
    expectRefused(kaduforms(['try-email', 'ines']), './kaduforms try-email')
    expectRefused(kaduforms(['try-inbox']), 'INBOX_SERVER')
  })

  test('the logo and the colour are seen in all the pages, also in the one to sign in', async () => {
    const logo = join(directory, 'logo.svg')
    writeFileSync(logo, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 16"></svg>')
    expectOk(kaduforms(['logo', logo, '--dark']))
    const { address } = ((await (await fetch(`${url}/api/installation`)).json()) as Installation).logo!
    expect((await fetch(url + address)).headers.get('content-type')).toBe('image/svg+xml')
    expect(await brand()).toContain(address)
    const sheet = /[^"]*sign-in\.css/.exec(await signInPage())![0]
    expect(await (await fetch(new URL(sheet, url))).text()).toContain("@import '/brand/style.css'")

    writeFileSync(logo, 'A photograph')
    expectRefused(kaduforms(['logo', logo]), 'SVG', 'PNG')
    expectRefused(kaduforms(['logo', `${logo}.old`]), 'No se puede leer')
    expect(await brand()).toContain(address)
    expectOk(kaduforms(['logo', '--none']))
    expect(await brand()).not.toContain('logo')
    rmSync(logo)
  })

  test('an option is changed with one command, and the rest of the file is the same', async () => {
    appendFileSync(join(directory, '.env'), '# Ask Ana before changing this\n')
    const before = read('.env')
    expectOk(kaduforms(['start', "INSTITUTION_NAME=Universitat d'Exemple", 'INSTITUTION_COLOR=#7b1e3a']))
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
    expect(JSON.parse(inKeycloak(`get clients/${client}/protocol-mappers/models`))).toMatchObject([
      { config: { 'claim.name': 'groups', 'id.token.claim': 'true', multivalued: 'true' } },
    ])
  })

  test('a wrong value changes nothing, and what runs goes on', async () => {
    const before = read('.env')
    expectRefused(
      kaduforms(['start', 'INSTITUTION_NAME=$HOME']),
      'INSTITUTION_NAME',
      'No se ha cambiado nada',
    )
    expectRefused(
      kaduforms([
        'start',
        'DEPLOYMENT=production',
        'PUBLIC_URL=https://forms.example.org',
        'HTTPS=automatic',
      ]),
      'DEPLOYMENT',
    )
    expect(read('.env')).toBe(before)
    expect(files()).toEqual(['.env', 'compose.yaml', 'kaduforms'])
    expect(await institution()).toBe("Universitat d'Exemple")
  })

  // It is downloaded the first time, and it is the largest one.
  test('with an antivirus, a file with a virus does not arrive, and to take it away stops it', async () => {
    // Every antivirus says that it is one, and it does nothing: https://www.eicar.org/download-anti-malware-testfile/
    const virus = [String.raw`X5O!P%@AP[4\PZX54(P^)7CC)7}$`, 'EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*'].join(
      '',
    )
    expect(await attach(virus)).toEqual([201, undefined])
    expectOk(kaduforms(['start', 'ANTIVIRUS=yes']))
    expect(await attach('nada')).toEqual([201, undefined])
    expect(await attach(virus)).toEqual([422, 'infected'])
    expect(kaduforms(['logs', 'server']).stdout).toMatch(/"virus":"[^"]*eicar/i)
    expectOk(kaduforms(['start', 'ANTIVIRUS=no']))
    expect(kaduforms(['status']).stdout).not.toContain('antivirus')
  }, 300_000)

  test('a second trial does not take the containers of the first one', () => {
    const other = newDirectory(url, version)
    expectRefused(other.kaduforms(['install', 'DEPLOYMENT=trial']), directory)
    expect(other.files()).toEqual(['kaduforms'])
    rmSync(other.directory, { recursive: true })
  })

  test('stopped, and removed without its data, it starts again as it was', async () => {
    const sent = inDatabase('select count(*) from submissions')
    expect(Number(sent), 'the tests of the browser send some').toBeGreaterThan(0)
    inKeycloak('create users --set username=nuria')
    expectOk(kaduforms(['stop']))
    await expect(institution()).rejects.toThrow()
    expectOk(kaduforms(['start']))
    expectOk(kaduforms(['uninstall']))
    expect(left('container', project)).toBe('')
    expectOk(kaduforms(['start']))
    expect(await institution()).toBe("Universitat d'Exemple")
    expect(inDatabase('select count(*) from submissions')).toBe(sent)
    expect(inKeycloak('get users --query username=nuria')).toContain('"nuria"')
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
      .poll(() => kaduforms(['status']).stdout, { timeout: 60_000, interval: 1000 })
      .toContain('unhealthy')
    expectOk(kaduforms(['start']))
    expect(inDatabase('select 1')).toBe('1')
  })

  test('it starts although Docker has not noticed yet all that has failed', async () => {
    expectOk(run('docker', ['compose', 'stop', 'server']))
    const entry = run('docker', ['compose', 'ps', '--quiet', 'entry-http']).stdout.trim()
    const failed = () =>
      Number(run('docker', ['inspect', '--format', '{{.State.Health.FailingStreak}}', entry]).stdout)
    await expect.poll(failed, { timeout: 60_000, interval: 500 }).toBe(2)
    // It asks every five seconds: the third time, when it says that it fails, would be while it starts.
    await new Promise((resolve) => setTimeout(resolve, 3500))
    expectOk(kaduforms(['start']))
  })

  test('with a doubt nothing is deleted, and with a yes nothing is left', async () => {
    expectRefused(kaduforms(['uninstall', '--data'], 'no\n'), 'No se ha borrado nada')
    expect(await institution()).toBe("Universitat d'Exemple")
    expectOk(kaduforms(['uninstall', '--data'], 'sí\n'))
    expect(files()).toEqual(['kaduforms'])
    expect((['container', 'volume', 'network'] as const).map((kind) => left(kind, project))).toEqual([
      '',
      '',
      '',
    ])
  })
})
