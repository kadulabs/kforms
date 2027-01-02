import { type Browser, expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAsMarcos } from './settings.ts'
import { openAs } from './sign-in.ts'

/** A request of Inés, and what Marcos has sent to it. */
async function receive(page: Page, browser: Browser, total: number) {
  const form: Form = { ...newForm(aTitle()), request: true }
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'why', label: 'Para qué' }]
  const slug = await createForm(page, form)
  const manage = `/api/manage/forms/${slug}`
  const headers = origin(page)
  const published = await page.request.post(`${manage}/versions`, { headers, data: { revision: 1 } })
  expect(published.status()).toBe(201)
  expect((await page.request.patch(manage, { headers, data: { needsAccount: true } })).ok()).toBe(true)
  const other = await openAsMarcos(browser, slug)
  await expect(other.getByLabel('Para qué')).toBeVisible()
  const numbers: string[] = []
  for (let index = 0; index < total; index++) {
    // oxlint-disable-next-line no-await-in-loop -- One after another: their order is what is seen.
    const sent = await other.request.post(`/api/forms/${slug}/submissions`, {
      headers: { ...origin(other), 'x-forwarded-for': '198.51.184.2' },
      data: { version: 1, key: randomUUID(), answers: { why: 'Un examen' }, isAnonymous: false },
    })
    expect(sent.status()).toBe(201)
    // oxlint-disable-next-line no-await-in-loop -- The same.
    numbers.push((await sent.json()).number)
  }
  return { slug, numbers, title: form.title, other }
}

const rows = (page: Page) => page.getByRole('table').getByRole('row')
const bar = (page: Page) => page.getByRole('group', { name: 'En qué está' })
/** In the header, how many wait in all the forms. The other tests also receive some. */
const tab = (page: Page) =>
  page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /^Por revisar/ })

test('what waits in all the forms is reviewed from one page', async ({ page, browser }) => {
  await openAs(page, 'ines', '/manage')
  const first = await receive(page, browser, 2)
  const second = await receive(page, browser, 1)

  await page.goto(`/manage?search=${encodeURIComponent(first.title)}`)
  const waiting = page.getByRole('link', { name: `2 por revisar en «${first.title}»` })
  await expect(waiting).toBeVisible()
  await expectAccessible(page)
  await waiting.click()
  await expect(page).toHaveURL(`/to-review?form=${first.slug}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Por revisar \d+$/)
  await expect(rows(page)).toHaveCount(3)
  await expect(rows(page).nth(1)).toContainText(
    new RegExp(`${first.numbers[0]}.*Marcos Vidal.*hoy.*Recibida`),
  )
  await expectAccessible(page)

  // The one that has waited the most, and then the other one.
  await page.getByRole('link', { name: first.numbers[0]! }).click()
  await bar(page).getByRole('button', { name: 'Poner en revisión' }).click()
  await expect(bar(page).getByRole('status')).toHaveText('En revisión')
  await page.goto(`/to-review?form=${first.slug}`)
  await expect(rows(page).nth(1)).toContainText(/En revisión\s*Tú/)
  await page.getByRole('link', { name: first.numbers[0]! }).click()
  await bar(page).getByRole('button', { name: 'Aceptar' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Aceptar' }).click()
  await expect(bar(page).getByRole('link', { name: 'Por revisar en otros formularios' })).toHaveCount(0)
  await bar(page).getByRole('link', { name: 'Siguiente por revisar' }).click()
  await expect(page.getByRole('heading', { name: first.numbers[1]! })).toBeVisible()
  await bar(page).getByRole('button', { name: 'Aceptar' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Aceptar' }).click()

  // There is nothing else in this one, but there is in another.
  await expect(bar(page)).toContainText('No queda ninguna por revisar.')
  await expectAccessible(page)
  await bar(page).getByRole('link', { name: 'Por revisar en otros formularios' }).click()
  await expect(page).toHaveURL('/to-review')
  await expect(tab(page)).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('link', { name: first.numbers[0]! })).toHaveCount(0)
  await expectAccessible(page)
  // The ones of the other tests go before, and there can be more than one page.
  await page.goto(`/to-review?form=${second.slug}`)
  await expect(page.getByRole('link', { name: second.numbers[0]! })).toBeVisible()
  await page.goto(`/to-review?form=${first.slug}`)
  await expect(page.getByRole('heading', { name: 'No queda nada por revisar' })).toBeVisible()
  await expectAccessible(page)
})

test('who has no requests does not have the page in its header', async ({ browser }) => {
  const page = await (await browser.newContext()).newPage()
  await openAs(page, 'lorena', '/sent')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(tab(page)).toHaveCount(0)
  await page.goto('/to-review')
  await expect(page.getByRole('heading', { name: 'Todavía no tienes solicitudes' })).toBeVisible()
  await expectAccessible(page)
})
