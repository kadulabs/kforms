import fastifyCookie from '@fastify/cookie'
import fastifyStatic from '@fastify/static'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import type { ApiError, Links } from '@kaduforms/api'
import { videoSites } from '@kaduforms/core'
import fastify, { type FastifyError, type FastifyReply } from 'fastify'
import { usualInvitations, usualLanguages, usualTimeZone } from '../config.ts'
import type { Database } from '../database.ts'
import type { Email } from '../email.ts'
import type { Attachments } from '../files.ts'
import type { Identity } from '../identity.ts'
import { createLimit, everyLimit, type Limit } from '../limits.ts'
import { administratorIn, checkAccess } from './access.ts'
import { attemptRoutes } from './attempts.ts'
import { byEmailRoutes } from './by-email.ts'
import { collectionRoutes } from './collections.ts'
import { conversationRoutes } from './conversation.ts'
import { doubtRoutes } from './doubts.ts'
import { editingRoutes } from './editing.ts'
import { expectedRoutes } from './expected.ts'
import { fileRoutes } from './files.ts'
import { formRoutes, type SubmissionLimits } from './forms.ts'
import { handoverRoutes } from './handovers.ts'
import { deliveryRoutes } from './deliveries.ts'
import { documentRoutes } from './documents.ts'
import { imageRoutes } from './images.ts'
import { invitationRoutes, inviteeRoutes } from './invitations.ts'
import { installationRoutes } from './installation.ts'
import { manageRoutes } from './manage.ts'
import { markRoutes } from './marks.ts'
import { requestRoutes } from './requests.ts'
import { memberRoutes } from './members.ts'
import { nextFormRoutes } from './next-forms.ts'
import { noteRoutes } from './notes.ts'
import { joiningRoutes } from './joining.ts'
import { letterRoutes } from './letters.ts'
import { teamRoutes } from './team.ts'
import { ownRoutes } from './own.ts'
import { publicResultRoutes } from './public-results.ts'
import { reminderRoutes } from './reminders.ts'
import { removalRoutes } from './removals.ts'
import { savedTextRoutes } from './saved-texts.ts'
import { reportRoutes } from './reports.ts'
import { resultRoutes } from './results.ts'
import { sectionRoutes } from './sections.ts'
import { sessionRoutes } from './session.ts'
import { templateRoutes } from './templates.ts'
import { trashRoutes } from './trash.ts'

export interface AppOptions {
  institution: string
  /** The colour of the university, such as `#7b1e3a`. Without it, the one of Kadu Forms. */
  color?: string | undefined
  /** What is written in the browser to arrive here, without a slash at the end. */
  publicUrl: string
  identity: Identity
  /** The group that can create forms. Without it, anybody who signs in. */
  creatorsGroup?: string | undefined
  /** Without it, no email is sent. */
  email?: Email | undefined
  /** The addresses of who reviews the forms that look like a trick, in small letters. Without them, nobody can tell it. */
  administrators?: string[]
  /** Where people write when they have a doubt. */
  contact?: string | undefined
  /** Its pages about the data, the accessibility and the legal notice, that are in the foot of all of them. */
  links?: Links
  /** The address of the mailbox where the requests by email arrive. Without it, there are none. */
  inbox?: string | undefined
  /** How many people somebody can invite in a day. */
  invitationsPerDay?: number
  /** The one of the university, to know which day it is and for the dates that are written in an email. */
  timeZone?: string
  /** The ones of the pages that are not of a form. */
  languages?: string[]
  /** Directory of the compiled web application. */
  web: string
  database: Database
  /** Without them, no file can be attached. */
  attachments?: Attachments | undefined
  /** Nobody can remove what a form has received. */
  keepsSubmissions?: boolean
  /** How much can be sent. By default, what lets a whole classroom answer at the same time. */
  limits?: Partial<Limits>
  /** Where the log is written. By default, the standard output. */
  log?: { write: (line: string) => void }
}

