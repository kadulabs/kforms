import * as oidc from 'openid-client'

/** Who somebody is, as the identity service says it. */
export interface Account {
  subject: string
  name: string
  email: string
  /** If it is not, it can be the address of another person. */
  isEmailVerified: boolean
  groups: string[]
}

/** What has to be known at the end of a sign-in that has begun. Only its browser has it. */
export interface PendingSignIn {
  state: string
  nonce: string
  verifier: string
}

export interface Identity {
  /** Where the browser has to go to sign in. */
  start: () => Promise<{ url: string; pending: PendingSignIn }>
  /** Who has signed in, from the address where the browser comes back. It fails if it is not the answer to that sign-in. */
  finish: (address: URL, pending: PendingSignIn) => Promise<{ account: Account; idToken: string }>
  /** Where the browser has to go to sign out, and to come back to a page of this server. */
  end: (idToken: string, to: string) => Promise<string>
}

export interface IdentityOptions {
  /** The public address of the identity service, that it also uses as its name. */
  issuer: string
  /** Where this server finds it, if it is not in the public address. */
  url?: string | undefined
  secret: string
  /** The public address of this server. */
  publicUrl: string
}

const clientId = 'kaduforms'
const longestWait = 10

export function connectIdentity({ issuer, url = issuer, secret, publicUrl }: IdentityOptions): Identity {
  let loaded: Promise<oidc.Configuration> | undefined

  // The first time that somebody signs in: without it, everything else works.
  const configuration = () =>
    (loaded ??= load().catch((error: unknown) => {
      loaded = undefined
      throw error
    }))

  async function load(): Promise<oidc.Configuration> {
    const response = await fetch(`${url}/.well-known/openid-configuration`, {
      signal: AbortSignal.timeout(longestWait * 1000),
    })
    if (!response.ok) throw new Error(`The identity service has answered ${response.status}`)
    const metadata = (await response.json()) as oidc.ServerMetadata
    if (metadata.issuer !== issuer)
      throw new Error(`The identity service says that it is ${metadata.issuer}, and not ${issuer}`)
    const result = new oidc.Configuration(metadata, clientId, undefined, oidc.ClientSecretBasic(secret))
    result.timeout = longestWait
    // Between the containers there is no HTTPS. What the browser uses is the public address.
    if (url.startsWith('http:')) oidc.allowInsecureRequests(result)
    return result
  }

  return {
    async start() {
      const pending = {
        state: oidc.randomState(),
        nonce: oidc.randomNonce(),
        verifier: oidc.randomPKCECodeVerifier(),
      }
      const address = oidc.buildAuthorizationUrl(await configuration(), {
        redirect_uri: `${publicUrl}/api/sign-in/callback`,
        scope: 'openid profile email',
        state: pending.state,
        nonce: pending.nonce,
        code_challenge: await oidc.calculatePKCECodeChallenge(pending.verifier),
        code_challenge_method: 'S256',
      })
      return { url: address.href, pending }
    },

    async finish(address, { state, nonce, verifier }) {
      const tokens = await oidc.authorizationCodeGrant(await configuration(), address, {
        expectedState: state,
        expectedNonce: nonce,
        pkceCodeVerifier: verifier,
        idTokenExpected: true,
      })
      const claims = tokens.claims()!
      const { sub, name, preferred_username: username, email, email_verified: isVerified, groups } = claims
      return {
        account: {
          subject: sub,
          name: textOr(name, textOr(username, sub)),
          email: textOr(email, ''),
          isEmailVerified: isVerified === true,
          groups: Array.isArray(groups) ? groups.filter((group) => typeof group === 'string') : [],
        },
        idToken: tokens.id_token!,
      }
    },

    async end(idToken, to) {
      return oidc.buildEndSessionUrl(await configuration(), {
        id_token_hint: idToken,
        post_logout_redirect_uri: to,
      }).href
    },
  }
}

const textOr = (value: unknown, other: string) =>
  typeof value === 'string' && value.trim() ? value.trim() : other
