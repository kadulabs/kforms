import { expect, type Page, test } from '@playwright/test'
import { newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openSettings } from './settings.ts'
import { openAs } from './sign-in.ts'

const dialog = (page: Page) => page.getByRole('alertdialog')
const row = (page: Page, title: string) => page.getByRole('row').filter({ hasText: title })
const answer = async (page: Page, slug: string) => {
  const data = { version: 1, key: crypto.randomUUID(), answers: { room: '3.1' } }
  await page.request.post(`/api/forms/${slug}/submissions`, { data, headers: origin(page) })
}

/** From its settings, that are open. */
async function remove(page: Page) {
  await page.getByRole('button', { name: 'Eliminar el formulario' }).click()
  await dialog(page).getByRole('button', { name: 'Eliminar' }).click()
  await expect(page).toHaveURL('/manage')
}

test('a form goes to the trash, and it can be undone', async ({ page }) => {
  const { slug, title } = await openSettings(page)
  await answer(page, slug)
  await page.reload()
  const button = page.getByRole('button', { name: 'Eliminar el formulario' })
  await button.click()
  await expect(dialog(page)).toHaveAccessibleName(`¿Eliminar «${title}»?`)
  await expect(dialog(page)).toContainText('Estará 30 días en la papelera, con su respuesta')
  // It can be undone, so Enter does it.
  await expect(dialog(page).getByRole('button', { name: 'Eliminar' })).toBeFocused()
  await expectAccessible(page)
  await dialog(page).getByRole('button', { name: 'Cancelar' }).click()
  await expect(button).toBeFocused()
  await button.click()
  await page.keyboard.press('Enter')

  await expect(page).toHaveURL('/manage')
  const notice = page.getByRole('group', { name: new RegExp(`«${title}» está en la papelera hasta el`) })
  await expect(notice).toBeFocused()
  await expect(row(page, title)).toBeHidden()
  // Not the whole page, that has the forms of all the other tests and takes long to be checked.
  await expectAccessible(page, '.notice')
  await notice.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByRole('group', { name: `«${title}» vuelve a estar como estaba.` })).toBeFocused()
  await expect(row(page, title)).toContainText('Recibe respuestas')
})

test('from the trash it comes back closed, or it is gone for ever', async ({ page }) => {
  const { slug, title } = await openSettings(page)
  await answer(page, slug)
  await page.reload()
  await remove(page)
  const response = await page.goto(`/${slug}`)
  expect(response!.ok()).toBe(true)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/no existe/i)

  await page.goto('/manage')
  await page.getByRole('link', { name: /^Papelera/ }).click()
  await expect(page).toHaveURL('/manage/trash')
  await expect(row(page, title)).toContainText('quedan 30 días')
  await expectAccessible(page)
  await page.getByRole('button', { name: `Recuperar «${title}»` }).click()
  await expect(page.getByText(`«${title}» vuelve a estar en tus formularios, cerrado.`)).toBeVisible()
  await expect(row(page, title)).toBeHidden()
  await page.getByRole('link', { name: 'Ir a sus ajustes' }).click()
  await expect(page).toHaveURL(`/manage/${slug}/settings`)
  await expect(page.getByRole('button', { name: 'Volver a recibir respuestas' })).toBeVisible()

  await remove(page)
  await page.getByRole('link', { name: /^Papelera/ }).click()
  const erase = page.getByRole('button', { name: `Borrar del todo «${title}»` })
  await erase.click()
  await expect(dialog(page)).toContainText('Se borra también su respuesta')
  await expect(dialog(page).getByRole('button', { name: 'Cancelar' })).toBeFocused()
  await expectAccessible(page)
  await page.keyboard.press('Escape')
  await expect(erase).toBeFocused()
  await erase.click()
  await dialog(page).getByRole('button', { name: 'Borrar del todo' }).click()
  await expect(page.getByRole('group', { name: `«${title}» se ha borrado del todo.` })).toBeFocused()
  await expect(row(page, title)).toBeHidden()
})

test('a draft comes back as a draft', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const form = newForm(aTitle())
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/settings`)
  await expect(page.getByRole('region', { name: 'Eliminar' })).toContainText('nadie lo ha visto')
  await page.getByRole('button', { name: 'Eliminar el borrador' }).click()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/manage')
  await page.goto('/manage/trash')
  await page.getByRole('button', { name: `Recuperar «${form.title}»` }).click()
  await expect(page.getByText(`«${form.title}» vuelve a estar en tus formularios.`)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Editarlo' })).toHaveAttribute('href', `/manage/${slug}/edit`)
})

test('if the submissions have to be kept, the form is too', async ({ page }) => {
  const { slug } = await openSettings(page)
  await page.route('/api/installation', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, json: { ...(await response.json()), keepsSubmissions: true } })
  })
  await page.reload()
  const button = page.getByRole('button', { name: 'Eliminar el formulario' })
  await expect(button).toBeVisible()
  await answer(page, slug)
  await page.reload()
  await expect(page.getByRole('region', { name: 'Eliminar' })).toContainText('tampoco se puede eliminar')
  await expect(button).toBeHidden()
})
