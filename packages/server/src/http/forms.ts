import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, FormList, PublishedForm } from '@kforms/api'
import { Type } from 'typebox'
import type { Forms } from '../forms.ts'

const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

export const formRoutes: FastifyPluginCallbackTypebox<{ forms: Forms }> = (app, { forms }, done) => {
  app.get('/api/forms', { config: { access: 'public' }, schema: { response: { 200: FormList } } }, () => ({
    forms: Array.from(forms, ([slug, { title, summary }]) => ({
      slug,
      title,
      ...(summary !== undefined && { summary }),
    })).toSorted((a, b) => alphabet.compare(a.title, b.title)),
  }))

  app.get(
    '/api/forms/:slug',
    {
      config: { access: 'public' },
      schema: {
        params: Type.Object({ slug: Type.String() }),
        response: { 200: PublishedForm, 404: ApiError },
      },
    },
    ({ params: { slug } }, reply) => {
      const form = forms.get(slug)
      if (form) return { slug, form }
      reply.code(404)
      return { error: 'not_found' }
    },
  )
  done()
}
