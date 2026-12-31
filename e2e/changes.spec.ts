import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { emailTo } from './mailbox.ts'
import { origin } from './new-form.ts'
import { askForAccount, choose, openAsMarcos, openSettings, send } from './settings.ts'

const sentNumber = async (page: Page) => (await page.locator('.receipt__number').textContent())!
/** A form of Inés that can be changed, and what Marcos has just sent to it. */
async function sendOne(page: Page, browser: Parameters<typeof openAsMarcos>[0], ...options: string[]) {
  const { slug, title } = await openSettings(page)
  await askForAccount(page)
  for (const option of ['Se puede cambiar lo enviado', ...options]) await choose(page, option)
  const other = await openAsMarcos(browser, slug)
  await other.getByLabel('Aula').fill('La del fondo')
  await send(other)
  return { slug, title, other, number: await sentNumber(other) }
}

test('somebody corrects what it has sent, and who manages the form knows it', async ({ page, browser }) => {
  const { slug, title, other, number } = await sendOne(page, browser, 'Enviar una copia por correo')
  await expect(other.getByText('y ahí puedes cambiarla mientras el formulario reciba')).toBeVisible()
  const { ID } = await emailTo('marcos@example.org', title)

  await other.goto('/sent')
  await expectAccessible(other)
  await expect(other.getByRole('row').filter({ hasText: number })).toContainText('Se puede cambiar')
  await other.getByRole('link', { name: `Cambiar ${title}, ${number}` }).focus()
  await other.keyboard.press('Enter')
  await expect(other).toHaveURL(`/sent/${number}/change`)
  await expect(other.getByText(`Estás cambiando tu respuesta ${number}.`)).toBeVisible()
  await expect(other.getByLabel('Aula')).toHaveValue('La del fondo')
  await expectAccessible(other)
  await other.getByLabel('Aula').fill('La 3.1')
  await send(other)
  await expect(other).toHaveURL(`/sent/${number}`)
  await expect(other.getByText('Esta es ahora tu respuesta.')).toBeFocused()
  await expect(other.getByText('Te enviamos una copia a marcos@example.org.')).toBeVisible()
  await expect(other.getByText('La 3.1')).toBeVisible()
  await expect(other.getByText(/^Cambiada el /)).toBeVisible()
  await expectAccessible(other)
  expect((await emailTo('marcos@example.org', title, ID)).Text).toContain('Has cambiado tu respuesta')

  await page.goto(`/manage/${slug}?sort=changedAt`)
  await expect(page.getByRole('row').filter({ hasText: number })).toContainText('La 3.1')
  await expectAccessible(page)
  await page.getByRole('link', { name: number }).click()
  await expect(page.getByText(/Cambiada el /)).toBeVisible()
  await expectAccessible(page)
})

test('until it is sent again, what was sent is still good', async ({ page, browser }) => {
  const { slug, other, number } = await sendOne(page, browser, 'Una respuesta por persona')
  await other.goto(`/${slug}`)
  await expect(other.getByText('Pero la puedes cambiar.')).toBeVisible()
  await other.getByRole('link', { name: 'Ver o cambiar mi respuesta' }).click()
  await other.getByRole('link', { name: 'Cambiar', exact: true }).click()
  await other.getByLabel('Aula').fill('A medias')
  await other.goto(`/sent/${number}`)
  await expect(other.getByText('La del fondo')).toBeVisible()

  await other.getByRole('link', { name: 'Cambiar', exact: true }).click()
  await expect(other.getByLabel('Aula')).toHaveValue('A medias')
  other.once('dialog', (dialog) => void dialog.accept())
  await other.getByRole('button', { name: 'Dejarla como estaba' }).click()
  await expect(other).toHaveURL(`/sent/${number}`)
  await other.getByRole('link', { name: 'Cambiar', exact: true }).click()
  await expect(other.getByLabel('Aula')).toHaveValue('La del fondo')
  // Now there is nothing to lose, and nothing is asked.
  await other.getByRole('button', { name: 'Dejarla como estaba' }).click()
  await expect(other).toHaveURL(`/sent/${number}`)
})

test('when the form is closed it cannot be changed, also if somebody was doing it', async ({
  page,
  browser,
}) => {
  const { other, number } = await sendOne(page, browser)
  await other.goto(`/sent/${number}/change`)
  await other.getByLabel('Aula').fill('Tarde')
  await page.getByRole('button', { name: 'Dejar de recibir respuestas' }).click()
  await expect(page.getByRole('button', { name: 'Volver a recibir respuestas' })).toBeVisible()
  await send(other)
  await expect(other.getByRole('heading', { name: 'Ya no se puede cambiar' })).toBeVisible()
  await expectAccessible(other)
  await other.reload()
  await expect(other).toHaveURL(`/sent/${number}`)
  await expect(other.getByText('Ya no se puede cambiar.')).toBeVisible()
  await expect(other.getByRole('link', { name: 'Cambiar', exact: true })).toHaveCount(0)
  await expect(other.getByText('La del fondo')).toBeVisible()
})

test('with a new version, it is what the form asks now', async ({ page, browser }) => {
  const { slug, title, other, number } = await sendOne(page, browser)
  const form = newForm(title)
  const { draft } = { draft: await (await page.request.get(`/api/manage/forms/${slug}/draft`)).json() }
  const [aula] = draft.form.pages[0].blocks[0].questions
  form.pages[0]!.blocks[0]!.questions = [aula, { ...newQuestion('text'), label: 'Edificio', required: true }]
  const headers = origin(page)
  const { revision } = await (
    await page.request.put(`/api/manage/forms/${slug}/draft`, {
      data: { form, revision: draft.revision },
      headers,
    })
  ).json()
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    data: { revision },
    headers,
  })
  expect(published.status()).toBe(201)

  await other.goto(`/sent/${number}/change`)
  await expect(other.getByText('El formulario ha cambiado desde entonces')).toBeVisible()
  await expect(other.getByLabel('Aula')).toHaveValue('La del fondo')
  await other.getByLabel('Edificio').fill('Norte')
  await send(other)
  await expect(other.getByText('Esta es ahora tu respuesta.')).toBeVisible()
  await expect(other.getByText('Norte')).toBeVisible()
})

test('it is not for what is anonymous', async ({ page }) => {
  await openSettings(page)
  await askForAccount(page)
  await choose(page, 'Se puede cambiar lo enviado')
  await choose(page, 'Respuestas anónimas')
  const option = page.getByRole('checkbox', { name: /^Se puede cambiar lo enviado/ })
  await expect(option).not.toBeChecked()
  await expect(option).toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByText('Con respuestas anónimas no se puede: no se sabe')).toBeVisible()
  await expectAccessible(page)
})
