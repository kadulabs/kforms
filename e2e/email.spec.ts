import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { lastEmailTo } from '../packages/server/test/mailbox.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs, writeAccount } from './sign-in.ts'

/** What somebody has received, when it arrives. Not the one that it already had. */
async function emailTo(address: string, subject: string, earlier?: string) {
  const last = () => lastEmailTo(address, subject)
  await expect.poll(async () => (await last())?.ID ?? earlier, { timeout: 15_000 }).not.toBe(earlier)
  return (await last())!
}
const linkIn = (text: string) => /https?:\/\/\S+/.exec(text)![0]

test('who is chosen receives an email with each submission, that leads to it', async ({ page, browser }) => {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), label: 'Aula' }]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByText('Nadie recibe avisos por correo.')).toBeVisible()
  await page.getByRole('link', { name: 'Elegir a quién' }).click()

  const own = page.getByRole('checkbox', { name: 'Avisar por correo a Inés Robledo' })
  await expect(own).not.toBeChecked()
  await own.click()
  await expect(own).toBeChecked()
  await page.getByLabel('Añadir a alguien por su correo').fill('nuria@example.org')
  await page.getByRole('button', { name: 'Añadir' }).click()
  await expect(page.getByText('Podrás avisarle cuando entre')).toBeVisible()
  await expectAccessible(page)
  await page.goto(`/manage/${slug}/publish`)
  await expect(page.getByText('Se avisa por correo a una persona.')).toBeVisible()
  await expectAccessible(page)

  const other = await (await browser.newContext()).newPage()
  await other.goto(`/${slug}`)
  await other.getByLabel('Aula').fill('Un secreto')
  await other.getByRole('button', { name: 'Enviar' }).click()
  await expect(other.getByRole('heading', { level: 2 })).toHaveText('Hemos recibido tu respuesta')

  const { Subject, From, Text } = await emailTo('ines@example.org', form.title)
  expect(Subject).toBe(`Respuesta nueva en «${form.title}»`)
  expect(From.Name).toBe('Universidad de Ejemplo')
  expect(Text).not.toContain('secreto')
  await page.goto(linkIn(Text))
  await expect(page.getByText('1 respuesta', { exact: true })).toBeVisible()
})

test('without a server of email, there is nothing to choose, and the page says why', async ({ page }) => {
  await page.route(/\/api\/manage\/forms\/encuesta-comedor(\/members)?$/, async (route) => {
    const response = await route.fetch()
    const { notified: _, ...body } = await response.json()
    for (const member of body.members ?? []) delete member.isNotified
    await route.fulfill({ response, json: body })
  })
  await openAs(page, 'ines', '/manage/encuesta-comedor/members')
  await expect(page.getByText(/falta un servidor de correo/)).toBeVisible()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  await expectAccessible(page)
  await page.goto('/manage/encuesta-comedor/publish')
  await expect(page.getByText('Responde cualquiera que tenga la dirección.')).toBeVisible()
  await expect(page.getByText(/avis/)).toHaveCount(0)
})

/** The two windows of the tests do it at the same time, and only the last link of each person is valid. */
const whoForgets = (isMobile: boolean) => (isMobile ? 'marcos' : 'ines')
const askForLink = async (page: Page, username: string) => {
  await page.goto('/manage')
  await page.getByRole('link', { name: '¿Has olvidado la contraseña?' }).click()
  await expect(page.getByRole('heading', { name: '¿Has olvidado la contraseña?' })).toBeVisible()
  await page.getByLabel('Usuario o correo').fill(username)
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page.getByText('Si esa cuenta existe, en unos minutos te llegará un correo')).toBeVisible()
  await expectAccessible(page)
}

test('who has forgotten the password writes another one, and has signed in', async ({ page, isMobile }) => {
  const username = whoForgets(isMobile)
  const [address, subject] = [`${username}@example.org`, 'Pon una contraseña nueva']
  const earlier = await lastEmailTo(address, subject)
  await askForLink(page, username)
  const { Text } = await emailTo(address, subject, earlier?.ID)
  await page.goto(linkIn(Text))
  await page.getByLabel('Contraseña nueva', { exact: true }).fill('one')
  await page.getByLabel('Repite la contraseña nueva').fill('another')
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page.getByText('No son iguales.')).toBeVisible()
  await expectAccessible(page)
  // The one that it had: other tests sign in with it.
  await page.getByLabel('Contraseña nueva', { exact: true }).fill(username)
  await page.getByLabel('Repite la contraseña nueva').fill(username)
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page.getByRole('heading', { name: 'Mis formularios' })).toBeVisible()
})

test('nobody knows whether an account exists, and there is a way back', async ({ page }) => {
  await askForLink(page, 'nobody')
  await page.getByRole('link', { name: '¿Has olvidado la contraseña?' }).click()
  await page.getByRole('link', { name: 'Volver a entrar' }).click()
  await writeAccount(page, 'ines')
  await expect(page.getByRole('heading', { name: 'Mis formularios' })).toBeVisible()
})
