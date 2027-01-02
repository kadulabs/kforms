import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, readOnly, Results, ResultsQuery, SummaryLayout, WrittenAnswers } from '@kaduforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { type Filter, readResults, readWritten } from '../results.ts'
import { keepLayout } from '../summary-layout.ts'
import { onlyTogether } from '../together.ts'
import { formOf, partsOf } from './access.ts'

const filterOf = ({ from, to, only }: ResultsQuery, timeZone: string): Filter => ({
  from,
  to,
  only: only?.map(readOnly),
  timeZone,
})

const refused = { 401: ApiError, 403: ApiError }

/** What all the submissions of a form say together, for who can see them. */
export const resultRoutes: FastifyPluginCallbackTypebox<{ database: Database; timeZone: string }> = (
  app,
  { database, timeZone },
  done,
) => {
  app.get(
    '/api/manage/forms/:slug/results',
    {
      config: { access: 'summary', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String() }),
        querystring: ResultsQuery,
        response: { 200: Results, 400: ApiError, ...refused },
      },
    },
    async (request) => {
      const filter = filterOf(request.query, timeZone)
      const { by } = request.query
      if (request.membership?.role !== 'summary')
        return readResults(database, formOf(request), { parts: partsOf(request), filter, by })
      return onlyTogether(await readResults(database, formOf(request), { parts: undefined, filter, by }))
    },
  )

  app.put(
    '/api/manage/forms/:slug/summary-layout',
    {
      config: { access: 'editor' },
      schema: {
        params: Type.Object({ slug: Type.String() }),
        body: SummaryLayout,
        response: { 204: Type.Null(), 400: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      await keepLayout(database, formOf(request), request.body)
      return reply.code(204).send(null)
    },
  )

  app.get(
    '/api/manage/forms/:slug/results/:question',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String(), question: Type.String() }),
        querystring: Type.Object({
          ...ResultsQuery.properties,
          page: Type.Optional(Type.Integer({ minimum: 1 })),
        }),
        response: { 200: WrittenAnswers, 400: ApiError, 404: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const written = await readWritten(database, {
        formId: formOf(request),
        question: request.params.question,
        page: request.query.page ?? 1,
        parts: partsOf(request),
        filter: filterOf(request.query, timeZone),
      })
      return written ?? reply.code(404).send({ error: 'not_found' })
    },
  )
  done()
}
