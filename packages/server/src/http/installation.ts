import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { Installation } from '@kforms/api'

export const installationRoutes: FastifyPluginCallbackTypebox<{ institution: string }> = (
  app,
  { institution },
  done,
) => {
  app.get(
    '/api/installation',
    { config: { access: 'public' }, schema: { response: { 200: Installation } } },
    () => ({ institution }),
  )
  done()
}
