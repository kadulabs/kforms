import { expect, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { openAs, writeAccount } from './sign-in.ts'

test('to sign in, with a mistake in the middle, and to sign out', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Entra en Mis formularios' }).click()
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
  await expect(page.locator('#kc-header')).toHaveText('Universidad de Ejemplo')
  await expectAccessible(page)

  // Not with a real one: two mistakes at the same time, one in each window of the tests, would lock it for a minute.
  await writeAccount(page, 'nobody')
  await expect(page.getByText('El usuario o la contraseña no son correctos.')).toBeVisible()
  await expectAccessible(page)

  await writeAccount(page, 'ines')
  await expect(page.getByRole('heading', { name: 'Mis formularios' })).toBeVisible()
  await expect(page).toHaveURL('/manage')
  await expect(page.getByText('Inés Robledo')).toBeVisible()

  await page.getByRole('button', { name: 'Salir' }).click()
  await expect(page.getByRole('heading', { name: 'Universidad de Ejemplo' })).toBeVisible()
  await page.goto('/manage')
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
})

test('the forms of who has created them', async ({ page }) => {
  // Only some of them: by then the other tests can have left hundreds, and it takes too long to check them all.
  await openAs(page, 'ines', '/manage?search=comedor')
  const forms = page.getByRole('table', { name: 'Mis formularios' }).getByRole('row')
  const survey = forms.filter({ hasText: 'Encuesta sobre el comedor' })
  await expect(survey).toContainText('Tuyo')
  await expect(survey).toContainText('Recibe respuestas')
  await expectAccessible(page)

  await survey.getByRole('link', { name: 'Abrir Encuesta sobre el comedor' }).click()
  await expect(page).toHaveURL('/encuesta-comedor')
})

test('without any form, the page says it', async ({ page }) => {
  // Another test shares one with this person.
  await page.route('**/api/manage/forms', (route) =>
    route.fulfill({ json: { forms: [], handovers: [], collections: [] } }),
  )
  await openAs(page, 'marcos', '/manage')
  await expect(page.getByRole('heading', { name: 'Todavía no tienes formularios' })).toBeVisible()
  await expect(page.getByText('Aquí estarán los que otras personas compartan contigo.')).toBeVisible()
  await expectAccessible(page)
})

test('if it cannot be, there is a way to try it again', async ({ page }) => {
  await page.goto('/api/sign-in/callback?code=invented&state=invented')
  await expect(page.getByRole('heading', { name: 'No se ha podido entrar' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Volver a intentarlo' }).click()
  await writeAccount(page, 'ines')
  await expect(page.getByRole('heading', { name: 'Mis formularios' })).toBeVisible()
})
