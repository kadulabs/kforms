import { expect, type Page } from '@playwright/test'
import type { Form } from '../packages/core/src/index.ts'

/** A title that no other test uses: they all have the same server. */
export const aTitle = () => `Prueba ${crypto.randomUUID().slice(0, 8)}`

/** Another form of who is signing in, without going through the editor. It gives its address. */
export async function createForm(page: Page, form: Form): Promise<string> {
  await expect(page.getByRole('heading', { name: 'Mis formularios' })).toBeVisible()
  const response = await page.request.post('/api/manage/forms', { data: { form }, headers: origin(page) })
  expect(response.status()).toBe(201)
  return (await response.json()).slug
}

/** What the browser says of who sends, and the server asks for. */
export const origin = (page: Page) => ({ origin: new URL(page.url()).origin })
