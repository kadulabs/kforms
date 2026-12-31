import { type Browser, expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs, writeAccount } from './sign-in.ts'

const heading = (page: Page) => page.getByRole('main').getByRole('heading', { level: 2 })
const send = (page: Page) => page.getByRole('button', { name: 'Enviar' }).click()

/** A form of Inés with only one question, that receives submissions, with its settings open. */
async function openSettings(page: Page) {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), label: 'Aula' }]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const address = `/api/manage/forms/${slug}/versions`
  const published = await page.request.post(address, { data: { revision: 1 }, headers: origin(page) })
  expect(published.status()).toBe(201)
  await page.goto(`/manage/${slug}/settings`)
  await expect(page.getByRole('radio', { name: 'Cualquiera que tenga la dirección' })).toBeChecked()
  return { slug, title: form.title }
}

const choose = async (page: Page, name: string, role: 'radio' | 'checkbox' = 'checkbox') => {
  await page.getByRole(role, { name }).click()
  await expect(page.getByRole(role, { name })).toBeChecked()
}
const askForAccount = (page: Page) => choose(page, 'Quien entre con su cuenta', 'radio')

/** The browser of another person, that opens the form and signs in. */
async function openAsMarcos(browser: Browser, slug: string) {
  const other = await (await browser.newContext()).newPage()
  await other.goto(`/${slug}`)
  await other.getByRole('main').getByRole('link', { name: 'Entrar' }).click()
  await writeAccount(other, 'marcos')
  return other
}

