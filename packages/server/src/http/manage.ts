import { Readable } from 'node:stream'
import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  Allowlist,
  ApiError,
  byChange,
  byDate,
  byScore,
  canEdit,
  FormSettings,
  HiddenColumns,
  ManagedForm,
  ManagedFormList,
  ManagedSubmission,
  NewAllowed,
  type Reader,
  SubmissionQuery,
  SubmissionTable,
} from '@kaduforms/api'
import { nextStates, teamColumnsOf } from '@kaduforms/core'
import type { FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import { allow, stopAllowing } from '../allowlist.ts'
import { countDiscarded, emailOfSubmission } from '../by-email.ts'
import type { ConversationMessage } from '../conversation.ts'
import { listCollections } from '../collections.ts'
import type { Database } from '../database.ts'
import { listAttached } from '../downloads/attached.ts'
import { chooseDoubtNotice } from '../doubt-notices.ts'
import { type Download, formats, timeIn } from '../downloads/index.ts'
import { writeZip } from '../downloads/zip.ts'
import { listFormsOf, type ManagedForm as Listed } from '../forms.ts'
import { listHandovers } from '../handovers.ts'
import { hiddenColumnsOf, hideColumns } from '../hidden-columns.ts'
import { canBeJoined } from '../joining.ts'
import { readLinks } from '../next-forms.ts'
import { changeSettings } from '../publishing.ts'
import type { Person } from '../sessions.ts'
import { lettersOf } from '../letters.ts'
import { marksFor } from '../marks.ts'
import {
  filesOf,
  inPile,
  isToDo,
  othersOf,
  pilesOf,
  readTable,
  type Received,
  search,
  type StateSince,
  worthOf,
} from '../received.ts'
import { mayPutIn } from '../sections.ts'
import { listTrash } from '../trash.ts'
import { namesOf, readQuestions } from '../parts.ts'
import { formOf, partsOf, personOf } from './access.ts'
import { allowlistOf, readAllowed } from './allowlist.ts'
import { toHandover } from './handovers.ts'
import { teamFor } from './team.ts'
import { termOf } from './term.ts'

const params = Type.Object({ slug: Type.String() })
const refused = { 401: ApiError, 403: ApiError }
const pageSize = 50
/** What is told of the ones that could not be told: the rest is only counted. */
const mostUnreached = 5
/** Of the same person. */
const mostOthers = 20

/** What somebody can do with its forms, and with the ones that others have shared with it. */
interface Options {
  database: Database
  sendsEmail: boolean
  /** What people answer to an email arrives here. */
  takesEmail: boolean
  timeZone: string
  isAdministrator: (person: Person) => boolean
}

export const manageRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, sendsEmail, takesEmail, timeZone, isAdministrator },
  done,
) => {
  const toManagedForm = ({
    short,
    template,
    lastSubmissionAt,
    notified,
    opensAt,
    closesAt,
    closedMessage,
    finalMessage,
    timeLimit,
    languages,
    ownerEmail,
    emailQuestion,
    toReview,
    doubts,
    isOfGroup,
    stoppedAt,
    isStoppedForGood,
    hidesSubmissions,
    stoppedMessage,
    section,
    ...form
  }: Listed): ManagedForm => ({
    ...form,
    ...(canEdit(form.role) && section !== null && { section }),
    ...(stoppedAt && {
      stopped: {
        at: stoppedAt.toISOString(),
        isForGood: isStoppedForGood,
        hidesSubmissions,
        ...(stoppedMessage !== null && { message: stoppedMessage }),
      },
    }),
    ...(form.role !== 'owner' && ownerEmail !== null && { ownerEmail }),
    ...(isOfGroup && { isOfGroup }),
    ...(emailQuestion !== null && { emailQuestion }),
    ...(toReview !== null && { toReview }),
    ...(doubts !== null && { doubts }),
    ...(short !== null && { short }),
    ...(canEdit(form.role) && template !== null && { template }),
    ...termOf({ opensAt, closesAt }),
    ...(closedMessage !== null && { closedMessage }),
    ...(finalMessage !== null && { finalMessage }),
    ...(timeLimit !== null && { timeLimit }),
    ...(lastSubmissionAt && { lastSubmissionAt: lastSubmissionAt.toISOString() }),
    ...(canEdit(form.role) && { languages }),
    ...(sendsEmail && canEdit(form.role) && { notified }),
  })
  /** How who has sent it reads its score. */
  const readerOf = ({ person, email }: Received): Reader =>
    person ? 'account' : email && sendsEmail ? 'link' : 'nobody'
  /** And in which state it is, if it is a request: then it has had the link since it sent it. */
  const followerOf = (each: Received): Reader => (!each.person && each.hasCode ? 'link' : readerOf(each))
  /** The ones whose score can be published, or hidden. */
  const numbersOf = (submissions: Received[], what: Received['release'], reader?: Reader) =>
    submissions
      .filter(
        (each) => each.release === what && each.canChangeRelease && (!reader || readerOf(each) === reader),
      )
      .map(({ number }) => number)
  const readForm = async (request: FastifyRequest) => {
    const [form] = await listFormsOf(database, personOf(request).id, formOf(request))
    const parts = partsOf(request)
    return {
      ...toManagedForm(form!),
      ...(form!.role === 'partial' &&
        parts && { sees: namesOf(await readQuestions(database, formOf(request)), parts) }),
    }
  }

  app.get(
    '/api/manage/forms',
    { config: { access: 'signed-in' }, schema: { response: { 200: ManagedFormList, 401: ApiError } } },
    async (request) => {
      const { id } = personOf(request)
      const [forms, trash, handovers, collections] = await Promise.all([
        listFormsOf(database, id),
        listTrash(database, id),
        listHandovers(database, id),
        listCollections(database, id),
      ])
      return {
        forms: forms.map(toManagedForm),
        trashed: trash.length,
        handovers: handovers.map(toHandover),
        collections,
      }
    },
  )

  app.get(
    '/api/manage/forms/:slug',
    { config: { access: 'summary' }, schema: { params, response: { 200: ManagedForm, ...refused } } },
    readForm,
  )

  app.patch(
    '/api/manage/forms/:slug',
    {
      config: { access: 'editor' },
      schema: {
        params,
        body: FormSettings,
        response: { 200: ManagedForm, 400: ApiError, 409: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { section } = request.body
      const person = personOf(request)
      const who = {
        formId: formOf(request),
        personId: person.id,
        isAdministrator: isAdministrator(person),
      }
      if (section && !(await mayPutIn(database, section, who)))
        return reply.code(409).send({ error: 'not_that_section' })
      const problem = await changeSettings(database, formOf(request), request.body)
      if (problem) return reply.code(problem === 'wrong_dates' ? 422 : 409).send({ error: problem })
      // Who decides that they can be asked is who begins to answer them.
      if (request.body.takesDoubts) await chooseDoubtNotice(database, formOf(request), person.id, true)
      return reply.send(await readForm(request))
    },
  )

  app.get(
    '/api/manage/forms/:slug/submissions',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: {
        params,
        querystring: Type.Interface([SubmissionQuery], {
          page: Type.Optional(Type.Integer({ minimum: 1 })),
        }),
        response: { 200: SubmissionTable, 400: ApiError, ...refused },
      },
    },
    async (request) => {
      const [table, hidden, discarded] = await Promise.all([
        readTable(database, formOf(request), partsOf(request)),
        hiddenColumnsOf(database, { formId: formOf(request), personId: personOf(request).id }),
        // Nobody knows of which part is what has no answers.
        partsOf(request) ? 0 : countDiscarded(database, formOf(request)),
      ])
      const matching = searchAs(table, request.query)
      const found = inPile(matching, request.query)
      const piles = pilesOf(table, matching)
      const page = Math.min(request.query.page ?? 1, pageOf(Math.max(found.length - 1, 0)))
      const files = found.flatMap((each) => filesOf(table, each))
      const untold = table.submissions.filter(({ deliveredTo, notice }) => deliveredTo && !notice).length
      const unreached = table.submissions.flatMap(({ number, deliveredTo, notice }) =>
        deliveredTo && notice?.failure ? [{ number, email: deliveredTo, failure: notice.failure }] : [],
      )
      // There is none until the form is published.
      const [latest] = table.versions.values()
      return {
        columns: table.columns,
        hidden,
        hasChanges: table.hasChanges,
        hasPeople: table.hasPeople,
        ...(table.submissions.some(({ sender }) => sender) && { hasEmails: true as const }),
        ...(discarded > 0 && { discarded }),
        hasLanguages: table.hasLanguages,
        hasScores: table.submissions.some(({ score }) => score),
        ...(sendsEmail && table.isDelivered && untold > 0 && { untold }),
        ...(unreached.length > 0 && {
          unreached: { total: unreached.length, first: unreached.slice(0, mostUnreached) },
        }),
        ...(latest && teamColumnsOf(latest).length > 0 && { hasTeamSheet: true as const }),
        ...(piles && { piles }),
        ...(table.states.length > 0 && {
          states: table.states.map((state) => ({
            ...state,
            total: inPile(matching, { state: state.id }).length,
          })),
        }),
        ...(table.isReleasing && {
          toRelease: numbersOf(matching, 'unreleased'),
          toHide: numbersOf(matching, 'released'),
          readByLink: numbersOf(matching, 'unreleased', 'link'),
          notRead: numbersOf(matching, 'unreleased', 'nobody'),
        }),
        submissions: found
          .slice((page - 1) * pageSize, page * pageSize)
          .map(
            ({
              number,
              submittedAt,
              changedAt,
              person,
              deliveredTo,
              sender,
              language,
              texts,
              score,
              before,
              verdicts,
              state,
              correctUntil,
              notes,
              isUnanswered,
              ...each
            }) => ({
              number,
              submittedAt: submittedAt.toISOString(),
              ...(changedAt && { changedAt: changedAt.toISOString() }),
              ...(person && { person }),
              ...(deliveredTo && { deliveredTo }),
              ...(sender && { sender }),
              ...(language && { language }),
              texts,
              ...(score && {
                score: {
                  points: score.points,
                  of: worthOf(score),
                  ...(score.pending && { pending: score.pending.questions }),
                  ...(before !== undefined && { before }),
                },
                verdicts,
              }),
              ...(state && { state }),
              ...(state && correctUntil && { correctUntil: correctUntil.toISOString() }),
              ...(notes.length > 0 && { notes: notes.length }),
              ...(isUnanswered && { isUnanswered }),
              ...releaseIn(each),
            }),
          ),
        total: table.submissions.length,
        found: found.length,
        page,
        pageSize,
        ...(files.length > 0 && { filesSize: files.reduce((sum, { file }) => sum + file.size, 0) }),
      }
    },
  )

  app.put(
    '/api/manage/forms/:slug/columns',
    {
      config: { access: 'partial' },
      schema: {
        params,
        body: HiddenColumns,
        response: { 200: HiddenColumns, 400: ApiError, ...refused },
      },
    },
    async (request) => {
      const { hidden } = request.body
      await hideColumns(database, { formId: formOf(request), personId: personOf(request).id }, hidden)
      return { hidden }
    },
  )

  app.get(
    '/api/manage/forms/:slug/submissions/:number',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String(), number: Type.String() }),
        querystring: SubmissionQuery,
        response: { 200: ManagedSubmission, 400: ApiError, 404: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const table = await readTable(database, formOf(request), partsOf(request))
      const isIt = ({ number }: { number: string }) => number === request.params.number
      const submission = table.submissions.find(isIt)
      if (!submission) {
        reply.code(404)
        return { error: 'not_found' }
      }
      const found = searchAs(table, request.query)
      const index = found.findIndex(isIt)
      const [previous, next] = [found[index - 1]?.number, found[index + 1]?.number]
      const nextPending = [...found.slice(index + 1), ...found.slice(0, Math.max(index, 0))].find((each) =>
        isToDo(each),
      )
      // The place is the one that it has in all of them: when it is corrected, it is no longer in the same pile.
      const inTable = inPile(found, request.query).findIndex(isIt)
      const email = await emailOfSubmission(database, formOf(request), submission.number)
      const canJoin =
        email && (await canBeJoined(database, { formId: formOf(request), number: submission.number }))
      const others = (submission.state ? othersOf(table, submission) : [])
        .slice(0, mostOthers)
        .map(({ number, submittedAt, state }) => ({
          number,
          submittedAt: submittedAt.toISOString(),
          state: state!,
        }))
      return {
        number: submission.number,
        submittedAt: submission.submittedAt.toISOString(),
        ...(submission.startedAt && { startedAt: submission.startedAt.toISOString() }),
        ...(submission.changedAt && { changedAt: submission.changedAt.toISOString() }),
        ...(submission.isTimeOver && { isTimeOver: true }),
        ...(submission.person && { person: submission.person }),
        ...(submission.deliveredTo && { deliveredTo: submission.deliveredTo }),
        ...(submission.sender && { sender: submission.sender }),
        ...(email && { email }),
        ...(submission.notice && { notice: submission.notice }),
        ...(submission.language && { language: submission.language }),
        form: table.versions.get(submission.version)!,
        ...(submission.version !== [...table.versions.keys()][0] && { versionBefore: submission.version }),
        answers: submission.answers,
        ...(submission.score && { marks: marksFor(submission.marks, personOf(request).id) }),
        ...(submission.comment !== null && { comment: submission.comment }),
        ...releaseIn(submission),
        ...(submission.release && { reader: readerOf(submission) }),
        ...(nextPending && { nextPending: nextPending.number }),
        ...(submission.state && {
          request: {
            state: submission.state,
            next: nextStates([...table.versions.values()][0]!, submission.state)
              // If nobody knows who has sent it, nobody can correct it.
              .filter(({ phase }) => phase !== 'waiting' || followerOf(submission) !== 'nobody'),
            changes: submission.stateChanges.map((change) => doneFor(change, personOf(request).id)),
            amendments: submission.amendments.map((amendment) => doneFor(amendment, personOf(request).id)),
            reader: followerOf(submission),
            ...(sendsEmail && submission.email && { email: submission.email }),
            messages: submission.messages.map((message) => messageFor(message, personOf(request).id)),
            ...(submission.isUnanswered && { isUnanswered: true as const }),
            ...(takesEmail && { takesEmail }),
            ...(others.length > 0 && { others }),
            ...(canJoin && { canJoin }),
          },
        }),
        notes: submission.notes.map(({ by, ...note }) => {
          const isYou = by?.id === personOf(request).id
          return {
            ...note,
            ...(by && { by: { name: by.name, isYou } }),
            ...((isYou || request.membership?.role === 'owner') && { canRemove: true }),
          }
        }),
        ...teamFor(table, submission, personOf(request).id),
        letters: lettersOf([...table.versions.values()][0]!, submission.state?.id, submission.language),
        ...(await readLinks(database, {
          formId: formOf(request),
          number: submission.number,
          personId: personOf(request).id,
        })),
        ...(index >= 0 && {
          place: {
            position: index + 1,
            found: found.length,
            page: pageOf(Math.max(inTable, 0)),
            ...(previous && { previous }),
            ...(next && { next }),
          },
        }),
      }
    },
  )

  const DownloadQuery = Type.Interface([SubmissionQuery], {
    timeZone: Type.Optional(Type.String({ description: 'Such as `Europe/Madrid`' })),
  })
  const asDownload = {
    config: { access: 'partial', readsSubmissions: true },
    schema: { params, querystring: DownloadQuery },
  } as const
  const download = async (request: FastifyRequest): Promise<Omit<Download, 'slug'> | undefined> => {
    const query = request.query as SubmissionQuery & { timeZone?: string }
    const localTime = timeIn(query.timeZone)
    if (!localTime) return undefined
    const table = await readTable(database, formOf(request), partsOf(request))
    return { table, submissions: inPile(searchAs(table, query), query), localTime, timeZone }
  }

  for (const [extension, { type, write }] of Object.entries(formats))
    app.get(`/api/manage/forms/:slug/submissions.${extension}`, asDownload, async (request, reply) => {
      const { slug } = request.params
      const asked = await download(request)
      if (!asked) return reply.code(400).send({ error: 'invalid_request' } satisfies ApiError)
      return reply
        .type(type)
        .header('content-disposition', `attachment; filename="${slug}.${extension}"`)
        .send(write({ slug, ...asked }))
    })

  const FileQuery = Type.Interface([DownloadQuery], {
    question: Type.Optional(Type.String({ description: 'Only the files of this one' })),
  })
  app.get(
    '/api/manage/forms/:slug/submissions.zip',
    { config: { access: 'partial', readsSubmissions: true }, schema: { params, querystring: FileQuery } },
    async (request, reply) => {
      const asked = await download(request)
      if (!asked) return reply.code(400).send({ error: 'invalid_request' } satisfies ApiError)
      const { question } = request.query
      const { size, content } = writeZip(await listAttached(database, formOf(request), asked, question))
      return reply
        .type('application/zip')
        .header('content-length', size)
        .header('content-disposition', `attachment; filename="${request.params.slug}-ficheros.zip"`)
        .send(Readable.from(content()))
    },
  )

  app.get(
    '/api/manage/forms/:slug/allowlist',
    { config: { access: 'editor' }, schema: { params, response: { 200: Allowlist, ...refused } } },
    (request) => allowlistOf(database, formOf(request)),
  )

  app.post(
    '/api/manage/forms/:slug/allowlist',
    {
      config: { access: 'editor' },
      schema: {
        params,
        body: NewAllowed,
        response: { 200: Allowlist, 400: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { added, error } = readAllowed(request.body)
      if (!added) return reply.code(422).send({ error })
      await allow(database, formOf(request), added)
      return reply.send(await allowlistOf(database, formOf(request)))
    },
  )

  const allowedParams = Type.Object({ slug: Type.String(), id: Type.String({ format: 'uuid' }) })
  app.delete(
    '/api/manage/forms/:slug/allowlist/:id',
    {
      config: { access: 'editor' },
      schema: { params: allowedParams, response: { 200: Allowlist, 400: ApiError, ...refused } },
    },
    async (request) => {
      await stopAllowing(database, formOf(request), request.params.id)
      return allowlistOf(database, formOf(request))
    },
  )
  done()
}

/** For one of the people who review them. */
const doneFor = <Done extends Pick<StateSince, 'by'>>({ by, ...done }: Done, personId: string) => ({
  ...done,
  ...(by && { by: { name: by.name, isYou: by.id === personId } }),
})

const messageFor = ({ isOfUnit, by, email, ...message }: ConversationMessage, personId: string) => {
  const original = email?.files.find(({ isEmail }) => isEmail)
  return {
    ...message,
    ...(isOfUnit && { isOfUnit }),
    ...(by && { by: { name: by.name, isYou: by.id === personId } }),
    ...(email && {
      email: {
        ...(email.from && { from: email.from }),
        files: email.files.flatMap(({ isEmail, ...file }) => (isEmail ? [] : [file])),
        lost: email.lost,
        ...(original && { original: original.id }),
      },
    }),
  }
}

/** The page of what is in a position, that begins in 0. */
const pageOf = (index: number) => Math.floor(index / pageSize) + 1

const releaseIn = ({ release, canChangeRelease }: Pick<Received, 'release' | 'canChangeRelease'>) => ({
  ...(release && { release }),
  ...(canChangeRelease && { canChangeRelease }),
})

/** Without saying the order, the last ones first. */
const searchAs = (table: Parameters<typeof search>[0], { search: text = '', sort, order }: SubmissionQuery) =>
  search(table, text, {
    by: sort ?? byDate,
    isDescending: order ? order === 'desc' : [byDate, byChange, byScore].includes(sort ?? byDate),
  })