interface Limits extends SubmissionLimits {
  /** In megabytes, for the files that come from the same network. */
  files: Limit
  /** For what is told of the forms from the same network. */
  reports: Limit
  /** For what is asked about them. */
  doubts: Limit
  /** For what is said of their help. */
  opinions: Limit
}

const isApi = (path: string) => /^\/api(\/|\?|$)/.test(path)
/** Nobody writes it in the browser: it is a part of a page. */
const isFile = (path: string) => /^\/(assets|brand)\//.test(path)

/** What is written of an address. Who has the identifier of an attempt, of a file, of an invitation, of a template or of the link of a form, can use it. */
const pathOf = (url: string) =>
  url
    .replace(/\?.*/s, '')
    .replace(
      /^(\/api\/(attempts|files|invitations|join|replies|templates)|\/(join|reply|template))\/[^/]+/,
      '$1/-',
    )

/** The page of a form to go inside one of another web. It never has anybody's account: see `embedded-pages.tsx` in `web`. */
const isEmbedded = (path: string) => path.startsWith('/embed/')

/** The page of some results, or of what somebody has been told. Its address is for who receives it: nobody finds it with a search. */
const isForWhoHasIt = (path: string) =>
  /^(\/embed)?\/[^/]+\/results\/?(\?|$)/.test(path) || path.startsWith('/reply/')

const headersOf = (path: string) => ({
  ...(isForWhoHasIt(path) && { 'x-robots-tag': 'noindex' }),
  'content-security-policy': [
    "default-src 'self'",
    "base-uri 'none'",
    "form-action 'self'",
    // The one of the form that is being written goes inside the page to try it.
    `frame-ancestors ${isEmbedded(path) ? '*' : "'self'"}`,
    "object-src 'none'",
    // The videos of the forms, that are in other webs.
    `frame-src 'self' ${Object.values(videoSites).join(' ')}`,
    "media-src 'self' https:",
  ].join('; '),
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
})

const tenMinutes = 600
const day = 86_400
const usualLimits = (): Limits => ({
  network: createLimit(300, tenMinutes),
  form: createLimit(6000, tenMinutes),
  files: everyLimit(createLimit(3000, tenMinutes), createLimit(20_000, day)),
  reports: createLimit(30, tenMinutes),
  doubts: createLimit(60, tenMinutes),
  opinions: createLimit(300, tenMinutes),
})

