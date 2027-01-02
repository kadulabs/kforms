import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const keycloak = 'http://localhost:5481'
const read = (name: string) =>
  readFileSync(
    fileURLToPath(new URL(`../../../deploy/keycloak/realm/kaduforms-${name}.json`, import.meta.url)),
    'utf8',
  )

/** The realm of a trial, with its people, in the Keycloak of compose.dev.yaml. If there was one with that name, it begins again. */
export async function createRealm(name: string, publicUrl: string) {
  const secret = randomBytes(24).toString('base64url')
  const values: Record<string, string> = {
    PUBLIC_URL: publicUrl,
    IDENTITY_SECRET: secret,
    PASSWORD_POLICY: '',
  }
  const realm = JSON.parse(
    read('realm').replaceAll(/\$\{(\w+)\}/g, (_, key: string) => values[key]!),
  ) as object
  const { users } = JSON.parse(read('users-0')) as { users: object[] }

  const signedIn = await fetch(`${keycloak}/realms/master/protocol/openid-connect/token`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'password',
      client_id: 'admin-cli',
      username: 'admin',
      password: 'admin',
    }),
  })
  const { access_token: token } = (await signedIn.json()) as { access_token: string }
  const ask = async (method: string, path: string, body?: object) => {
    const response = await fetch(`${keycloak}/admin/realms${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      ...(body && { body: JSON.stringify(body) }),
    })
    if (!response.ok && response.status !== 404)
      throw new Error(`${method} ${path}: ${await response.text()}`)
  }
  await ask('DELETE', `/${name}`)
  // As `apply-options.sh` does it in an installation, with the server of email of compose.dev.yaml.
  const smtpServer = {
    host: 'mail',
    port: '1025',
    from: 'formularios@example.org',
    fromDisplayName: 'Universidad de Ejemplo',
  }
  await ask('POST', '', {
    ...realm,
    realm: name,
    displayName: 'Universidad de Ejemplo',
    users,
    resetPasswordAllowed: true,
    smtpServer,
  })
  return { issuer: `${keycloak}/realms/${name}`, secret }
}
