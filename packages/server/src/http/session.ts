import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, Next, Session } from '@kaduforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { hasForms } from '../forms.ts'
import { listHandovers } from '../handovers.ts'
import { countDoubts } from '../doubt-notices.ts'
import { countRequests } from '../inbox.ts'
import type { Identity, PendingSignIn } from '../identity.ts'
import { listMissing } from '../own-missing.ts'
import { countToReview } from '../reports.ts'
import { closeSession, openSession, type Person, sessionLength } from '../sessions.ts'
import { cookiesOf, personOf } from './access.ts'

interface Options {
  database: Database
  identity: Identity
  publicUrl: string
  isAdministrator: (person: Person) => boolean
  /** Who can create forms. Anybody who signs in, if there is none. */
  creatorsGroup: string | undefined
}

/** Where somebody goes if it is not known where it was going. */
const usualPage = '/manage'
/** What is asked with where to go then. */
const querystring = Type.Object({ to: Type.Optional(Type.String({ maxLength: 1000 })) })
/** In seconds. Then it has to begin again. */
const signInLength = 600

export const sessionRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, identity, publicUrl, creatorsGroup, isAdministrator },
  done,
) => {
  const cookies = cookiesOf(publicUrl)
  /** The page that says so. From there it can be tried again, to go where it was going. */
  const failed = (to = publicUrl + usualPage) => {
    const page = to.slice(publicUrl.length)
    const query = new URLSearchParams({ 'sign-in': 'failed', ...(page !== usualPage && { to: page }) })
    return `${publicUrl}${usualPage}?${query}`
  }

  const managesForms = async ({ id, mayCreateForms }: Person) =>
    mayCreateForms || (await hasForms(database, id)) || (await listHandovers(database, id)).length > 0

  app.get(
    '/api/session',
    { config: { access: 'signed-in' }, schema: { response: { 200: Session, 401: ApiError } } },
    async (request) => {
      const person = personOf(request)
      const [requests, doubts, missing] = await Promise.all([
        countRequests(database, person.id),
        countDoubts(database, person.id),
        listMissing(database, person.id),
      ])
      const total = missing.reduce((sum, { options }) => sum + options.length, 0)
      return {
        person,
        managesForms: await managesForms(person),
        ...(requests !== undefined && { requests }),
        ...(doubts !== undefined && { doubts }),
        ...(total > 0 && { missing: total }),
        ...(isAdministrator(person) && { toReview: await countToReview(database) }),
      }
    },
  )

  app.get(
    '/api/sign-in',
    { config: { access: 'public' }, schema: { querystring } },
    async ({ query, log }, reply) => {
      const to = addressHere(publicUrl, query.to ?? usualPage)
      try {
        const { url, pending } = await identity.start()
        const kept: Kept = { ...pending, to }
        reply.setCookie(cookies.signIn, encode(kept), { ...cookies.options, maxAge: signInLength })
        return reply.redirect(url, 303)
      } catch (error) {
        log.error(error)
        return reply.redirect(failed(to), 303)
      }
    },
  )

  app.get('/api/sign-in/callback', { config: { access: 'public' } }, async (request, reply) => {
    reply.clearCookie(cookies.signIn, cookies.options)
    let to: string | undefined
    try {
      const { to: page, ...pending } = decode(request.cookies[cookies.signIn])
      to = page
      const { account, idToken } = await identity.finish(new URL(request.url, publicUrl), pending)
      const earlier = request.cookies[cookies.session]
      if (earlier) await closeSession(database, earlier)
      const mayCreateForms = !creatorsGroup || account.groups.includes(creatorsGroup)
      const token = await openSession(database, account, idToken, mayCreateForms)
      reply.setCookie(cookies.session, token, { ...cookies.options, maxAge: sessionLength })
      return reply.redirect(page, 303)
    } catch (error) {
      request.log.warn(error)
      return reply.redirect(failed(to), 303)
    }
  })

  app.post(
    '/api/sign-out',
    {
      config: { access: 'signed-in' },
      schema: { querystring, response: { 200: Next, 401: ApiError, 403: ApiError } },
    },
    async (request, reply) => {
      const idToken = await closeSession(database, request.cookies[cookies.session]!)
      reply.clearCookie(cookies.session, cookies.options)
      const to = addressHere(publicUrl, request.query.to ?? '/')
      try {
        return { next: idToken ? await identity.end(idToken, to) : to }
      } catch (error) {
        // Without the identity service nobody can enter again either.
        request.log.error(error)
        return { next: to }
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
function addressHere(publicUrl: string, to: string): string {
  const url = URL.parse(to, publicUrl)
  const { origin } = new URL(publicUrl)
  return url?.origin === origin ? `${origin}${url.pathname}${url.search}` : `${origin}${usualPage}`
}
