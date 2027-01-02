import { type FastifyPluginCallbackTypebox, Type } from '@fastify/type-provider-typebox'
import { Installation, type Links } from '@kaduforms/api'
import type { Database } from '../database.ts'
import type { Attachments } from '../files.ts'
import { contentOfLogo, findLogo, type Logo } from '../logo.ts'

interface Options {
  database: Database
  institution: string
  /** Such as `#7b1e3a`. Without it, the one of Kadu Forms. */
  color: string | undefined
  attachments: Attachments | undefined
  contact: string | undefined
  links: Links
  takesReports: boolean
  takesEmail: boolean
  keepsSubmissions: boolean
  timeZone: string
  languages: string[]
}

/** From this shape on, the name of the university is already written in it. */
const wide = 2.5
const hasName = ({ ratio }: Logo) => ratio >= wide

export const installationRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  {
    database,
    institution,
    color,
    attachments,
    keepsSubmissions,
    contact,
    links,
    takesReports,
    takesEmail,
    timeZone,
    languages,
  },
  done,
) => {
  app.get(
    '/api/installation',
    { config: { access: 'public' }, schema: { response: { 200: Installation } } },
    async () => {
      const logo = await findLogo(database)
      return {
        institution,
        keepsSubmissions,
        takesReports,
        takesEmail,
        timeZone,
        languages,
        links,
        ...(contact && { contact }),
        ...(logo && { logo: { ...logo, hasName: hasName(logo) } }),
        ...(attachments && { files: { limit: attachments.limit, areScanned: Boolean(attachments.scan) } }),
      }
    },
  )

  app.get('/brand/style.css', async (_request, reply) =>
    reply
      .header('cache-control', 'no-cache')
      .type('text/css; charset=utf-8')
      .send(styleOf(color, await findLogo(database))),
  )

  app.get(
    '/brand/logo/:hash',
    { schema: { params: Type.Object({ hash: Type.String() }) } },
    async (request, reply) => {
      const logo = await contentOfLogo(database, request.params.hash)
      if (!logo) return reply.callNotFound()
      return reply
        .header('cache-control', 'public, max-age=31536000, immutable')
        .header('content-security-policy', imagePolicy)
        .type(logo.type)
        .send(logo.content)
    },
  )
  done()
}

/** An SVG can have programs inside, that would run if somebody opened it alone. Its own styles are part of the drawing. */
const imagePolicy = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; sandbox"

/**
 * What the sheets of the application and of the page to sign in need to know of the university. That page is of Keycloak,
 * where only the sheet can be changed: the logo goes there too. `:root` is twice to win to the usual values.
 */
function styleOf(color: string | undefined, logo: Logo | undefined): string {
  const values = {
    ...(color && { brand: color }),
    ...(logo && {
      'logo-content': "''",
      'logo-image': `url('${logo.address}')`,
      'logo-ratio': logo.ratio,
      ...(hasName(logo) && { 'logo-only-size': 'var(--logo-size)' }),
      ...(logo.isOnDark && { 'logo-plate': 'var(--text)', 'logo-padding': '0.375rem 0.625rem' }),
    }),
  }
  const lines = Object.entries(values).map(([name, value]) => `  --${name}: ${value};\n`)
  return `:root:root {\n${lines.join('')}}\n`
}
