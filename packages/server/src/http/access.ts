import type { Role } from '@kaduforms/api'
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import type { Database } from '../database.ts'
import { findMembership, type Membership } from '../forms.ts'
import { networkOf } from '../limits.ts'
import { type Parts, seesSubmission } from '../parts.ts'
import { findSession, type Person } from '../sessions.ts'

declare module 'fastify' {
  interface FastifyContextConfig {
    /**
     * Who can use the route. The ones of the API have to say it. A respondent is anybody, and it is known who if it has signed
     * in. The ones after it have to sign in: a creator can create forms, a viewer can see the submissions of the form of the
     * address, that is called `slug`, an editor also changes it, and its owner also removes it and decides who else can enter.
     * Who only has the summary sees none of the submissions, but what they say together. Somebody that is partial only sees some
     * of them. If the address has the `number` of one, it has to be one of
     * them, and it is checked before. If not, the route has to look only for those: `partsOf` says which ones they are.
     * An administrator runs the installation, and that lets it do nothing in the forms of the others.
     */
    access?: 'public' | 'respondent' | 'signed-in' | 'creator' | 'administrator' | Role
    /** It says what somebody has answered. Nobody can use it while who runs the installation hides it. */
    readsSubmissions?: true
    /** It removes something, or gives the form to somebody else. Nobody can while who runs the installation holds it. */
    needsRelease?: true
  }
  interface FastifyRequest {
    /** Who asks. Only in the routes that look at it. */
    signedIn: Person | undefined
    /** What it can do with the form of the address. Only in the routes that need it. */
    membership: Membership | undefined
  }
}

/** The cookies that this server gives. The code of the page cannot read them, and they never go to another server. */
export function cookiesOf(publicUrl: string) {
  const isSecure = publicUrl.startsWith('https:')
  // With this prefix, the browser refuses them if they come from another server of the same domain.
  const prefix = isSecure ? '__Host-' : ''
  return {
    session: `${prefix}kaduforms-session`,
    signIn: `${prefix}kaduforms-sign-in`,
    options: { path: '/', httpOnly: true, secure: isSecure, sameSite: 'lax' } as const,
  }
}

/** From less to more. */
const roles: Role[] = ['summary', 'partial', 'viewer', 'editor', 'owner']

/** Who asks. A route that uses it without needing it is a mistake of the program. */
export function personOf({ signedIn, routeOptions }: FastifyRequest): Person {
  if (!signedIn) throw new Error(`The route ${routeOptions.url} does not ask for somebody who has signed in.`)
  return signedIn
}

/** Who the limits count. Who has signed in is counted alone, and not with the rest of its network, that can be a whole campus. */
export const whoAsks = ({ signedIn, ip }: FastifyRequest): string => signedIn?.id ?? networkOf(ip)

/** The form of the address, that who asks can see. */
export function formOf({ membership, routeOptions }: FastifyRequest): string {
  if (!membership) throw new Error(`The route ${routeOptions.url} does not ask for who can see a form.`)
  return membership.formId
}

/** Who runs the installation. Somebody has to have checked the address: if not, anybody could write it in its account. */
export const administratorIn =
  (administrators: string[]) =>
  ({ email, isEmailVerified }: Person): boolean =>
    isEmailVerified && administrators.includes(email.toLowerCase())

/** Which submissions of that form who asks sees, if it does not see all of them. None of them, if it only sees the summary. */
export function partsOf({ membership, routeOptions }: FastifyRequest): Parts {
  if (!membership) throw new Error(`The route ${routeOptions.url} does not ask for who can see a form.`)
  return membership.parts
}

interface Options {
  database: Database
  isAdministrator: (person: Person) => boolean
  publicUrl: string
  refuse: (reply: FastifyReply, status: number, error: string) => FastifyReply
}

/** Check, before reading what it sends, that who asks can use the route. */
export function checkAccess(
  app: FastifyInstance,
  { database, isAdministrator, publicUrl, refuse }: Options,
): void {
  const { session } = cookiesOf(publicUrl)
  const { origin } = new URL(publicUrl)
  app.decorateRequest('signedIn', undefined)
  app.decorateRequest('membership', undefined)
  app.addHook('preParsing', async (request, reply) => {
    const { access } = request.routeOptions.config
    if (access === undefined || access === 'public') return
    const token = request.cookies[session]
    request.signedIn = token ? await findSession(database, token) : undefined
    if (!request.signedIn) return access === 'respondent' ? undefined : refuse(reply, 401, 'not_signed_in')
    // The browser says from which page it is asked. Another one could be using the session of who is looking at it.
    if (request.method !== 'GET' && request.headers.origin !== origin)
      return refuse(reply, 403, 'other_origin')
    if (access === 'respondent' || access === 'signed-in') return
    if (access === 'creator')
      return request.signedIn.mayCreateForms ? undefined : refuse(reply, 403, 'may_not_create')
    if (access === 'administrator')
      return isAdministrator(request.signedIn) ? undefined : refuse(reply, 403, 'not_administrator')
    const { slug, number } = request.params as { slug: string; number?: string }
    request.membership = await findMembership(database, slug, request.signedIn.id)
    // The same if it does not exist: who cannot see it does not know which ones there are.
    if (!request.membership || roles.indexOf(request.membership.role) < roles.indexOf(access))
      return refuse(reply, 403, 'not_shared')
    const { readsSubmissions, needsRelease } = request.routeOptions.config
    if (readsSubmissions && request.membership.hidesSubmissions)
      return refuse(reply, 403, 'submissions_hidden')
    if (needsRelease && request.membership.isHeld) return refuse(reply, 409, 'under_review')
    const { formId, parts } = request.membership
    // As if it did not exist, too.
    if (parts && number !== undefined && !(await seesSubmission(database, formId, number, parts)))
      return refuse(reply, 404, 'not_found')
  })
}
