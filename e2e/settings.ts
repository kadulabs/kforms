import { type Browser, expect, type Page } from '@playwright/test'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs, writeAccount } from './sign-in.ts'

export const heading = (page: Page) => page.getByRole('main').getByRole('heading', { level: 2 })
export const send = (page: Page) => page.getByRole('button', { name: 'Enviar' }).click()

/** A form of Inés with only one question, that receives submissions, with its settings open. */
export async function openSettings(page: Page, { translations }: Pick<Form, 'translations'> = {}) {
  const form = { ...newForm(aTitle()), ...(translations && { translations }) }
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'room', label: 'Aula' }]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const address = `/api/manage/forms/${slug}/versions`
  const published = await page.request.post(address, { data: { revision: 1 }, headers: origin(page) })
  expect(published.status()).toBe(201)
  await page.goto(`/manage/${slug}/settings`)
  await expect(page.getByRole('radio', { name: 'Cualquiera que tenga la dirección' })).toBeChecked()
  return { slug, title: form.title }
}

/** By how its name begins: after it goes its description, that can name another one. */
export const choose = async (page: Page, name: string, role: 'radio' | 'checkbox' = 'checkbox') => {
  const option = page.getByRole(role, { name: new RegExp(`^${name}`) })
  await option.click()
  await expect(option).toBeChecked()
}
export const askForAccount = (page: Page) => choose(page, 'Quien entre con su cuenta', 'radio')

/** The browser of another person, that opens the form and signs in. */
export async function openAsMarcos(browser: Browser, slug: string) {
  const other = await (await browser.newContext()).newPage()
  await other.goto(`/${slug}`)
  await other.getByRole('main').getByRole('link', { name: 'Entrar' }).click()
  await writeAccount(other, 'marcos')
  return other
}
