import { parseEnv } from 'node:util'
import { expect, test } from 'vitest'
import { updateOptions } from '../src/install/options.ts'

const secret = expect.stringMatching(/^[\w-]{32}$/)
const passwordOf = (env: string) => parseEnv(env).DATABASE_PASSWORD
const trial = { DEPLOYMENT: 'trial' }
const production = {
  DEPLOYMENT: 'production',
  INSTITUTION_NAME: 'Universidad de Ejemplo',
  PUBLIC_URL: 'https://forms.example.org',
}

test('a trial needs nothing more, and only listens on the machine itself', () => {
  expect(parseEnv(updateOptions('', trial))).toEqual({
    DEPLOYMENT: 'trial',
    INSTITUTION_NAME: 'Universidad de Ejemplo',
    INSTITUTION_COLOR: '',
    PUBLIC_URL: 'http://localhost:8080',
    HTTPS: 'external',
    LISTEN: '127.0.0.1:8080',
    PROXY_ADDRESS: '',
    TIME_ZONE: 'Europe/Madrid',
    LANGUAGES: 'es,ca,en,eu,gl',
    FORM_CREATORS_GROUP: 'form-creators',
    ANTIVIRUS: 'no',
    LARGEST_FILE: '50',
    ADMINISTRATORS: 'lorena@example.org',
    CONTACT_EMAIL: 'formularios@example.org',
    PRIVACY_URL: '',
    ACCESSIBILITY_URL: '',
    LEGAL_NOTICE_URL: '',
    INVITATIONS_PER_DAY: '2000',
    DELETE_SUBMISSIONS: 'yes',
    EMAIL_SERVER: 'mail:1025',
    EMAIL_FROM: 'formularios@example.org',
    EMAIL_USER: '',
    EMAIL_PASSWORD: '',
    INBOX_SERVER: '',
    INBOX_ADDRESS: '',
    INBOX_USER: '',
    INBOX_PASSWORD: '',
    INBOX_TOKEN_URL: '',
    INBOX_CLIENT_ID: '',
    INBOX_CLIENT_SECRET: '',
    INBOX_SCOPE: 'https://outlook.office365.com/.default',
    KEYCLOAK_ADMIN_PASSWORD: secret,
    DATABASE_PASSWORD: secret,
    KEYCLOAK_DATABASE_PASSWORD: secret,
    KEYCLOAK_SETUP_SECRET: secret,
    IDENTITY_SECRET: secret,
    INSTALLED_AS: 'trial',
    COMPOSE_PROJECT_NAME: 'kaduforms-trial',
    COMPOSE_PROFILES: 'http,trial',
    ANTIVIRUS_SERVER: '',
    PUBLIC_HOST: 'localhost',
    PUBLIC_SCHEME: 'http',
  })
})

test('the pages of the university are written as they are', () => {
  const page = 'https://www.example.org:8443/datos/?a=1&b=dos%20tres#mis-derechos'
  expect(parseEnv(updateOptions('', { ...production, PRIVACY_URL: page })).PRIVACY_URL).toBe(page)
})

test('each installation has its own password, that stays when an option changes', () => {
  const [one, other] = [updateOptions('', trial), updateOptions('', trial)]
  expect(passwordOf(one)).not.toBe(passwordOf(other))
  expect(passwordOf(updateOptions(one, { INSTITUTION_NAME: 'Otra' }))).toBe(passwordOf(one))
  expect(() => updateOptions(one, { DATABASE_PASSWORD: '1234' })).toThrow('DATABASE_PASSWORD')
})

test('the port of a trial is the one of its address', () => {
  const env = parseEnv(updateOptions('', { ...trial, PUBLIC_URL: 'http://localhost:9000' }))
  expect(env.LISTEN).toBe('127.0.0.1:9000')
})

test('production obtains its certificate, or stays behind another proxy', () => {
  expect(parseEnv(updateOptions('', production))).toMatchObject({
    HTTPS: 'automatic',
    COMPOSE_PROJECT_NAME: 'kaduforms',
    COMPOSE_PROFILES: 'https,antivirus',
    ANTIVIRUS_SERVER: 'antivirus:3310',
    PUBLIC_HOST: 'forms.example.org',
  })
  expect(parseEnv(updateOptions('', { ...production, HTTPS: 'external' }))).toMatchObject({
    COMPOSE_PROFILES: 'http,antivirus',
    LISTEN: '127.0.0.1:8080',
  })
})

test('a proxy in another machine has to say who it is, to be believed', () => {
  const behind = { ...production, HTTPS: 'external', LISTEN: '192.0.2.5:8080' }
  expect(() => updateOptions('', behind)).toThrow('PROXY_ADDRESS')
  for (const PROXY_ADDRESS of ['192.0.2.7', '192.0.2.0/24,2001:db8::7,2001:db8::/32'])
    expect(parseEnv(updateOptions('', { ...behind, PROXY_ADDRESS }))).toMatchObject({ PROXY_ADDRESS })
  // With its own certificate there is none.
  expect(parseEnv(updateOptions('', { ...behind, HTTPS: 'automatic' })).PROXY_ADDRESS).toBe('')
})

