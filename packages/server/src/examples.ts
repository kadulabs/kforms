import type { Database } from './database.ts'
import type { Forms } from './form-files.ts'
import { findForm } from './forms.ts'
import { keepImage, readImage } from './images.ts'
import { keepPerson } from './people.ts'
import { publishForm } from './publishing.ts'

/** The people of a trial, as they are in deploy/keycloak/realm/kaduforms-users-0.json. They can be used before they enter. */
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
  /** Who runs a trial. */
  lorena: {
    subject: '00000000-0000-4000-8000-000000000003',
    name: 'Lorena Pastor',
    email: 'lorena@example.org',
    isEmailVerified: true,
    groups: [],
  },
}

/** What a trial has the first time. What somebody has changed later is not touched. */
export async function addExamples(database: Database, forms: Forms): Promise<void> {
  const owner = await keepPerson(database, examplePeople.ines)
  for (const [slug, { form, images }] of forms) {
    if (await findForm(database, slug)) continue
    for (const [sha256, address] of Object.entries(images)) {
      const content = Buffer.from(address.slice(address.indexOf(',') + 1), 'base64')
      const file = readImage(content)
      if (!file || (await keepImage(database, file, content)) !== sha256)
        throw new Error(`${slug}: the image ${sha256} is another one, or it is not an image`)
    }
    await publishForm(database, slug, form, owner)
  }
}