export function buildApp({
  institution,
  color,
  web,
  database,
  attachments,
  keepsSubmissions = false,
  limits: chosenLimits,
  log,
  ...options
}: AppOptions) {
  const { publicUrl, identity, creatorsGroup, email } = options
  const { invitationsPerDay = usualInvitations, timeZone = usualTimeZone } = options
  const { languages = usualLanguages.split(',') } = options
  const { administrators = [], contact, links = {}, inbox } = options
  const isAdministrator = administratorIn(administrators)
  const sendsEmail = Boolean(email)
  const limits = { ...usualLimits(), ...chosenLimits }
  const app = fastify({
    // The entry is always in front, and it says who asks. What came written before that could be invented.
    trustProxy: (_address, hop) => hop === 0,
    // What is in a cell can be a text, a number or nothing. Without this, each start would say that it is unusual.
    ajv: { customOptions: { allowUnionTypes: true } },
    logger: {
      ...(log && { stream: log }),
      // Without the network address, the headers and what goes after `?`: they are data of people.
      serializers: {
        req: (request) => ({ method: request.method, path: pathOf(request.url) }),
        res: (reply) => ({ status: reply.statusCode }),
        // PostgreSQL adds a part of what it could not keep, that can be what somebody has answered.
        err: ({ name, code, message, stack }: FastifyError) => ({
          type: name,
          code,
          message,
          stack: stack ?? '',
        }),
      },
    },
  }).withTypeProvider<TypeBoxTypeProvider>()

  app.addHook('onRoute', ({ url, config }) => {
    if (isApi(url) && !config?.access) throw new Error(`The route ${url} does not say who can use it.`)
  })
  app.addHook('onRequest', async (request, reply) => {
    reply.headers(headersOf(request.url))
    if (isApi(request.url)) reply.header('cache-control', 'no-store')
  })
  app.register(fastifyCookie)
  checkAccess(app, { database, isAdministrator, publicUrl, refuse: sendError })

  app.setErrorHandler((error: FastifyError, request, reply) => {
    const status = error.statusCode ?? 500
    if (status >= 500) request.log.error(error)
    return sendError(reply, status, status >= 500 ? 'internal' : 'invalid_request')
  })
  // The application of the browser has its own addresses, and also the page of the ones that do not exist.
  app.setNotFoundHandler((request, reply) => {
    const isPage = request.method === 'GET' || request.method === 'HEAD'
    if (!isPage || isApi(request.url) || isFile(request.url)) return sendError(reply, 404, 'not_found')
    return reply.sendFile('index.html')
  })

  app.register(fastifyStatic, {
    root: web,
    cacheControl: false,
    setHeaders: (reply, path) => {
      const hasHash = path.includes('/assets/')
      reply.header('cache-control', hasHash ? 'public, max-age=31536000, immutable' : 'no-cache')
    },
  })
  app.get('/healthz', { logLevel: 'warn' }, async () => {
    await database.query('select 1')
    return { status: 'ok' }
  })
  app.register(installationRoutes, {
    database,
    institution,
    color,
    attachments,
    keepsSubmissions,
    contact,
    links,
    takesReports: administrators.length > 0,
    takesEmail: inbox !== undefined,
    timeZone,
    languages,
  })
  app.register(formRoutes, { database, limits, sendsEmail, timeZone })
  app.register(attemptRoutes, { database, limits, sendsEmail, timeZone })
  app.register(sessionRoutes, { database, identity, publicUrl, creatorsGroup, isAdministrator })
  app.register(ownRoutes, { database, limits, sendsEmail, timeZone })
  const takesEmail = inbox !== undefined
  app.register(manageRoutes, { database, sendsEmail, takesEmail, timeZone, isAdministrator })
  app.register(collectionRoutes, { database })
  app.register(memberRoutes, { database, sendsEmail })
  app.register(handoverRoutes, { database, sendsEmail, timeZone })
  const sent = { institution, color, publicUrl, timeZone }
  app.register(invitationRoutes, { database, email, most: invitationsPerDay, ...sent })
  app.register(inviteeRoutes, { database })
  app.register(removalRoutes, { database, keepsSubmissions })
  app.register(reportRoutes, { database, administrators, sendsEmail, limit: limits.reports })
  app.register(doubtRoutes, { database, sendsEmail, limits })
  app.register(markRoutes, { database, sendsEmail })
  app.register(requestRoutes, { database, sendsEmail, timeZone })
  app.register(conversationRoutes, { database, sendsEmail })
  app.register(joiningRoutes, { database })
  app.register(byEmailRoutes, { database, timeZone, address: inbox })
  app.register(noteRoutes, { database })
  app.register(savedTextRoutes, { database })
  app.register(nextFormRoutes, { database })
  app.register(sectionRoutes, { database, isAdministrator })
  app.register(teamRoutes, { database, timeZone })
  app.register(deliveryRoutes, { database, timeZone, mostEmails: email && invitationsPerDay })
  app.register(letterRoutes, { database, timeZone })
  app.register(resultRoutes, { database, timeZone })
  app.register(expectedRoutes, { database, sendsEmail: email !== undefined })
  app.register(reminderRoutes, { database, email, most: invitationsPerDay, ...sent })
  app.register(publicResultRoutes, { database, timeZone })
  app.register(templateRoutes, { database })
  app.register(trashRoutes, { database, keepsSubmissions })
  app.register(editingRoutes, { database, attachments, sendsEmail })
  app.register(fileRoutes, { database, attachments, limit: limits.files })
  app.register(imageRoutes, { database, limit: limits.files })
  app.register(documentRoutes, { database, attachments, limit: limits.files })

  return app
}

function sendError(reply: FastifyReply, status: number, error: string) {
  return reply.code(status).send({ error } satisfies ApiError)
}
