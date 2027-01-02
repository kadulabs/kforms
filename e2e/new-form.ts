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

/**
 * Somebody without an account sends it, from another place each time: there is a limit for each place, and also for each account,
 * that here is the same one in all the tests.
 */
export async function sendAsAnyone(page: Page, slug: string, answers: object, version = 1) {
  const place = `198.51.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`
  const response = await fetch(new URL(`/api/forms/${slug}/submissions`, page.url()), {
    method: 'POST',
    headers: { ...origin(page), 'content-type': 'application/json', 'x-forwarded-for': place },
    body: JSON.stringify({ version, key: crypto.randomUUID(), answers, seconds: 300 }),
  })
  expect(response.status).toBe(201)
  return (await response.json()) as { number: string; code?: string }
}