test('production has an antivirus, that can be taken away', () => {
  expect(parseEnv(updateOptions('', { ...production, ANTIVIRUS: 'no' }))).toMatchObject({
    COMPOSE_PROFILES: 'https',
    ANTIVIRUS_SERVER: '',
  })
})

test.each([
  ['nothing', {}, ['DEPLOYMENT']],
  ['only that it is of production', { DEPLOYMENT: 'production' }, ['INSTITUTION_NAME', 'PUBLIC_URL']],
])('with %s, it says all that is missing', (_, changes, missing) => {
  for (const name of missing) expect(() => updateOptions('', changes)).toThrow(name)
})

test.each([
  ['DEPLOYMENT', 'demo'],
  ['INSTITUTION_NAME', ''],
  ['INSTITUTION_COLOR', 'granate'],
  ['INSTITUTION_COLOR', '#7b1'],
  ['INSTITUTION_NAME', 'A $NAME'],
  ['INSTITUTION_NAME', 'Two "words"'],
  ['INSTITUTION_NAME', 'Two\nlines'],
  ['INSTITUTION_NAME', 'x'.repeat(121)],
  ['PUBLIC_URL', 'http://forms.example.org'],
  ['PUBLIC_URL', 'forms.example.org'],
  ['PUBLIC_URL', 'https://forms.example.org/forms'],
  ['PUBLIC_URL', 'https://ana:1234@forms.example.org'],
  ['PUBLIC_URL', 'https://forms.example.org:8443'],
  ['HTTPS', 'yes'],
  ['LISTEN', '8080'],
  ['LISTEN', '127.0.0.1:0'],
  ['LISTEN', '300.0.0.1:8080'],
  ['PROXY_ADDRESS', 'proxy.example.org'],
  ['PROXY_ADDRESS', '192.0.2.7, 192.0.2.8'],
  ['PROXY_ADDRESS', '0.0.0.0/0'],
  ['PROXY_ADDRESS', '192.0.2.0/33'],
  ['TIME_ZONE', 'Madrid'],
  ['ANTIVIRUS', 'sí'],
  ['DELETE_SUBMISSIONS', 'sí'],
  ['LARGEST_FILE', '0'],
  ['LARGEST_FILE', '200'],
  ['LARGEST_FILE', '10 MB'],
  ['ADMINISTRATORS', 'lorena'],
  ['ADMINISTRATORS', 'lorena@example.org, otra@example.org'],
  ['CONTACT_EMAIL', 'Formularios <forms@example.org>'],
  ['PRIVACY_URL', 'www.example.org/datos'],
  ['PRIVACY_URL', 'https://www.example.org/${HOME}'],
  ['ACCESSIBILITY_URL', 'javascript:alert(1)'],
  ['LEGAL_NOTICE_URL', 'https://www.example.org/aviso legal'],
  ['INVITATIONS_PER_DAY', '0'],
  ['INVITATIONS_PER_DAY', 'muchas'],
  ['TIME_ZONE', '+01:00'],
  ['LANGUAGES', 'es, ca'],
  ['LANGUAGES', 'es,fr'],
  ['EMAIL_SERVER', 'smtp.example.org'],
  ['EMAIL_SERVER', 'smtp://smtp.example.org:587'],
  ['EMAIL_FROM', 'Formularios <forms@example.org>'],
  ['EMAIL_PASSWORD', '1234'],
])('%s cannot be «%s», and the message names it', (name, value) => {
  expect(() => updateOptions('', { ...production, [name]: value })).toThrow(name)
})

test.each([
  ['PUBLIC_URL', 'https://forms.example.org'],
  ['PUBLIC_URL', 'http://192.0.2.7:8080'],
  ['HTTPS', 'automatic'],
  ['LISTEN', '0.0.0.0:8080'],
  ['EMAIL_SERVER', 'smtp.example.org:587'],
])('a trial cannot have %s=%s: it is only for this machine', (name, value) => {
  expect(() => updateOptions('', { ...trial, [name]: value })).toThrow(name)
})

test('an option that does not exist is refused, and the message says which ones there are', () => {
  expect(() => updateOptions('', { ...trial, NAME: 'x' })).toThrow(/NAME[^]*INSTITUTION_NAME/)
  expect(() => updateOptions('', { ...trial, COMPOSE_PROFILES: 'https' })).toThrow('COMPOSE_PROFILES')
})

test('who runs the forms needs an address where people write', () => {
  const administrators = { ADMINISTRATORS: 'lorena@example.org,otra@example.org' }
  expect(() => updateOptions('', { ...production, ...administrators })).toThrow('CONTACT_EMAIL')
  const env = updateOptions('', { ...production, ...administrators, CONTACT_EMAIL: 'forms@example.org' })
  expect(parseEnv(env)).toMatchObject(administrators)
})

