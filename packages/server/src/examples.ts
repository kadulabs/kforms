import type { Database } from './database.ts'
import type { Forms } from './form-files.ts'
import { findForm } from './forms.ts'
import { keepPerson } from './people.ts'
import { publishForm } from './publishing.ts'

/** The people of a trial, as they are in deploy/keycloak/realm/kforms-users-0.json. They can be used before they enter. */
export const examplePeople = {
  ines: {
    subject: '00000000-0000-4000-8000-000000000001',
    name: 'Inés Robledo',
    email: 'ines@example.org',
    isEmailVerified: true,
    groups: ['form-creators'],
  },
  marcos: {
    subject: '00000000-0000-4000-8000-000000000002',
    name: 'Marcos Vidal',
    email: 'marcos@example.org',
    isEmailVerified: true,
    groups: [],
  },
}

/** What a trial has the first time. What somebody has changed later is not touched. */
export async function addExamples(database: Database, forms: Forms): Promise<void> {
  const owner = await keepPerson(database, examplePeople.ines)
  for (const [slug, form] of forms)
    if (!(await findForm(database, slug))) await publishForm(database, slug, form, owner)
}
