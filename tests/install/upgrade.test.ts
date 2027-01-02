import { spawnSync } from 'node:child_process'
import { copyFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { buildImages, expectOk, expectRefused, left, newDirectory } from './script.ts'

// One of production, behind the proxy of the university. It can be at the same time as the trial of the other tests.
const [older, newer, broken] = ['0.0.0-test', '0.0.1-test', '0.0.2-test']
const project = 'kaduforms'
const address = '127.0.0.1:18081'
const url = `http://${address}`
const first = newDirectory(url, older)
const second = newDirectory(url, older)
const { directory, run, kaduforms, read, files } = first
/** Where it is installed now. */
let place = first

const code = `
  import { openDatabase } from '/app/packages/server/src/database.ts'
  import { addExamples } from '/app/packages/server/src/examples.ts'
  import { readForms } from '/app/packages/server/src/form-files.ts'
  const database = openDatabase(process.env.DATABASE_URL, () => undefined)
  await addExamples(database, readForms('/app/examples'))
  await database.end()`

async function answer() {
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
  return ((await response.json()) as { number: string }).number
}
const numbers = () => place.inDatabase('select number from submissions order by submitted_at').split('\n')
/** What somebody has attached, that here is looked at by the antivirus: more than one piece of it. */
async function attach() {
  const response = await fetch(
    `${url}/api/forms/ayudas-estancia/files?version=1&question=others&name=prueba.txt`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream' },
      body: 'Una prueba. '.repeat(200_000),
    },
  )
  expect(response.status).toBe(201)
}
const attached = () =>
  place.inDatabase("select count(*), md5(string_agg(content, '' order by place)) from file_pieces")
const accounts = () =>
  [...place.inKeycloak('get users --fields username').matchAll(/"username" : "(.+)"/g)].map(
    ([, name]) => name,
  )
const color = async () => /--brand: (.+);/.exec(await (await fetch(`${url}/brand/style.css`)).text())?.[1]
const copies = () => readdirSync(join(directory, 'backups')).map((name) => join(directory, 'backups', name))

/** What it had when the copy was made. */
let kept: string[]
let attachment: string
/** What it said when it was installed. */
let said: string

beforeAll(async () => {
  expect(left('container', project), 'Kadu Forms is already installed in this machine').toBe('')
  expect(left('volume', project), 'there is data of Kadu Forms in this machine').toBe('')
  buildImages(older)
  buildImages(newer)
  const installed = kaduforms([
    'install',
    'DEPLOYMENT=production',
    'INSTITUTION_NAME=Universidad de Ejemplo',
    'INSTITUTION_COLOR=#7b1e3a',
    'PUBLIC_URL=https://forms.example.org',
    'HTTPS=external',
    `LISTEN=${address}`,
  ])
  expectOk(installed)
  said = installed.stdout + installed.stderr
  expectOk(
    run('docker', ['compose', 'exec', '--no-TTY', 'server', 'node', '--input-type=module', '-e', code]),
  )
  first.inKeycloak('create users --set username=nuria')
  kept = [await answer(), await answer()]
  await attach()
  attachment = attached()
  expect(attachment).toMatch(/^3\|/)
})
afterAll(() => {
  if (place.files().includes('compose.yaml')) expectOk(place.kaduforms(['uninstall', '--data'], 'sí\n'))
  for (const { directory: used } of [first, second]) rmSync(used, { recursive: true })
  for (const image of ['kaduforms', 'kaduforms-keycloak'])
    spawnSync('docker', ['image', 'rm', `ghcr.io/kadulabs/${image}:${broken}`])
})

test('it says where the accounts are added, and not the password', () => {
  expect(said).toContain('https://forms.example.org/auth/admin')
  expect(said).toContain('KEYCLOAK_ADMIN_PASSWORD')
  const password = /^KEYCLOAK_ADMIN_PASSWORD="(.+)"$/m.exec(read('.env'))![1]!
  expect(said).not.toContain(password)
})

test('in production, the emails of a trial are nowhere', async () => {
  expect(await (await fetch(`${url}/mail/`)).text()).toContain('<div id="root">')
  expect(left('container', project).split('\n')).toHaveLength(5)
})

test('in production, a password is long, and the browser always comes with HTTPS', async () => {
  const change = 'set-password --username nuria --new-password'
  expect(() => first.inKeycloak(`${change} corta-1234`)).toThrow('12')
  first.inKeycloak(`${change} una-frase-que-recuerde`)
  expect((await fetch(url)).headers.get('strict-transport-security')).toBe('max-age=31536000')
})

describe('a copy', () => {
  test('is a single file, that only its owner can read', () => {
    const result = kaduforms(['backup'])
    expectOk(result)
    expect(copies()).toHaveLength(1)
    expect(result.stdout).toContain(copies()[0])
    expect(statSync(copies()[0]!).mode & 0o777).toBe(0o600)
    expect(files()).toEqual(['.env', 'backups', 'compose.yaml', 'kaduforms'])
  })

  test('is not written over another file, nor left in the middle', () => {
    expectRefused(kaduforms(['backup', 'kaduforms']), 'Ya existe')
    expectRefused(kaduforms(['backup', 'nowhere/copy.tar']), 'No se ha podido guardar')
    expect(files()).toEqual(['.env', 'backups', 'compose.yaml', 'kaduforms'])
  })
})

