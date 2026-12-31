import { createHash, generateKeyPairSync, type KeyObject, sign } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { connectIdentity } from '../src/identity.ts'

const issuer = 'https://forms.example.org/auth/realms/kaduforms'
const secret = 'secret'
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })

/** The least of an identity service, as far as it is seen from here: its description, and to change a code for a token. */
let service: Server
let url: string
let claims: Record<string, unknown>
let named: string
let asked: { form: URLSearchParams; authorization: string | undefined }[]

beforeEach(async () => {
  named = issuer
  asked = []
  service = createServer(async (request, response) => {
    response.setHeader('content-type', 'application/json')
    if (request.url === '/.well-known/openid-configuration')
      return response.end(
        JSON.stringify({
          issuer: named,
          authorization_endpoint: `${issuer}/auth`,
          token_endpoint: `${url}/token`,
          end_session_endpoint: `${issuer}/logout`,
          jwks_uri: `${url}/certs`,
          id_token_signing_alg_values_supported: ['RS256'],
        }),
      )
    if (request.url === '/certs')
      return response.end(JSON.stringify({ keys: [publicKey.export({ format: 'jwk' })] }))
    const body = Buffer.concat(await request.toArray()).toString()
    asked.push({ form: new URLSearchParams(body), authorization: request.headers.authorization })
    return response.end(
      JSON.stringify({ access_token: 'x', token_type: 'Bearer', id_token: tokenWith(claims, privateKey) }),
    )
  })
  await new Promise<void>((resolve) => service.listen(0, '127.0.0.1', resolve))
  url = `http://127.0.0.1:${(service.address() as AddressInfo).port}`
})
afterEach(() => new Promise((resolve) => service.close(resolve)))

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
function tokenWith(body: Record<string, unknown>, key: KeyObject): string {
  const content = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode(body)}`
  return `${content}.${sign('RSA-SHA256', Buffer.from(content), key).toString('base64url')}`
}

const connect = () => connectIdentity({ issuer, url, secret, publicUrl: 'https://forms.example.org' })
/** What the service says of somebody that has just signed in. */
const claimsOf = (nonce: string, change = {}) => {
  const now = Math.floor(Date.now() / 1000)
  return { iss: issuer, aud: 'kaduforms', sub: '42', iat: now, exp: now + 60, nonce, ...change }
}
const comesBack = (state: string) =>
  new URL(`https://forms.example.org/api/sign-in/callback?code=the-code&state=${state}&iss=${issuer}`)

test('the browser goes to the public address, with nothing secret in it', async () => {
  const { url: address, pending } = await connect().start()
  const { origin, pathname, searchParams } = new URL(address)
  expect(origin + pathname).toBe(`${issuer}/auth`)
  expect(Object.fromEntries(searchParams)).toEqual({
    client_id: 'kaduforms',
    response_type: 'code',
    redirect_uri: 'https://forms.example.org/api/sign-in/callback',
    scope: 'openid profile email',
    state: pending.state,
    nonce: pending.nonce,
    code_challenge: createHash('sha256').update(pending.verifier).digest('base64url'),
    code_challenge_method: 'S256',
  })
})

test('who comes back is who the service says, asked inside the network', async () => {
  const identity = connect()
  const { pending } = await identity.start()
  claims = claimsOf(pending.nonce, {
    name: 'Inés Robledo',
    email: 'ines@example.org',
    email_verified: true,
    groups: ['form-creators', 7],
  })
  const { account, idToken } = await identity.finish(comesBack(pending.state), pending)
  expect(account).toEqual({
    subject: '42',
    name: 'Inés Robledo',
    email: 'ines@example.org',
    isEmailVerified: true,
    groups: ['form-creators'],
  })
  expect(idToken.split('.')).toHaveLength(3)
  const [{ form, authorization } = asked[0]!] = asked
  expect(authorization).toBe(`Basic ${Buffer.from(`kaduforms:${secret}`).toString('base64')}`)
  expect(form.get('code_verifier')).toBe(pending.verifier)
})

test('without a name there is always something to read', async () => {
  const identity = connect()
  const { pending } = await identity.start()
  claims = claimsOf(pending.nonce, { preferred_username: 'ines', name: ' ' })
  const { account } = await identity.finish(comesBack(pending.state), pending)
  expect(account).toMatchObject({ name: 'ines', email: '', isEmailVerified: false, groups: [] })
})

test.each([
  ['a token for another sign-in', { nonce: 'another' }],
  ['a token for another application', { aud: 'another' }],
  ['a token of another service', { iss: 'https://evil.example.com' }],
  ['a token that has ended', { exp: 1 }],
])('%s is refused', async (_, change) => {
  const identity = connect()
  const { pending } = await identity.start()
  claims = claimsOf(pending.nonce, change)
  await expect(identity.finish(comesBack(pending.state), pending)).rejects.toThrow()
})

test('an address that is not the answer to that sign-in is refused, without asking for anything', async () => {
  const identity = connect()
  const { pending } = await identity.start()
  await expect(identity.finish(comesBack('another'), pending)).rejects.toThrow()
  expect(asked).toEqual([])
})

test('to sign out, the service knows whose session it is and where to go back', async () => {
  const address = new URL(await connect().end('the-token', 'https://forms.example.org/survey'))
  expect(address.origin + address.pathname).toBe(`${issuer}/logout`)
  expect(Object.fromEntries(address.searchParams)).toEqual({
    client_id: 'kaduforms',
    id_token_hint: 'the-token',
    post_logout_redirect_uri: 'https://forms.example.org/survey',
  })
})

test('a service with another name is refused, and it is asked again the next time', async () => {
  const identity = connect()
  named = 'https://another.example.org'
  await expect(identity.start()).rejects.toThrow('https://another.example.org')
  named = issuer
  await expect(identity.start()).resolves.toBeDefined()
})
