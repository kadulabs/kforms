import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type Database, migrate, openDatabase } from '../src/database.ts'
import { addExamples, examplePeople } from '../src/examples.ts'
import { readForms } from '../src/form-files.ts'
import { publishForm } from '../src/publishing.ts'
import { keepPerson } from '../src/people.ts'
import { submit } from '../src/submissions.ts'
import { createDatabase } from './database.ts'
import { headersOf, ines, marcos, startApp } from './start-app.ts'

const fromRoot = (path: string) => fileURLToPath(new URL(`../../../${path}`, import.meta.url))
const examples = readForms(fromRoot('examples'))
const { form: survey } = examples.get('encuesta-comedor')!
const { form: run } = examples.get('carrera-popular')!

let created: Awaited<ReturnType<typeof createDatabase>>
let database: Database
let app: ReturnType<typeof startApp>

beforeAll(async () => {
  created = await createDatabase()
  database = openDatabase(created.url, () => undefined)
  await migrate(database)
  app = startApp(database)
})
afterAll(async () => {
  await app.close()
  await database.end()
  await created.drop()
})
beforeEach(async () => {
  await database.query('truncate users, forms, form_versions, submissions cascade')
})

const formsOf = async (account: typeof ines) => {
  const response = await app.inject({
    url: '/api/manage/forms',
    headers: await headersOf(database, account),
  })
  expect(response.statusCode).toBe(200)
  return response.json().forms
}
const answer = () =>
  submit(database, 'survey', {
    version: 1,
    key: randomUUID(),
    answers: { 'how-often': { option: 'never' } },
  })

describe('the forms of a person', () => {
  test('its own ones and the shared ones, with who created them, and no other', async () => {
    const [owner, viewer] = [await keepPerson(database, ines), await keepPerson(database, marcos)]
    await publishForm(database, 'survey', survey, owner)
    await publishForm(database, 'run', run, viewer)
    expect(await formsOf(marcos)).toEqual([
      {
        slug: 'run',
        title: run.title,
        state: 'open',
        isListed: true,
        needsAccount: false,
        isDelivered: false,
        isExpecting: false,
        isAnonymous: false,
        isOnce: false,
        isQuiz: false,
        isRequest: false,
        allowsChanges: false,
        allowsWithdrawal: true,
        takesDoubts: false,
        offersAnother: false,
        sendsCopy: false,
        told: 'marks',
        isToldLater: false,
        isPractice: false,
        isLimited: false,
        allowed: 0,
        submissions: 0,
        role: 'owner',
        owner: 'Marcos Vidal',
        languages: ['es'],
        closedMessageIn: {},
        emailQuestion: 'Correo',
        finalMessageIn: {},
      },
    ])

    await database.query(
      `insert into form_members select id, $1, 'viewer' from forms where slug = 'survey'`,
      [viewer],
    )
    await answer()
    await answer()
    expect(await formsOf(marcos)).toMatchObject([
      {
        slug: 'survey',
        submissions: 2,
        role: 'viewer',
        owner: 'Inés Robledo',
        ownerEmail: 'ines@example.org',
      },
      { slug: 'run', submissions: 0, role: 'owner' },
    ])
    const [{ lastSubmissionAt }] = await formsOf(ines)
    expect(Date.now() - Date.parse(lastSubmissionAt)).toBeLessThan(60_000)
  })

  test('without signing in, it is a 401', async () => {
    expect((await app.inject('/api/manage/forms')).statusCode).toBe(401)
  })
})

describe('the examples of a trial', () => {
  test('they are of the person that creates forms, and are not touched again', async () => {
    await addExamples(database, examples)
    const forms = await formsOf({ ...ines, ...examplePeople.ines })
    expect(forms.map(({ slug }: { slug: string }) => slug).toSorted()).toEqual(
      [...examples.keys()].toSorted(),
    )

    await publishForm(database, 'encuesta-comedor', { ...survey, title: 'Changed' })
    await addExamples(database, examples)
    const titles = (await formsOf({ ...ines, ...examplePeople.ines })).map(
      ({ title }: { title: string }) => title,
    )
    expect(titles).toContain('Changed')
  })

  test('its people are the ones of Keycloak', () => {
    const { users } = JSON.parse(
      readFileSync(fromRoot('deploy/keycloak/realm/kaduforms-users-0.json'), 'utf8'),
    ) as {
      users: {
        id: string
        username: string
        firstName: string
        lastName: string
        email: string
        emailVerified: boolean
        groups?: string[]
      }[]
    }
    const people = users.map(({ id, username, firstName, lastName, email, emailVerified, groups = [] }) => [
      username,
      {
        subject: id,
        name: `${firstName} ${lastName}`,
        email,
        isEmailVerified: emailVerified,
        groups: groups.map((path) => path.slice(1)),
      },
    ])
    expect(Object.fromEntries(people)).toEqual(examplePeople)
  })
})
