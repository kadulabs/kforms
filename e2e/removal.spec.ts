import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { origin } from './new-form.ts'
import { askForAccount, choose, heading, openAsMarcos, openSettings, send } from './settings.ts'

/** What is answered to the form of `openSettings`. It gives their numbers. */
async function answer(page: Page, slug: string, rooms: string[]) {
  const numbers = []
  for (const room of rooms) {
    const response = await page.request.post(`/api/forms/${slug}/submissions`, {
      data: { version: 1, key: crypto.randomUUID(), answers: { room } },
      headers: origin(page),
    })
    expect(response.status()).toBe(201)
    numbers.push((await response.json()).number as string)
  }
  return numbers
}

const dialog = (page: Page) => page.getByRole('alertdialog')
const inDialog = (page: Page, name: string) => dialog(page).getByRole('button', { name, exact: true })
const group = (page: Page) => page.getByRole('region', { name: 'Eliminar' })

test('one submission is removed for ever, after asking', async ({ page }) => {
  const { slug } = await openSettings(page)
  const [first, second] = await answer(page, slug, ['3.1', '3.2'])
  await page.goto(`/manage/${slug}/submissions/${first}`)
  const button = page.getByRole('button', { name: 'Eliminar', exact: true })
  await button.click()
  await expect(dialog(page)).toHaveAccessibleName(`¿Eliminar la respuesta ${first}?`)
  await expect(dialog(page)).toHaveAccessibleDescription('No se puede recuperar.')
  await expectAccessible(page)
  // Enter does not remove anything by itself.
  await expect(inDialog(page, 'Cancelar')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toBeHidden()
  await expect(button).toBeFocused()

  await button.click()
  await page.context().setOffline(true)
  await inDialog(page, 'Eliminar').click()
  await expect(dialog(page)).toContainText('No se ha podido eliminar. Comprueba tu conexión')
  await page.context().setOffline(false)
  await inDialog(page, 'Eliminar').click()

  await expect(page).toHaveURL(`/manage/${slug}`)
  await expect(page.getByRole('group', { name: `Se ha eliminado la respuesta ${first}.` })).toBeFocused()
  await expect(heading(page)).toHaveText('1 respuesta')
  await expect(page.getByRole('link', { name: second!, exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: first!, exact: true })).toBeHidden()
  await expectAccessible(page)
  await page.reload()
  await expect(heading(page)).toHaveText('1 respuesta')
  await expect(page.getByText('Se ha eliminado')).toBeHidden()
  await page.goto(`/manage/${slug}/submissions/${first}`)
  await expect(page.getByRole('heading', { name: 'Esa respuesta no existe' })).toBeVisible()
})

test('all of them are removed, writing how many they are', async ({ page }) => {
  const { slug } = await openSettings(page)
  await expect(group(page)).toContainText('Todavía no hay ninguna.')
  await expect(group(page).getByRole('button', { name: /respuesta/ })).toBeHidden()
  await answer(page, slug, ['3.1', '3.2', '3.3'])
  await page.reload()
  await group(page).getByRole('button', { name: 'Eliminar las 3 respuestas' }).click()
  const field = dialog(page).getByRole('textbox')
  await expect(field).toBeFocused()
  await expect(dialog(page).getByRole('link', { name: 'las respuestas' })).toHaveAttribute('href', /\.xlsx/)
  await expectAccessible(page)

  // Without writing it, or if it is not that one, nothing happens.
  await page.keyboard.press('Enter')
  await expect(field).toHaveAccessibleDescription(/Escribe 3, el número de respuestas/)
  await expectAccessible(page)
  await field.fill('3')
  await expect(field).not.toHaveAttribute('aria-invalid')

  // Another one arrives, and nobody has decided to remove it.
  await answer(page, slug, ['3.4'])
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toContainText('ha llegado 1 más. Todavía no se ha eliminado ninguna.')
  await expect(dialog(page)).toHaveAccessibleName('¿Eliminar las 4 respuestas?')
  await expect(field).toHaveValue('')
  await expect(field).toBeFocused()
  await field.fill('4')
  await inDialog(page, 'Eliminar las 4 respuestas').click()

  await expect(page.getByRole('group', { name: 'Se han eliminado las 4 respuestas.' })).toBeFocused()
  await expect(dialog(page)).toBeHidden()
  await expect(group(page)).toContainText('Ya no queda ninguna.')
  await expect(group(page).getByRole('listitem')).toHaveText(/^Inés Robledo eliminó 4 respuestas/)
  await expectAccessible(page)
})

test('who has removed what, the last ones first', async ({ page }) => {
  const { slug } = await openSettings(page)
  const numbers = await answer(page, slug, ['3.1', '3.2', '3.3', '3.4'])
  for (const number of numbers) {
    const address = `/api/manage/forms/${slug}/submissions/${number}`
    await page.request.delete(address, { headers: origin(page) })
  }
  await page.reload()
  const lines = group(page).getByRole('listitem')
  await expect(lines).toHaveCount(3)
  await expect(lines.first()).toContainText(`Inés Robledo eliminó la respuesta ${numbers[3]}`)
  await group(page).getByRole('button', { name: 'Ver las 4' }).click()
  await expect(lines).toHaveCount(4)
  await expectAccessible(page)
  await group(page).getByRole('button', { name: 'Ver sólo las tres últimas' }).click()
  await expect(lines).toHaveCount(3)
})

test('who had already answered can do it again', async ({ page, browser }) => {
  const { slug } = await openSettings(page)
  await askForAccount(page)
  await choose(page, 'Una respuesta por persona')
  const marcos = await openAsMarcos(browser, slug)
  await marcos.getByLabel('Aula').fill('La del fondo')
  await send(marcos)
  await expect(marcos.locator('.receipt__number')).toBeVisible()

  await page.goto(`/manage/${slug}`)
  await page.getByRole('rowheader').getByRole('link').click()
  await page.getByRole('button', { name: 'Eliminar', exact: true }).click()
  await expect(dialog(page)).toContainText('Quien la envió podrá volver a responder.')
  await inDialog(page, 'Eliminar').click()
  // The last one that there was.
  await expect(page.getByText('Se ha eliminado la respuesta')).toBeVisible()
  await marcos.goto(`/${slug}`)
  await expect(marcos.getByLabel('Aula')).toBeVisible()
})

test('only who created the form removes them, and only if the university lets it', async ({ page }) => {
  const { slug } = await openSettings(page)
  const [number] = await answer(page, slug, ['3.1', '3.2'])
  await page.route('/api/installation', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, json: { ...(await response.json()), keepsSubmissions: true } })
  })
  await page.reload()
  await expect(group(page)).toContainText('Universidad de Ejemplo no permite eliminarlas.')
  await expect(group(page).getByRole('button')).toBeHidden()
  await page.goto(`/manage/${slug}/submissions/${number}`)
  await expect(page.getByRole('button', { name: 'Imprimir' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Eliminar' })).toBeHidden()
})
