import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, type Team, TeamAnswers } from '@kaduforms/api'
import {
  type Answer,
  answerLines,
  everyFilled,
  type Filled,
  type Form,
  teamQuestionsOf,
} from '@kaduforms/core'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import type { Received, Table } from '../received.ts'
import { fillIn, type TeamChange } from '../team.ts'
import { formOf, personOf } from './access.ts'

const refusals = { not_found: 404, changed: 409, invalid_answers: 422 } as const

/** What the unit fills in of a submission, that who can see the submissions can do. */
export const teamRoutes: FastifyPluginCallbackTypebox<{ database: Database; timeZone: string }> = (
  app,
  { database, timeZone },
  done,
) => {
  app.put(
    '/api/manage/forms/:slug/submissions/:number/team',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String(), number: Type.String() }),
        body: TeamAnswers,
        response: {
          200: Type.Object({ isDone: Type.Literal(true) }),
          400: ApiError,
          401: ApiError,
          403: ApiError,
          404: ApiError,
          409: ApiError,
          422: ApiError,
        },
      },
    },
    async (request, reply) => {
      const at = { formId: formOf(request), number: request.params.number, personId: personOf(request).id }
      const problem = await fillIn(database, at, request.body, timeZone)
      if (problem) return reply.code(refusals[problem]).send({ error: problem })
      return reply.send({ isDone: true })
    },
  )
  done()
}

/** What the unit fills in of a submission, for one of the people who do it. Nothing if it never has been asked for anything. */
export function teamFor(
  { versions }: Pick<Table, 'versions'>,
  { version, team, teamRevision, teamChanges }: Received,
  personId: string,
): { team?: Team } {
  const forms = [...versions.values()]
  const latest = forms[0]!
  const asked = new Set(teamQuestionsOf(latest))
  if (asked.size === 0 && team.length === 0 && teamChanges.length === 0) return {}
  const isLatest = latest === versions.get(version)
  const all = forms.flatMap(teamQuestionsOf).map(({ id }) => id)
  return {
    team: {
      ...(asked.size > 0 && !isLatest && { form: latest }),
      isAsked: asked.size > 0,
      answers: Object.fromEntries(
        team.flatMap(({ question, answer }) => (asked.has(question) ? [[question.id, answer]] : [])),
      ),
      revision: teamRevision,
      others: team
        .filter(({ question }) => !asked.has(question))
        .map((filled) => ({ label: filled.question.label, lines: linesOf(filled) })),
      changes: teamChanges.map(({ at, by, changed }) => ({
        at,
        ...(by && { by: { name: by.name, isYou: by.id === personId } }),
        changed: inOrder(changed, all).map(([id, { before, after }]) => {
          const [was, is] = [before, after].map((answer) => answer !== undefined && readIn(forms, id, answer))
          return {
            label: (is || was || undefined)?.question.label ?? id,
            ...(was && { before: linesOf(was) }),
            ...(is && { after: linesOf(is) }),
          }
        }),
      })),
    },
  }
}

/** As they are in the form. */
const inOrder = (changed: TeamChange['changed'], all: string[]) =>
  Object.entries(changed).toSorted(([one], [other]) => all.indexOf(one) - all.indexOf(other))

const linesOf = ({ question, answer }: Filled) => answerLines(question, answer)
/** With the last question that it can be of. */
const readIn = (forms: Form[], id: string, answer: Answer) => everyFilled(forms, { [id]: answer })[0]