test('to send emails it needs an address, and the password goes with its user', () => {
  const email = { EMAIL_SERVER: 'smtp.example.org:587', EMAIL_FROM: 'forms@example.org' }
  expect(parseEnv(updateOptions('', { ...production, ...email }))).toMatchObject(email)
  expect(() => updateOptions('', { ...production, EMAIL_SERVER: email.EMAIL_SERVER })).toThrow('EMAIL_FROM')
  const user = { ...production, ...email, EMAIL_USER: String.raw`CAMPUS\forms` }
  expect(() => updateOptions('', user)).toThrow('EMAIL_PASSWORD')
  expect(() => updateOptions('', { ...user, EMAIL_PASSWORD: "it's" })).toThrow('EMAIL_PASSWORD')
  // Any other sign, although it means something in the file.
  const EMAIL_PASSWORD = String.raw`$HOME "#\n` + '`${X}'
  expect(parseEnv(updateOptions('', { ...user, EMAIL_PASSWORD }))).toMatchObject({
    EMAIL_USER: String.raw`CAMPUS\forms`,
    EMAIL_PASSWORD,
  })
})

const refused = (options: Record<string, string>, name: string) =>
  expect(() => updateOptions('', options)).toThrow(name)

test('to receive requests by email it needs a mailbox only for them, and a way to sign in', () => {
  const email = { EMAIL_SERVER: 'smtp.example.org:587', EMAIL_FROM: 'forms@example.org' }
  const inbox = { INBOX_SERVER: 'imap.example.org:993', INBOX_ADDRESS: 'solicitudes@example.org' }
  const withPassword = { ...production, ...email, ...inbox, INBOX_PASSWORD: '1234' }
  expect(parseEnv(updateOptions('', withPassword))).toMatchObject({ ...inbox, INBOX_PASSWORD: '1234' })
  const registered = {
    INBOX_TOKEN_URL: 'https://login.example.org/token',
    INBOX_CLIENT_ID: 'kaduforms',
    INBOX_CLIENT_SECRET: '5678',
  }
  const withToken = { ...production, ...email, ...inbox, ...registered }
  expect(parseEnv(updateOptions('', withToken))).toMatchObject(registered)
  // A trial can read a real one, and what it answers stays in it.
  expect(parseEnv(updateOptions('', { ...trial, ...inbox, INBOX_PASSWORD: '1234' }))).toMatchObject(inbox)
  refused({ ...withPassword, EMAIL_SERVER: '', EMAIL_FROM: '' }, 'INBOX_SERVER')
  refused({ ...withPassword, INBOX_SERVER: 'imap.example.org' }, 'INBOX_SERVER')
  refused({ ...withPassword, INBOX_ADDRESS: '' }, 'INBOX_ADDRESS')
  refused({ ...withPassword, INBOX_ADDRESS: 'forms+one@example.org' }, 'INBOX_ADDRESS')
  refused({ ...withPassword, INBOX_PASSWORD: '' }, 'INBOX_PASSWORD')
  refused({ ...withToken, INBOX_PASSWORD: '1234' }, 'INBOX_PASSWORD')
  refused({ ...withToken, INBOX_CLIENT_SECRET: '' }, 'INBOX_CLIENT_SECRET')
  refused({ ...withToken, INBOX_TOKEN_URL: 'http://login.example.org/token' }, 'INBOX_TOKEN_URL')
})

test.each(["Universitat d'Exemple", 'Universidade da Coruña (UDC) & Cía.', 'جامعة المثال', '例の大学'])(
  'a university can be called %s',
  (name) => {
    expect(parseEnv(updateOptions('', { ...trial, INSTITUTION_NAME: name })).INSTITUTION_NAME).toBe(name)
  },
)

test('to change an option keeps the rest, also what the person wrote', () => {
  const before = `# Ask Ana before changing this\n${updateOptions('', production)}\nMY_OWN=1 # of the override\n`
  const after = updateOptions(before, { INSTITUTION_NAME: 'Instituto Superior de Muestra' })
  expect(after).toBe(before.replace('"Universidad de Ejemplo"', '"Instituto Superior de Muestra"'))
})

test('to write it again changes nothing', () => {
  const env = updateOptions('', production)
  expect(updateOptions(env, {})).toBe(env)
})

test('an option of a new version is added with its explanation', () => {
  const env = updateOptions('', production)
  const old = env.replace(/\n# [^\n]*\n(?:# [^\n]*\n)*LISTEN=.*\n/, '\n')
  expect(old).not.toContain('LISTEN')
  expect(parseEnv(updateOptions(old, {}))).toEqual(parseEnv(env))
})

test('a value that was changed by hand is checked too, and what is calculated follows it', () => {
  const env = updateOptions('', production)
  expect(() => updateOptions(env.replace('https://', 'http://'), {})).toThrow('PUBLIC_URL')
  const moved = env.replace('forms.example.org', 'other.example.org')
  expect(parseEnv(updateOptions(moved, {})).PUBLIC_HOST).toBe('other.example.org')
})

test('a trial never becomes a production deployment', () => {
  const env = updateOptions('', trial)
  expect(() => updateOptions(env, production)).toThrow('DEPLOYMENT')
  expect(() =>
    updateOptions(env.replace('DEPLOYMENT="trial"', 'DEPLOYMENT="production"'), production),
  ).toThrow('DEPLOYMENT')
})
