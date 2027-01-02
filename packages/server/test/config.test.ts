import { expect, test } from 'vitest'
import { readConfig } from '../src/config.ts'

const databaseUrl = 'postgres://kaduforms:1234@database/kaduforms'
const valid = {
  INSTITUTION_NAME: 'Universidad de Ejemplo',
  DATABASE_URL: databaseUrl,
  PUBLIC_URL: 'https://forms.example.org',
  IDENTITY_SECRET: '5678',
}

test('the rest has a usual value', () => {
  expect(readConfig(valid)).toEqual({
    institution: 'Universidad de Ejemplo',
    color: undefined,
    isTrial: false,
    databaseUrl,
    publicUrl: 'https://forms.example.org',
    identity: { issuer: 'https://forms.example.org/auth/realms/kaduforms', url: undefined, secret: '5678' },
    timeZone: 'Europe/Madrid',
    languages: ['es', 'ca', 'en', 'eu', 'gl'],
    creatorsGroup: undefined,
    email: undefined,
    inbox: undefined,
    files: undefined,
    administrators: [],
    contact: undefined,
    links: {},
    invitationsPerDay: 2000,
    keepsSubmissions: false,
    host: '127.0.0.1',
    port: 3000,
  })
  const trial = readConfig({ ...valid, DEPLOYMENT: 'trial' })
  expect(readConfig({ ...valid, DELETE_SUBMISSIONS: 'no' }).keepsSubmissions).toBe(true)
  expect(trial.isTrial).toBe(true)
  expect(trial.files).toEqual({ limit: 50 })
})

test.each([
  ['INSTITUTION_NAME', undefined],
  ['INSTITUTION_NAME', '   '],
  ['INSTITUTION_COLOR', 'granate'],
  ['INSTITUTION_COLOR', '#7b1e3a; }'],
  ['DEPLOYMENT', 'demo'],
  ['DATABASE_URL', undefined],
  ['DATABASE_URL', 'mysql://database/kaduforms'],
  ['PUBLIC_URL', undefined],
  ['PUBLIC_URL', 'forms.example.org'],
  ['PUBLIC_URL', 'https://forms.example.org/'],
  ['IDENTITY_SECRET', undefined],
  ['EMAIL_SERVER', 'smtp.example.org'],
  ['EMAIL_SERVER', 'smtp://smtp.example.org:587'],
  ['EMAIL_USER', 'forms'],
  ['EMAIL_PASSWORD', '1234'],
  ['TIME_ZONE', 'Madrid'],
  ['TIME_ZONE', '+01:00'],
  ['LANGUAGES', 'es, ca'],
  ['LANGUAGES', 'es,fr'],
  ['LANGUAGES', 'es,es'],
  ['ANTIVIRUS_SERVER', 'antivirus'],
  ['LARGEST_FILE', '0'],
  ['LARGEST_FILE', '101'],
  ['LARGEST_FILE', '10 MB'],
  ['ADMINISTRATORS', 'Lorena Pastor'],
  ['ADMINISTRATORS', 'lorena@example.org, otra@example.org'],
  ['CONTACT_EMAIL', 'formularios'],
  ['PRIVACY_URL', 'www.example.org/datos'],
  ['ACCESSIBILITY_URL', 'javascript:alert(1)'],
  ['INVITATIONS_PER_DAY', '0'],
  ['INVITATIONS_PER_DAY', 'muchas'],
  ['DELETE_SUBMISSIONS', 'sí'],
  ['PORT', 'http'],
  ['PORT', '70000'],
  ['PORT', '1e3'],
])('%s=%s is refused, and the message names it', (name, value) => {
  expect(() => readConfig({ ...valid, [name]: value })).toThrow(name)
})

test('all that is wrong is said at once', () => {
  expect(() => readConfig({ PORT: 'http' })).toThrow(/INSTITUTION_NAME[^]*PORT/)
})

test('the password of the database is never in a message', () => {
  const wrong = { ...valid, DATABASE_URL: 'postgre://kaduforms:1234@database/kaduforms' }
  expect(() => readConfig(wrong)).toThrow(/^(?!.*1234)/s)
})

