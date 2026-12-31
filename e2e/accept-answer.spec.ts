import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { receiveSheets, sheetQuestion as question } from './corrected.ts'

/** At once in the page where all the answers to it are corrected. */
async function receive(page: Page, texts: string[]) {
  const slug = await receiveSheets(page, texts)
  await page.goto(`/manage/${slug}/correct`)
  return slug
}
const wrong = (page: Page) => page.getByRole('region', { name: 'No acertadas' })
const right = (page: Page) => page.getByRole('region', { name: 'Acertadas', exact: true })
const said = (page: Page) => page.locator('.notice')

test('something that nobody had thought of is right for all the ones that say it', async ({ page }) => {
  const slug = await receive(page, ['ficha', 'La hoja', 'la hoja.', 'etiqueta'])
  await expect(
    page.getByText('Si das una por buena, vale también para quien responda desde ahora'),
  ).toBeVisible()
  await expect(right(page).getByRole('button')).toHaveCount(0)
  await expectAccessible(page)
  await wrong(page).getByRole('button', { name: 'Dar por buena «La hoja»' }).click()
  await expect(said(page)).toContainText('«La hoja» ya vale. Sube 2 puntos la nota de 2 personas.')
  await expect(said(page)).toBeFocused()
  await expect(right(page)).toContainText('La hoja2 personas')
  await expect(page.getByText('Correcta: Ficha o La hoja')).toBeVisible()
  await expectAccessible(page)

  // Who answers now has it right, and there is nothing to publish.
  await page.goto(`/${slug}`)
  await page.getByRole('textbox', { name: question }).fill('LA HOJA')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByText('Acertada', { exact: true })).toBeVisible()
  await page.goto(`/manage/${slug}/publish`)
  await expect(page.getByText('No hay cambios nuevos que publicar')).toBeVisible()
})

test('it can be undone at once, and also later', async ({ page }) => {
  await receive(page, ['La hoja', 'etiqueta'])
  await wrong(page).getByRole('button', { name: 'Dar por buena «La hoja»' }).click()
  await said(page).getByRole('button', { name: 'Deshacer' }).click()
  await expect(said(page)).toContainText('«La hoja» ya no vale. Baja 2 puntos la nota de 1 persona.')
  await expect(right(page)).toHaveCount(0)

  await wrong(page).getByRole('button', { name: 'Dar por buena «etiqueta»' }).click()
  await expect(right(page)).toContainText('etiqueta')
  await page.reload()
  await right(page).getByRole('button', { name: 'Ya no vale «etiqueta»' }).click()
  await expect(wrong(page).getByRole('listitem')).toHaveCount(2)
})

test('who is editing sees it without losing anything', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'It is the same in both')
  const slug = await receive(page, ['La hoja'])
  const editor = await context.newPage()
  await editor.goto(`/manage/${slug}/edit`)
  await editor
    .getByRole('main')
    .getByRole('button', { name: /^¿Qué documento/ })
    .click()
  await wrong(page).getByRole('button', { name: 'Dar por buena «La hoja»' }).click()
  await expect(said(page)).toContainText('ya vale')
  await expect(editor.getByRole('textbox', { name: 'Respuesta correcta 2' })).toHaveValue('La hoja')
})

test('if it cannot be done, it is said and nothing changes', async ({ page }) => {
  await receive(page, ['La hoja'])
  await page.route('**/accepted', (route) => route.fulfill({ status: 503, json: { error: 'unavailable' } }))
  await wrong(page).getByRole('button', { name: 'Dar por buena «La hoja»' }).click()
  await expect(said(page)).toContainText('No se ha podido cambiar. Vuelve a intentarlo.')
  await expect(wrong(page)).toContainText('La hoja')
})