test('only who signs in can answer, and it is known who', async ({ page, browser }) => {
  const { slug, title } = await openSettings(page)
  await askForAccount(page)
  await expect(page.getByText('Guardado')).toBeVisible()
  await expectAccessible(page)

  const other = await (await browser.newContext()).newPage()
  await other.goto(`/${slug}`)
  await expect(other.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(heading(other)).toHaveText('Entra con tu cuenta para responder')
  await expect(other.getByText('Con tu respuesta se guardará tu nombre.')).toBeVisible()
  await expect(other.getByLabel('Aula')).toHaveCount(0)
  await expectAccessible(other)
  await other.getByRole('link', { name: 'Entrar' }).click()
  await writeAccount(other, 'marcos')
  await expect(other).toHaveURL(`/${slug}`)
  await expect(other.getByText('Respondes como Marcos Vidal, y se guardará tu nombre.')).toBeVisible()
  await expectAccessible(other)
  await other.getByLabel('Aula').fill('3.1')
  await send(other)
  await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')

  await page.getByRole('link', { name: 'Respuestas' }).click()
  await page.getByRole('searchbox').fill('vidal')
  await expect(heading(page)).toHaveText('1 de 1 respuesta')
  const row = page.getByRole('row').filter({ hasText: '3.1' })
  await expect(row).toContainText('Marcos Vidal')
  await expect(row).toContainText('marcos@example.org')
  await expectAccessible(page)
  await row.getByRole('link').click()
  await expect(page.getByText('Enviado por Marcos Vidal · marcos@example.org')).toBeVisible()
})

test('only one from each person, without a name', async ({ page, browser }) => {
  const { slug } = await openSettings(page)
  await askForAccount(page)
  await choose(page, 'Respuestas anónimas')
  await choose(page, 'Una respuesta por persona')
  const other = await openAsMarcos(browser, slug)
  await expect(other.getByText('Tu respuesta es anónima.')).toBeVisible()
  const again = await other.context().newPage()
  await again.goto(`/${slug}`)
  await again.getByLabel('Aula').fill('3.2')
  await other.getByLabel('Aula').fill('3.1')
  await send(other)
  await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')

  await send(again)
  await expect(again.getByText('Ya habías respondido')).toBeVisible()
  await expectAccessible(again)
  await again.goto(`/${slug}`)
  await expect(heading(again)).toHaveText('Ya has respondido')
  await expect(again.getByLabel('Aula')).toHaveCount(0)
  await expectAccessible(again)

  await page.goto(`/manage/${slug}`)
  await expect(heading(page)).toHaveText('1 respuesta')
  await expect(page.getByRole('columnheader', { name: 'Enviado por' })).toHaveCount(0)
  await expect(page.getByText('Marcos')).toHaveCount(0)
})

test('nobody sends with its name what began without it', async ({ page, browser }) => {
  const { slug } = await openSettings(page)
  await askForAccount(page)
  await choose(page, 'Respuestas anónimas')
  const other = await openAsMarcos(browser, slug)
  await other.getByLabel('Aula').fill('3.1')

  await page.getByRole('checkbox', { name: 'Respuestas anónimas' }).click()
  await expect(page.getByRole('checkbox', { name: 'Respuestas anónimas' })).not.toBeChecked()
  await send(other)
  await expect(other.getByText('Ahora se guarda tu nombre, y antes no')).toBeVisible()
  await expectAccessible(other)
  await other.getByRole('button', { name: 'Recargar la página' }).click()
  await expect(other.getByText('Respondes como Marcos Vidal')).toBeVisible()
  await expect(other.getByLabel('Aula')).toHaveValue('3.1')
  await send(other)
  await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')
})

test('what is written is not lost if the session ends, nor if the form asks for the account later', async ({
  page,
  browser,
}) => {
  const { slug } = await openSettings(page)
  const other = await (await browser.newContext()).newPage()
  await other.goto(`/${slug}`)
  await other.getByLabel('Aula').fill('3.1')
  await askForAccount(page)
  await send(other)
  await expect(other.getByText('Para enviarlo tienes que entrar con tu cuenta')).toBeVisible()
  await expectAccessible(other)
  await other.getByRole('link', { name: 'Entrar' }).click()
  await writeAccount(other, 'marcos')
  await expect(other.getByLabel('Aula')).toHaveValue('3.1')

  await other.getByLabel('Aula').fill('3.2')
  await other.context().clearCookies({ name: 'kforms-session' })
  await send(other)
  await other.getByRole('link', { name: 'Entrar' }).click()
  // The identity service still knows who it is.
  await expect(other.getByText('Respondes como Marcos Vidal')).toBeVisible()
  await expect(other.getByLabel('Aula')).toHaveValue('3.2')
  await send(other)
  await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')
})

test('in a browser of several people, each one has what it writes', async ({ page, browser }) => {
  const { slug } = await openSettings(page)
  await askForAccount(page)
  const other = await openAsMarcos(browser, slug)
  await other.getByLabel('Aula').fill('3.1')
  await other.getByRole('button', { name: 'Cambiar de cuenta' }).click()
  await expect(heading(other)).toHaveText('Entra con tu cuenta para responder')
  await other.getByRole('link', { name: 'Entrar' }).click()
  await writeAccount(other, 'ines')
  await expect(other.getByText('Respondes como Inés Robledo')).toBeVisible()
  await expect(other.getByLabel('Aula')).toHaveValue('')
  await other.getByRole('button', { name: 'Cambiar de cuenta' }).click()
  await other.getByRole('link', { name: 'Entrar' }).click()
  await writeAccount(other, 'marcos')
  await expect(other.getByLabel('Aula')).toHaveValue('3.1')
})

test('the settings, with the keyboard and in a narrow window', async ({ page, context }) => {
  const { slug } = await openSettings(page)
  await page.getByRole('radio', { name: 'Cualquiera que tenga la dirección' }).focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('radio', { name: 'Quien entre con su cuenta' })).toBeChecked()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await expect(page.getByRole('checkbox', { name: 'Una respuesta por persona' })).toBeChecked()
  await page.setViewportSize({ width: 320, height: 640 })
  await expectAccessible(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  await context.setOffline(true)
  await page.getByRole('checkbox', { name: 'Una respuesta por persona' }).click()
  await expect(page.getByText('No se ha podido cambiar. Comprueba tu conexión')).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Una respuesta por persona' })).toBeChecked()
  await context.setOffline(false)

  await page.goto(`/manage/${slug}/preview/form`)
  await expect(page.getByText('Respondes como Inés Robledo')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cambiar de cuenta' })).toHaveCount(0)
})
