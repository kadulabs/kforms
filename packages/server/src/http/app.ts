import fastifyStatic from '@fastify/static'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import type { ApiError } from '@kforms/api'
import fastify, { type FastifyError, type FastifyReply } from 'fastify'
import type { Forms } from '../forms.ts'
import { formRoutes } from './forms.ts'
import { installationRoutes } from './installation.ts'

declare module 'fastify' {
  interface FastifyContextConfig {
    /** Who can use the route. The ones of the API have to say it. */
    access?: 'public'
  }
}

export interface AppOptions {
  institution: string
  /** Directory of the compiled web application. */
  web: string
  /** The ones that anybody can answer. */
  forms: Forms
  /** Where the log is written. By default, the standard output. */
  log?: { write: (line: string) => void }
}

const isApi = (path: string) => /^\/api(\/|\?|$)/.test(path)

const securityHeaders = {
  'content-security-policy': [
    "default-src 'self'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
  ].join('; '),
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
}

export function buildApp({ institution, web, forms, log }: AppOptions) {
  const app = fastify({
    logger: {
      ...(log && { stream: log }),
      // Without the network address, the headers and what goes after `?`: they are data of people.
      serializers: {
        req: (request) => ({ method: request.method, path: request.url.split('?', 1)[0] }),
        res: (reply) => ({ status: reply.statusCode }),
      },
    },
  }).withTypeProvider<TypeBoxTypeProvider>()

  app.addHook('onRoute', ({ url, config }) => {
    if (isApi(url) && !config?.access) throw new Error(`The route ${url} does not say who can use it.`)
  })
  app.addHook('onRequest', async (_request, reply) => {
    reply.headers(securityHeaders)
  })

  app.setErrorHandler((error: FastifyError, request, reply) => {
    const status = error.statusCode ?? 500
    if (status >= 500) request.log.error(error)
    return sendError(reply, status, status >= 500 ? 'internal' : 'invalid_request')
  })
  // The application of the browser has its own addresses, and also the page of the ones that do not exist.
  app.setNotFoundHandler((request, reply) => {
    const isPage = request.method === 'GET' || request.method === 'HEAD'
    if (!isPage || isApi(request.url) || request.url.startsWith('/assets/'))
      return sendError(reply, 404, 'not_found')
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
  app.get('/healthz', { logLevel: 'warn' }, () => ({ status: 'ok' }))
  app.register(installationRoutes, { institution })
  app.register(formRoutes, { forms })

  return app
}

function sendError(reply: FastifyReply, status: number, error: string) {
  return reply.code(status).send({ error } satisfies ApiError)
}
