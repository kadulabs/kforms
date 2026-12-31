import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { openSettings, send } from './settings.ts'

const opens = (page: Page) => page.getByLabel('Se abre')
const closes = (page: Page) => page.getByLabel('Se cierra')
const saved = (page: Page) =>
  expect(page.getByRole('region', { name: 'Cuándo' }).getByText('Guardado')).toBeVisible()
/** The first of January of a year that is always to come. */
const nextYear = new Date().getFullYear() + 1

/** Who has no account, and arrives with the address. */
async function openAsAnyone(page: Page, slug: string) {
  const other = await (await page.context().browser()!.newContext()).newPage()
  await other.goto(`/${slug}`)
  return other
}

test('a form opens and closes in its dates', async ({ page }) => {
  const { slug } = await openSettings(page)
  await opens(page).fill(`${nextYear}-01-11T09:00`)
  await closes(page).fill(`${nextYear}-01-29T14:00`)
  await expect(
    page.getByText(
      `Se abrirá el 11 de enero de ${nextYear} a las 9:00 y se cerrará el 29 de enero de ${nextYear} a las 14:00.`,
    ),
  ).toBeVisible()
  await expect(page.getByText('Programado').first()).toBeVisible()
  await saved(page)
  await expectAccessible(page)

  const other = await openAsAnyone(page, slug)
  await expect(other.getByRole('heading', { name: 'Todavía no se puede responder' })).toBeVisible()
  await expect(other.getByText(/^Se abre el/)).toHaveText(
    new RegExp(
      `^Se abre el \\S+ 11 de enero de ${nextYear} a las 9:00 y se cierra el \\S+ 29 de enero de ${nextYear} a las 14:00\\.$`,
    ),
  )
  await expect(other.getByLabel('Aula')).toHaveCount(0)
  await expectAccessible(other)

  await page.getByRole('button', { name: 'Empezar a recibir respuestas' }).click()
  await expect(page.getByText(`Se cerrará el 29 de enero de ${nextYear} a las 14:00.`)).toBeVisible()
  await expect(opens(page)).toHaveValue('')
  await other.reload()
  await expect(other.getByText('Se puede enviar hasta el')).toBeVisible()
  await expect(other.getByText(`29 de enero de ${nextYear} a las 14:00`)).toBeVisible()
  await expectAccessible(other)
  await other.getByLabel('Aula').fill('3.1')
  await send(other)
  await expect(other.getByRole('heading', { name: 'Hemos recibido tu respuesta' })).toBeVisible()
})

test('a date is written with the keyboard, and is kept without leaving its field', async ({ page }) => {
  const { slug } = await openSettings(page)
  await closes(page).focus()
  await page.keyboard.type(`2901${nextYear}`)
  await page.keyboard.type('1400')
  await saved(page)
  await expect(closes(page)).toBeFocused()
  await expect(closes(page)).toHaveValue(`${nextYear}-01-29T14:00`)
  await page.goto(`/manage/${slug}/publish`)
  await expect(page.getByText(`Se cerrará el 29 de enero de ${nextYear} a las 14:00.`)).toBeVisible()
  await expectAccessible(page)
})

test('two dates the wrong way round are not kept, and are not erased', async ({ page }) => {
  await openSettings(page)
  await opens(page).fill(`${nextYear}-02-01T09:00`)
  await closes(page).fill(`${nextYear}-01-29T14:00`)
  await closes(page).blur()
  const problem = page.getByText('No se han guardado: se tiene que cerrar después de abrirse.')
  await expect(problem).toBeVisible()
  await page.getByRole('checkbox', { name: 'Que salga en la página de inicio' }).click()
  await page.getByLabel('Mensaje para cuando esté cerrado').fill('El plazo ha terminado.')
  await saved(page)
  await expect(problem).toBeVisible()
  await expect(closes(page)).toHaveValue(`${nextYear}-01-29T14:00`)
  await expectAccessible(page)
  await opens(page).fill(`${nextYear}-01-11T09:00`)
  await expect(problem).toHaveCount(0)
  await expect(page.getByText(/^Se abrirá el 11 de enero .* y se cerrará el 29 de enero/)).toBeVisible()
  await page.reload()
  await expect(closes(page)).toHaveValue(`${nextYear}-01-29T14:00`)
})

test('who arrives late reads the message of its owner', async ({ page }) => {
  const { slug } = await openSettings(page)
  const other = await openAsAnyone(page, slug)
  await other.getByLabel('Aula').fill('3.1')
  await page
    .getByLabel('Mensaje para cuando esté cerrado')
    .fill('El plazo ha terminado.\nLa próxima convocatoria será en septiembre.')
  await closes(page).fill('2026-01-29T14:00')
  await expect(
    page.getByRole('region', { name: 'Cuándo' }).getByText('Cerrado', { exact: true }),
  ).toBeVisible()
  await send(other)
  await expect(other.getByText('Este formulario ya no recibe respuestas')).toBeVisible()
  await other.reload()
  await expect(other.getByText('La próxima convocatoria será en septiembre.')).toBeVisible()
  await expectAccessible(other)

  await page.getByRole('button', { name: 'Volver a recibir respuestas' }).click()
  await expect(page.getByText('Hasta que lo cierres.')).toBeVisible()
  await expect(closes(page)).toHaveValue('')
  await other.reload()
  await expect(other.getByLabel('Aula')).toHaveValue('3.1')
})