test('to send emails it needs a server and an address, and sometimes a user', () => {
  const email = { EMAIL_SERVER: 'smtp.example.org:587', EMAIL_FROM: 'forms@example.org' }
  expect(readConfig({ ...valid, ...email }).email).toEqual({
    server: 'smtp.example.org:587',
    from: 'forms@example.org',
  })
  const withUser = { ...valid, ...email, EMAIL_USER: 'forms', EMAIL_PASSWORD: '1234' }
  expect(readConfig(withUser).email).toMatchObject({ user: 'forms', password: '1234' })
  expect(() => readConfig({ ...valid, ...email, EMAIL_FROM: '' })).toThrow('EMAIL_FROM')
})

const email = { EMAIL_SERVER: 'smtp.example.org:587', EMAIL_FROM: 'forms@example.org' }
const inbox = { INBOX_SERVER: 'imap.example.org:993', INBOX_ADDRESS: 'Solicitudes@example.org' }
const registered = {
  INBOX_TOKEN_URL: 'https://login.example.org/token',
  INBOX_CLIENT_ID: 'kaduforms',
  INBOX_CLIENT_SECRET: '1234',
}

test('the mailbox of the requests is read with a password, or as what is registered', () => {
  const withPassword = { ...valid, ...email, ...inbox, INBOX_PASSWORD: '1234' }
  expect(readConfig(withPassword).inbox).toMatchObject({
    server: 'imap.example.org:993',
    address: 'solicitudes@example.org',
    user: 'Solicitudes@example.org',
    password: '1234',
    canBeOpen: false,
  })
  expect(readConfig({ ...withPassword, INBOX_USER: 'forms' }).inbox).toMatchObject({ user: 'forms' })
  expect(readConfig({ ...valid, ...email, ...inbox, ...registered }).inbox).toMatchObject({
    token: {
      url: 'https://login.example.org/token',
      client: 'kaduforms',
      secret: '1234',
      scope: 'https://outlook.office365.com/.default',
    },
  })
})

test.each([
  ['EMAIL_SERVER', { ...inbox, INBOX_PASSWORD: '1234' }],
  ['INBOX_ADDRESS', { ...email, INBOX_SERVER: inbox.INBOX_SERVER, INBOX_PASSWORD: '1234' }],
  ['INBOX_ADDRESS', { ...email, ...inbox, INBOX_PASSWORD: '1234', INBOX_ADDRESS: 'a+b@example.org' }],
  ['INBOX_SERVER', { ...email, ...inbox, INBOX_PASSWORD: '1234', INBOX_SERVER: 'imap.example.org' }],
  ['INBOX_PASSWORD', { ...email, ...inbox }],
  ['INBOX_PASSWORD', { ...email, ...inbox, ...registered, INBOX_PASSWORD: '1234' }],
  ['INBOX_CLIENT_SECRET', { ...email, ...inbox, ...registered, INBOX_CLIENT_SECRET: '' }],
  ['INBOX_TOKEN_URL', { ...email, ...inbox, ...registered, INBOX_TOKEN_URL: 'login.example.org' }],
])('it is not read if there is something wrong with %s', (name, options) => {
  expect(() => readConfig({ ...valid, ...options })).toThrow(name)
})

test('the pages of the university are only the ones that there are', () => {
  const pages = { PRIVACY_URL: 'https://www.example.org/datos?idioma=es#derechos', LEGAL_NOTICE_URL: '' }
  expect(readConfig({ ...valid, ...pages }).links).toEqual({ privacy: pages.PRIVACY_URL })
})

test('who runs it needs an address where people write', () => {
  const administrators = { ADMINISTRATORS: 'Lorena@example.org,otra@example.org' }
  expect(readConfig({ ...valid, ...administrators, CONTACT_EMAIL: 'forms@example.org' })).toMatchObject({
    administrators: ['lorena@example.org', 'otra@example.org'],
    contact: 'forms@example.org',
  })
  expect(() => readConfig({ ...valid, ...administrators })).toThrow('CONTACT_EMAIL')
})

test('in production, nothing is attached without an antivirus', () => {
  expect(readConfig({ ...valid, LARGEST_FILE: '20' }).files).toBeUndefined()
  expect(readConfig({ ...valid, LARGEST_FILE: '20', ANTIVIRUS_SERVER: 'antivirus:3310' }).files).toEqual({
    limit: 20,
    antivirus: 'antivirus:3310',
  })
})
