import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { receive } from './corrected.ts'
import { choose, openAsMarcos, openSettings, send } from './settings.ts'

const correct = (page: Page) =>
  page
    .getByRole('navigation', { name: 'Cómo ver las respuestas' })
    .getByRole('link', { name: 'Corregir' })
    .click()
const answers = (page: Page) => page.getByRole('list').filter({ has: page.locator('.batch__item') })
const rows = (page: Page) => answers(page).getByRole('listitem')
const bar = (page: Page) => page.getByRole('group', { name: 'Esta pregunta' })
const heading = (page: Page) => page.getByRole('heading', { level: 3, name: /punto/ })

test('all the answers to a question are corrected one after another, with the keyboard', async ({ page }) => {
  await receive(page, ['Pondría agua', 'Una crema', 'Nada, esperar'])
  await correct(page)
  await expect(heading(page)).toContainText('Alguien se quema')
  await expect(page.getByText('3 por corregir, en una pregunta')).toBeVisible()
  await expect(rows(page)).toHaveCount(3)
  await expect(bar(page)).toContainText('Faltan 3 de 3')
  await expectAccessible(page)

  const points = answers(page).getByRole('textbox', { name: /^Puntos de/ })
  await points.first().fill('2')
  await points.first().press('Enter')
  await expect(points.nth(1)).toBeFocused()
  await page.keyboard.type('0,5')
  await page.keyboard.press('Enter')
  await expect(points.nth(2)).toBeFocused()
  await expect(bar(page)).toContainText('Falta 1 de 3')
  // The ones that have just been corrected stay where they are.
  await expect(rows(page)).toHaveCount(3)
  await rows(page).nth(2).getByRole('radio', { name: '0', exact: true }).check()
  await rows(page)
    .nth(2)
    .getByRole('button', { name: /^Añadir comentario/ })
    .click()
  await page.keyboard.type('Hay que actuar enseguida.')
  await expect(bar(page)).toContainText('No queda ninguna por corregir.')
  await expect(bar(page)).toContainText('Guardado')
  await expectAccessible(page)

  await page.reload()
  await expect(page.getByRole('checkbox', { name: 'Sólo las que faltan' })).not.toBeChecked()
  await expect(points.nth(1)).toHaveValue('0,5')
  await expect(rows(page).nth(2)).toContainText('Hay que actuar enseguida.')

  await bar(page).getByRole('link', { name: 'Siguiente pregunta' }).click()
  await expect(heading(page)).toContainText('¿Qué va primero?')
  await expect(heading(page)).toBeFocused()
  await expect(bar(page)).toContainText('Es la última pregunta.')
})

test('whose each answer is, only if somebody asks for it', async ({ page, browser }) => {
  const slug = await receive(page, [])
  await page.goto(`/manage/${slug}/settings`)
  await choose(page, 'Quien entre con su cuenta', 'radio')
  const other = await openAsMarcos(browser, slug)
  await other.getByRole('radio', { name: 'El agua' }).check()
  await other.getByRole('textbox', { name: 'Alguien se quema' }).fill('Pondría agua')
  await send(other)
  await expect(other.getByText('Hemos recibido tu respuesta')).toBeVisible()

  await page.goto(`/manage/${slug}/correct`)
  await expect(rows(page)).toContainText('Respuesta 1')
  await expect(page.getByText('Marcos Vidal')).toHaveCount(0)
  await page.getByRole('checkbox', { name: 'Ver de quién es cada una' }).check()
  await expectAccessible(page)
  await rows(page).getByRole('link', { name: 'Marcos Vidal' }).click()
  await expect(page.getByRole('group', { name: 'La nota' })).toBeVisible()
  await page.goBack()
  await expect(page.getByText('Marcos Vidal')).toHaveCount(0)
})

test('what corrects itself is seen together, with how many people say it', async ({ page, isMobile }) => {
  const slug = await receive(page, ['agua', 'crema', 'más agua'])
  await correct(page)
  if (isMobile) await page.getByRole('combobox', { name: 'Pregunta' }).selectOption('¿Qué va primero?')
  else await page.getByRole('link', { name: '¿Qué va primero? 1 no acertada' }).click()
  await expect(page).toHaveURL(`/manage/${slug}/correct/first`)
  await expect(heading(page)).toBeFocused()
  await expect(page.getByText('Correcta: El agua')).toBeVisible()
  await expect(page.getByRole('region', { name: 'No acertadas' })).toContainText('La crema1 persona')
  await expect(page.getByRole('region', { name: 'Acertadas', exact: true })).toContainText(
    'El agua2 personas',
  )
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await expectAccessible(page)
})

test('a form that is not a questionnaire has nothing to correct', async ({ page }) => {
  const { slug } = await openSettings(page)
  await page.goto(`/manage/${slug}/correct`)
  await expect(page).toHaveURL(`/manage/${slug}`)
  await expect(page.getByRole('link', { name: 'Corregir' })).toHaveCount(0)
})
