import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, Next, Session } from '@kforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import type { Identity, PendingSignIn } from '../identity.ts'
import { closeSession, openSession, sessionLength } from '../sessions.ts'
import { cookiesOf, personOf } from './access.ts'

interface Options {
  database: Database
  identity: Identity
  publicUrl: string
  /** Who can create forms. Anybody who signs in, if there is none. */
  creatorsGroup: string | undefined
}

/** Where somebody goes if it is not known where it was going. */
const usualPage = '/manage'
/** In seconds. Then it has to begin again. */
const signInLength = 600

export const sessionRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, identity, publicUrl, creatorsGroup },
  done,
) => {
  const cookies = cookiesOf(publicUrl)

  app.get(
    '/api/session',
    { config: { access: 'signed-in' }, schema: { response: { 200: Session, 401: ApiError } } },
    (request) => ({ person: personOf(request) }),
  )

  app.get(
    '/api/sign-in',
    {
      config: { access: 'public' },
      schema: { querystring: Type.Object({ to: Type.Optional(Type.String({ maxLength: 1000 })) }) },
    },
    async ({ query: { to }, log }, reply) => {
      try {
        const { url, pending } = await identity.start()
        const kept: Kept = { ...pending, to: addressHere(publicUrl, to) }
        reply.setCookie(cookies.signIn, encode(kept), { ...cookies.options, maxAge: signInLength })
        return reply.redirect(url, 303)
      } catch (error) {
        log.error(error)
        return reply.redirect(`${publicUrl}${usualPage}?sign-in=failed`, 303)
      }
    },
  )

  app.get('/api/sign-in/callback', { config: { access: 'public' } }, async (request, reply) => {
    reply.clearCookie(cookies.signIn, cookies.options)
    try {
      const { to, ...pending } = decode(request.cookies[cookies.signIn])
      const { account, idToken } = await identity.finish(new URL(request.url, publicUrl), pending)
      const earlier = request.cookies[cookies.session]
      if (earlier) await closeSession(database, earlier)
      const mayCreateForms = !creatorsGroup || account.groups.includes(creatorsGroup)
      const token = await openSession(database, account, idToken, mayCreateForms)
      reply.setCookie(cookies.session, token, { ...cookies.options, maxAge: sessionLength })
      return reply.redirect(to, 303)
    } catch (error) {
      request.log.warn(error)
      return reply.redirect(`${publicUrl}${usualPage}?sign-in=failed`, 303)
    }
  })

  app.post(
    '/api/sign-out',
    { config: { access: 'signed-in' }, schema: { response: { 200: Next, 401: ApiError, 403: ApiError } } },
    async (request, reply) => {
      const idToken = await closeSession(database, request.cookies[cookies.session]!)
      reply.clearCookie(cookies.session, cookies.options)
      try {
        return { next: idToken ? await identity.end(idToken) : '/' }
      } catch (error) {
        // Without the identity service nobody can enter again either.
        request.log.error(error)
        return { next: '/' }
      }
    },
  )
  done()
}

/** What the browser keeps while its person signs in. */
type Kept = PendingSignIn & { to: string }

const encode = (kept: Kept) => Buffer.from(JSON.stringify(kept)).toString('base64url')

function decode(value: string | undefined): Kept {
  if (!value) throw new Error('This browser had not begun to sign in, or it took too long.')
  return JSON.parse(Buffer.from(value, 'base64url').toString()) as Kept
}

/** Always whole, so that the browser cannot understand another server. */
function addressHere(publicUrl: string, to = usualPage): string {
  const url = URL.parse(to, publicUrl)
  const { origin } = new URL(publicUrl)
  return url?.origin === origin ? `${origin}${url.pathname}${url.search}` : `${origin}${usualPage}`
}
