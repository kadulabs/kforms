// Forms that somebody has told about, for the tests of who runs the installation.
import { type Browser, expect, type Page } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

/** A form that Inés has published, with a question that it should not have. */
export async function publish(page: Page) {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('text'), label: 'Contraseña actual', required: true },
    { ...newQuestion('text'), label: 'Teléfono' },
  ]
  await openAs(page, 'ines', '/manage')
  await expect(page.getByRole('heading', { name: 'Mis formularios' })).toBeVisible()
  const slug = await createForm(page, form)
  await page.request.post(`/api/manage/forms/${slug}/versions`, {
    data: { revision: 1 },
    headers: origin(page),
  })
  return { slug, title: form.title }
}

/** Somebody who has not signed in, in its own browser. */
export const somebody = async (browser: Browser) => await (await browser.newContext()).newPage()

export const tell = async (page: Page, slug: string, report: object) =>
  await page.request.post(`/api/forms/${slug}/reports`, {
    data: { key: crypto.randomUUID(), reasons: ['passwords'], ...report },
  })
