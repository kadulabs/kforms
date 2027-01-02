import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  inChargeOfMissing,
  peopleToRemind,
  ReminderProposal,
  Reminders,
  SentTrial,
  TrialReminder,
} from '@kaduforms/api'
import type { FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import { leftToday } from '../asked-emails.ts'
import type { Database } from '../database.ts'
import { type Email, reasonOf } from '../email.ts'
import { readExpected } from '../expected.ts'
import { findForm, type FormVersion } from '../forms.ts'
import { invitationOf, proposalToWhoIsInCharge, senderOf, type Sent } from '../invitation-email.ts'
import { createLimit } from '../limits.ts'
import { verifiedEmail } from '../people.ts'
import { missingOf, remindWhoIsInCharge } from '../reminders.ts'
import { formOf, personOf } from './access.ts'
import { sendInFrame } from './email-frame.ts'

interface Options extends Sent {
  database: Database
  /** Without it, nobody can be reminded. */
  email: Email | undefined
  /** How many people somebody can write to in a day. */
  most: number
}

// Who only sees some of the submissions does not know what is missing.
const config = { access: 'viewer', readsSubmissions: true } as const
const params = Type.Object({ slug: Type.String(), question: Type.String() })
const refused = { 400: ApiError, 401: ApiError, 403: ApiError, 409: ApiError }

/** To write to who is in charge of what has not arrived. */
export const reminderRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, email, most, ...installation },
  done,
) => {
  /** For each person, in ten minutes: they arrive to its own mailbox. */
  const trials = createLimit(20, 600)
  const address = '/api/manage/forms/:slug/expected/:question/reminders'

  /** If somebody can answer it now: to remind something that cannot be sent makes no sense. */
  const openForm = async (slug: string): Promise<FormVersion | undefined> => {
    const form = await findForm(database, slug)
    return form?.state === 'open' ? form : undefined
  }

  /**
   * The one that the first of them is going to receive, or who is in charge of that option. Its links lead to the form, and not to be
   * left out of its emails.
   */
  const compose = async (
    request: FastifyRequest,
    question: string,
    { slug, form, opensAt, closesAt }: FormVersion,
    { option, ...mailing }: TrialReminder,
  ) => {
    const { id, name } = personOf(request)
    const { questions } = await readExpected(database, formOf(request))
    const asked = questions.find((each) => each.id === question)
    const to = `${installation.publicUrl}/${slug}`
    const options = asked?.options.filter(({ id: each }) => option === undefined || each === option) ?? []
    // If nobody can receive one now, as somebody has received it.
    const first = peopleToRemind(options)[0] ?? inChargeOfMissing(options)[0]
    return invitationOf(
      {
        form,
        isReminder: true,
        isAnonymous: false,
        ...mailing,
        owner: name,
        ownerEmail: await verifiedEmail(database, id),
        opensAt,
        closesAt,
        address: to,
        missing: asked ? missingOf({ form, address: to }, asked, first?.email) : [],
      },
      installation,
    )
  }

  app.get(
    `${address}/proposal`,
    { config, schema: { params, response: { 200: ReminderProposal, ...refused } } },
    async (request, reply) => {
      const found = await openForm(request.params.slug)
      if (!found) return reply.code(409).send({ error: 'not_open' })
      const { id, name } = personOf(request)
      return reply.send({
        from: senderOf(found.form, name, installation.institution),
        ...proposalToWhoIsInCharge(found.form, name),
        left: await leftToday(database, { personId: id, most }),
      })
    },
  )

  const querystring = Type.Pick(TrialReminder, ['option'])
  app.get(`${address}/email`, { config, schema: { params, querystring } }, async (request, reply) => {
    const { slug, question } = request.params
    const found = await openForm(slug)
    if (!found) return reply.code(409).send({ error: 'not_open' } satisfies ApiError)
    const proposal = proposalToWhoIsInCharge(found.form, personOf(request).name)
    const { html } = await compose(request, question, found, { ...proposal, ...request.query })
    return sendInFrame(reply, html!)
  })

  app.post(
    `${address}/trial`,
    {
      config,
      schema: {
        params,
        body: TrialReminder,
        response: { 200: SentTrial, ...refused, 429: ApiError, 502: ApiError },
      },
    },
    async (request, reply) => {
      const { slug, question } = request.params
      const { id } = personOf(request)
      const [found, to] = await Promise.all([openForm(slug), verifiedEmail(database, id)])
      if (!found) return reply.code(409).send({ error: 'not_open' })
      if (!email || !to) return reply.code(409).send({ error: 'no_email' })
      const wait = trials(id)
      if (wait !== undefined)
        return reply.code(429).header('retry-after', wait).send({ error: 'too_many_requests' })
      const message = await compose(request, question, found, request.body)
      try {
        await email.send({ to, ...message })
      } catch (error) {
        request.log.error({ reason: reasonOf(error) }, 'A trial of a reminder could not be sent')
        return reply.code(502).send({ error: 'not_sent' })
      }
      return reply.send({ to })
    },
  )

  app.post(
    address,
    {
      config,
      schema: {
        params,
        body: Reminders,
        response: { 200: Type.Object({ isDone: Type.Literal(true) }), ...refused },
      },
    },
    async (request, reply) => {
      if (!email) return reply.code(409).send({ error: 'no_email' })
      if (!(await openForm(request.params.slug))) return reply.code(409).send({ error: 'not_open' })
      const saying = {
        formId: formOf(request),
        question: request.params.question,
        personId: personOf(request).id,
      }
      const problem = await remindWhoIsInCharge(database, saying, request.body, most)
      if (problem) return reply.code(409).send({ error: problem })
      return reply.send({ isDone: true })
    },
  )
  done()
}
