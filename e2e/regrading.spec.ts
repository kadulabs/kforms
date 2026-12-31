import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { receive } from './corrected.ts'
import { origin } from './new-form.ts'

/** In what is being edited, the cream goes first. */
async function changeKey(page: Page, slug: string) {
  const address = `/api/manage/forms/${slug}/draft`
  const { form, revision } = (await (await page.request.get(address)).json()) as {
    form: object
    revision: number
  }
  const text = JSON.stringify(form).replace('"right":["water"]', '"right":["cream"]')
  const response = await page.request.put(address, {
    headers: origin(page),
    data: { form: JSON.parse(text) as object, revision },
  })
  expect(response.ok()).toBe(true)
}
const publish = (page: Page) => page.getByRole('button', { name: 'Publicar la versión 2' })
const scoreOf = (page: Page, answer: string) => page.getByRole('row').filter({ hasText: answer })

test('when something else is right, what has already been answered can be corrected again', async ({
  page,
}) => {
  const slug = await receive(page, ['Con agua', 'Con crema', 'Mucha agua'])
  await changeKey(page, slug)
  await page.goto(`/manage/${slug}/publish`)
  const section = page.getByRole('region', { name: 'Ha cambiado una respuesta correcta' })
  await expect(section).toContainText('AntesEl aguaAhoraLa crema')
  await expect(section.getByRole('radio', { name: 'Corregirlas otra vez' })).toBeChecked()
  await expect(section).toContainText('1 nota sube 1 punto y 2 bajan 1 punto.')
  // Who has answered sees at once the points of this question, although the other one is still to be corrected.
  await expect(section).toContainText('3 de esas personas ya pueden leer su nota: verán la nueva.')
  await expect(section.getByRole('checkbox')).toHaveCount(0)
  await expectAccessible(page)

  await publish(page).click()
  await expect(page.getByRole('heading', { name: 'Publicada la versión 2' })).toBeFocused()
  await expect(
    page.getByText('Corregidas otra vez las 3 respuestas que había: 1 nota sube 1 punto y 2 bajan 1 punto.'),
  ).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Ver las que han cambiado' }).click()
  await expect(page.getByRole('navigation', { name: 'Qué respuestas se ven' })).toContainText('3Han cambiado')
  await expect(scoreOf(page, 'Con crema')).toContainText('antes 0')
  await expect(scoreOf(page, 'Con agua')).toContainText('antes 1')
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Tapar las notas' }).click()
  await expect(page.getByText('antes 1')).toHaveCount(0)
})

test('they can also stay as they were', async ({ page }) => {
  const slug = await receive(page, ['Con agua'])
  await changeKey(page, slug)
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('radio', { name: 'Dejarla como está' }).check()
  await expect(page.getByText('verá la nueva')).toHaveCount(0)
  await publish(page).click()
  await expect(page.getByRole('heading', { name: 'Publicada la versión 2' })).toBeVisible()
  await expect(page.getByText('Corregida otra vez')).toHaveCount(0)
  await page.goto(`/manage/${slug}`)
  await expect(scoreOf(page, 'Con agua')).toContainText('El agua')
  await expect(page.getByText('Ha cambiado')).toHaveCount(0)
})

test('it is said while it is being changed, only if somebody has answered', async ({ page, isMobile }) => {
  test.skip(isMobile, 'There is no editor')
  const slug = await receive(page, ['Con agua'])
  await page.goto(`/manage/${slug}/edit`)
  await page
    .getByRole('main')
    .getByRole('button', { name: /^¿Qué va primero/ })
    .click()
  const cream = page
    .getByRole('radio', { name: 'Es correcta: «La crema»' })
    .or(page.getByRole('checkbox', { name: 'Es correcta: «La crema»' }))
  await cream.check()
  await expect(
    page.getByText(
      'Antes era «El agua», y ya ha respondido una persona. Al publicar eliges si la corriges otra vez.',
    ),
  ).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByText('Antes era')).toHaveCount(0)
})
