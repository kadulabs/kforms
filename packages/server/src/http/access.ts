import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import type { Database } from '../database.ts'
import { findSession, type Person } from '../sessions.ts'

declare module 'fastify' {
  interface FastifyContextConfig {
    /** Who can use the route. The ones of the API have to say it. */
    access?: 'public' | 'signed-in'
  }
  interface FastifyRequest {
    /** Who asks. Only in the routes that need somebody who has signed in. */
    signedIn: Person | undefined
  }
}

/** The cookies that this server gives. The code of the page cannot read them, and they never go to another server. */
export function cookiesOf(publicUrl: string) {
  const isSecure = publicUrl.startsWith('https:')
  // With this prefix, the browser refuses them if they come from another server of the same domain.
  const prefix = isSecure ? '__Host-' : ''
  return {
    session: `${prefix}kforms-session`,
    signIn: `${prefix}kforms-sign-in`,
    options: { path: '/', httpOnly: true, secure: isSecure, sameSite: 'lax' } as const,
  }
}

/** Who asks. A route that uses it without needing it is a mistake of the program. */
export function personOf({ signedIn, routeOptions }: FastifyRequest): Person {
  if (!signedIn) throw new Error(`The route ${routeOptions.url} does not ask for somebody who has signed in.`)
  return signedIn
}

interface Options {
  database: Database
  publicUrl: string
  refuse: (reply: FastifyReply, status: number, error: string) => FastifyReply
}

/** Check, before a route does anything, that who asks can use it. */
export function checkAccess(app: FastifyInstance, { database, publicUrl, refuse }: Options): void {
  const { session } = cookiesOf(publicUrl)
  const { origin } = new URL(publicUrl)
  app.decorateRequest('signedIn', undefined)
  app.addHook('preValidation', async (request, reply) => {
    if (request.routeOptions.config.access !== 'signed-in') return
    const token = request.cookies[session]
    request.signedIn = token ? await findSession(database, token) : undefined
    if (!request.signedIn) return refuse(reply, 401, 'not_signed_in')
    // The browser says from which page it is asked. Another one could be using the session of who is looking at it.
    if (request.method !== 'GET' && request.headers.origin !== origin)
      return refuse(reply, 403, 'other_origin')
  })
}
