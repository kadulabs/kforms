import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  ManagedSection,
  NewAllowed,
  NewSection,
  SectionAddress,
  SectionChange,
  SectionChoices,
  SectionList,
  SectionPage,
} from '@kaduforms/api'
import { isSlug } from '@kaduforms/core'
import { Type } from 'typebox'
import { allow, stopAllowing } from '../allowlist.ts'
import type { Database } from '../database.ts'
import {
  changeSection,
  choicesFor,
  createSection,
  findSection,
  formsInSection,
  listSections,
  openSection,
  removeSection,
  takeOut,
} from '../sections.ts'
import type { Person } from '../sessions.ts'
import { formOf, personOf } from './access.ts'
import { allowlistOf, readAllowed } from './allowlist.ts'

interface Options {
  database: Database
  isAdministrator: (person: Person) => boolean
}

const one = '/api/manage/sections/:section'
const params = Type.Object({ section: Type.String() })
const refused = { 400: ApiError, 401: ApiError, 403: ApiError, 404: ApiError }
const notFound = { error: 'not_found' } as const

/** The parts of the home page: for who opens them, for who runs the installation, and for who puts its form in one. */
export const sectionRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, isAdministrator },
  done,
) => {
  /** With the address that it has now. */
  const readSection = async (slug: string): Promise<ManagedSection | undefined> => {
    const found = await findSection(database, slug)
    if (!found) return undefined
    const { id, name, summary, contact, isLimited } = found
    const [allowlist, forms] = await Promise.all([
      allowlistOf(database, id, 'section'),
      formsInSection(database, id),
    ])
    return {
      slug: found.slug,
      name,
      ...(summary !== null && { summary }),
      ...(contact !== null && { contact }),
      isLimited,
      allowlist,
      forms,
    }
  }

  app.get(
    '/api/sections/:section',
    { config: { access: 'respondent' }, schema: { params, response: { 200: SectionPage, 404: ApiError } } },
    async ({ params: { section }, signedIn }, reply) =>
      (await openSection(database, section, signedIn?.id)) ?? reply.code(404).send(notFound),
  )

  app.get(
    '/api/manage/forms/:slug/sections',
    {
      config: { access: 'editor' },
      schema: {
        params: Type.Object({ slug: Type.String() }),
        response: { 200: SectionChoices, 401: ApiError, 403: ApiError },
      },
    },
    async (request) => {
      const person = personOf(request)
      const who = {
        formId: formOf(request),
        personId: person.id,
        isAdministrator: isAdministrator(person),
      }
      return { sections: await choicesFor(database, who) }
    },
  )

  app.get(
    '/api/manage/sections',
    { config: { access: 'administrator' }, schema: { response: { 200: SectionList, ...refused } } },
    async () => ({ sections: await listSections(database) }),
  )

  app.post(
    '/api/manage/sections',
    {
      config: { access: 'administrator' },
      schema: { body: NewSection, response: { 201: SectionAddress, 409: ApiError, ...refused } },
    },
    async ({ body }, reply) => {
      const slug = await createSection(database, body.name)
      return slug ? reply.code(201).send({ slug }) : reply.code(409).send({ error: 'name_taken' })
    },
  )

  app.get(
    one,
    {
      config: { access: 'administrator' },
      schema: { params, response: { 200: ManagedSection, ...refused } },
    },
    async ({ params: { section } }, reply) => (await readSection(section)) ?? reply.code(404).send(notFound),
  )

  app.patch(
    one,
    {
      config: { access: 'administrator' },
      schema: {
        params,
        body: SectionChange,
        response: { 200: ManagedSection, 409: ApiError, 422: ApiError, ...refused },
      },
    },
    async ({ params: { section }, body }, reply) => {
      if (body.slug !== undefined && !isSlug(body.slug))
        return reply.code(422).send({ error: 'not_an_address' })
      const found = await findSection(database, section)
      if (!found) return reply.code(404).send(notFound)
      const problem = await changeSection(database, found.id, body)
      if (problem) return reply.code(409).send({ error: problem })
      return (await readSection(section)) ?? reply.code(404).send(notFound)
    },
  )

  app.delete(
    one,
    {
      config: { access: 'administrator' },
      schema: { params, response: { 204: Type.Null(), ...refused } },
    },
    async ({ params: { section } }, reply) => {
      const found = await findSection(database, section)
      if (!found) return reply.code(404).send(notFound)
      await removeSection(database, found.id)
      return reply.code(204).send(null)
    },
  )

  app.delete(
    `${one}/forms/:form`,
    {
      config: { access: 'administrator' },
      schema: {
        params: Type.Object({ section: Type.String(), form: Type.String() }),
        response: { 200: ManagedSection, ...refused },
      },
    },
    async ({ params: { section, form } }, reply) => {
      const found = await findSection(database, section)
      if (!found || !(await takeOut(database, found.id, form))) return reply.code(404).send(notFound)
      return (await readSection(section)) ?? reply.code(404).send(notFound)
    },
  )

  app.post(
    `${one}/allowlist`,
    {
      config: { access: 'administrator' },
      schema: { params, body: NewAllowed, response: { 200: ManagedSection, 422: ApiError, ...refused } },
    },
    async ({ params: { section }, body }, reply) => {
      const { added, error } = readAllowed(body)
      if (!added) return reply.code(422).send({ error })
      const found = await findSection(database, section)
      if (!found) return reply.code(404).send(notFound)
      await allow(database, found.id, added, 'section')
      return (await readSection(section)) ?? reply.code(404).send(notFound)
    },
  )

  app.delete(
    `${one}/allowlist/:id`,
    {
      config: { access: 'administrator' },
      schema: {
        params: Type.Object({ section: Type.String(), id: Type.String({ format: 'uuid' }) }),
        response: { 200: ManagedSection, ...refused },
      },
    },
    async ({ params: { section, id } }, reply) => {
      const found = await findSection(database, section)
      if (!found) return reply.code(404).send(notFound)
      await stopAllowing(database, found.id, id, 'section')
      return (await readSection(section)) ?? reply.code(404).send(notFound)
    },
  )
  done()
}