describe('to restore it', () => {
  test('without a yes, or with what is not a copy, nothing changes', async () => {
    await answer()
    const [before, options] = [numbers(), read('.env')]
    expectRefused(kaduforms(['restore', copies()[0]!], 'no\n'), 'No se ha cambiado nada')
    expectRefused(kaduforms(['restore', 'kaduforms'], 'sí\n'), 'no es una copia')
    // It has all its parts, but one of them is cut.
    const [parts, cut] = [join(directory, 'parts'), join(directory, 'cut.tar')]
    expectOk(run('sh', ['-c', `mkdir parts && tar -xf ${copies()[0]} -C parts`]))
    expectOk(
      run('sh', ['-c', 'head -c 9000 parts/kaduforms.dump > parts/x && mv parts/x parts/kaduforms.dump']),
    )
    expectOk(
      run('sh', ['-c', 'cd parts && tar -cf ../cut.tar .env compose.yaml kaduforms.dump keycloak.dump']),
    )
    expectRefused(kaduforms(['restore', cut], 'sí\n'), 'No se ha podido leer la copia')
    rmSync(parts, { recursive: true })
    rmSync(cut)
    expect(numbers()).toEqual(before)
    expect(read('.env')).toBe(options)
    expect(await color()).toBe('#7b1e3a')
  })

  test('it is as it was: the options, the answers and the accounts', async () => {
    expectOk(kaduforms(['start', 'INSTITUTION_COLOR=#1f4e5f']))
    expect(await color()).toBe('#1f4e5f')
    first.inKeycloak('create users --set username=pablo')
    expectOk(kaduforms(['restore', copies()[0]!], 'sí\n'))
    expect(numbers()).toEqual(kept)
    expect(accounts()).toEqual(['nuria'])
    expect(attached()).toBe(attachment)
    expect(await color()).toBe('#7b1e3a')
    expect(files()).toEqual(['.env', 'backups', 'compose.yaml', 'kaduforms'])
  })
})

describe('to upgrade', () => {
  test('nothing is lost, and there is a copy of just before', async () => {
    expect(kaduforms(['upgrade']).stdout).toContain(`Ya tiene la versión ${older}`)
    const result = kaduforms(['upgrade'], '', newer)
    expectOk(result)
    expect(result.stdout).toContain(`Actualizado de la versión ${older} a la ${newer}`)
    expect(kaduforms(['status']).stdout).toContain(`kaduforms:${newer}`)
    expect(numbers()).toEqual(kept)
    expect(accounts()).toEqual(['nuria'])
    expect(copies().filter((copy) => copy.includes(`before-${newer}`))).toHaveLength(1)
    kept.push(await answer())
  })

  test('to an older one is refused', () => {
    expectRefused(kaduforms(['upgrade']), newer, older)
  })

  test('if the new one does not start, it says how to go back', async () => {
    const file = join(directory, 'Dockerfile')
    writeFileSync(
      file,
      `FROM ghcr.io/kadulabs/kaduforms:${newer}
      USER root
      RUN sed -i 's/${newer}/${broken}/' /release/compose.yaml
      USER node
      CMD ["node", "-e", "process.exit(1)"]`,
    )
    expectOk(run('docker', ['build', '--quiet', '--tag', `ghcr.io/kadulabs/kaduforms:${broken}`, '.']))
    rmSync(file)
    const [from, to] = [newer, broken].map((version) => `ghcr.io/kadulabs/kaduforms-keycloak:${version}`)
    expectOk(run('docker', ['tag', from!, to!]))

    const copy = `before-${broken}`
    expectRefused(
      kaduforms(['upgrade'], '', broken),
      `./kaduforms restore ${join(directory, 'backups', copy)}`,
    )
    expectOk(kaduforms(['restore', copies().find((name) => name.includes(copy))!], 'sí\n'))
    expect(kaduforms(['status']).stdout).toContain(`kaduforms:${newer}`)
    expect(numbers()).toEqual(kept)
  })
})

test('a copy works in another place, with nothing else', async () => {
  expectOk(kaduforms(['stop']))
  expectOk(kaduforms(['backup', 'last.tar']))
  expect(run('docker', ['compose', 'ps', '--quiet']).stdout, 'it was stopped, and it still is').toBe('')
  copyFileSync(join(directory, 'last.tar'), join(second.directory, 'last.tar'))
  expectRefused(second.kaduforms(['restore', 'last.tar'], 'sí\n'), directory)
  expectOk(kaduforms(['uninstall', '--data'], 'sí\n'))
  expect(files()).toEqual(['backups', 'kaduforms', 'last.tar'])

  place = second
  // There is nothing to lose, so it does not ask.
  expectOk(second.kaduforms(['restore', 'last.tar']))
  expect(numbers()).toEqual(kept)
  expect(accounts()).toEqual(['nuria'])
  expect(attached()).toBe(attachment)
  expect(await color()).toBe('#7b1e3a')
})
