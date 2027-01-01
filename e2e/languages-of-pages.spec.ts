// What is not of a form is also read in the language of each person: the home page, and what it has sent.
import { expect, type Page, test } from '@playwright/test'
import { newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const languages = (page: Page) => page.getByRole('navigation', { name: /^(Idioma|Language|Hizkuntza)$/ })
const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const languageOf = (page: Page) => page.locator('html').getAttribute('lang')

test('the home page is in the language of the browser, with each form as it will be opened', async ({
  browser,
}) => {
  const page = await (await browser.newContext({ locale: 'en-US' })).newPage()
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Forms' })).toBeVisible()
  expect(await languageOf(page)).toBe('en')
  await expect(page).toHaveTitle(/^Forms · /)
  await expect(page.getByRole('link', { name: 'Street Science Days' })).toBeVisible()
  // The ones that have not been translated say in which language they are.
  const other = page.getByRole('listitem').filter({ hasText: 'Encuesta sobre el comedor' })
  await expect(other).toHaveAttribute('lang', 'es')
  await expectAccessible(page)

  await languages(page).getByRole('link', { name: 'Euskara' }).click()
  await expect(page.getByRole('heading', { name: 'Formularioak' })).toBeVisible()
  expect(await languageOf(page)).toBe('eu')
  await expectAccessible(page)

  // It is for the other pages, and for the other times.
  await page.goto('/this/is/nothing')
  await expect(heading(page)).toHaveText('Orri hau ez da existitzen')
  await page.goto('/?lang=ca')
  await expect(page.getByRole('link', { name: 'Jornades de ciència al carrer' })).toBeVisible()
  await expect(page).toHaveURL('/')
})

test('what somebody has sent is there in its language, and what is to manage is in Spanish', async ({
  page,
}) => {
  await openAs(page, 'ines', '/manage')
  const title = aTitle()
  const form = newForm(title)
  form.pages[0]!.blocks[0]!.questions = [{ id: 'name', type: 'text', label: '¿Cómo te llamas?' }]
  form.translations = { en: { offered: true, texts: { title: { text: `${title} in English` } } } }
  const slug = await publish(page, form, [])
  const headers = origin(page)
  await page.request.patch(`/api/manage/forms/${slug}`, { data: { needsAccount: true }, headers })
  const data = {
    version: 1,
    key: crypto.randomUUID(),
    answers: { name: 'Inés' },
    isAnonymous: false,
    language: 'en',
  }
  const sent = await page.request.post(`/api/forms/${slug}/submissions`, { data, headers })
  expect(sent.status()).toBe(201)

  await page.goto('/sent?lang=en')
  await expect(heading(page)).toContainText('My submissions')
  expect(await languageOf(page)).toBe('en')
  const row = page.getByRole('row').filter({ hasText: `${title} in English` })
  await expect(row).toContainText(/today, \d/)
  await expectAccessible(page)
  await languages(page).getByRole('link', { name: 'Castellano' }).click()
  await expect(heading(page)).toContainText('Mis envíos')
  await expect(row.getByRole('rowheader')).toHaveAttribute('lang', 'en')

  await languages(page).getByRole('link', { name: 'English' }).click()
  await page.getByRole('link', { name: 'My forms' }).click()
  await expect(heading(page)).toContainText('Mis formularios')
  expect(await languageOf(page)).toBe('es')
  await expect(page.getByRole('link', { name: 'Mis envíos' })).toBeVisible()
})
