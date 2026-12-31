import { expect, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { openAs } from './sign-in.ts'

test('to share the submissions with somebody, to stop it, and to undo it', async ({
  page,
  browser,
  isMobile,
}) => {
  // The two windows of the tests use the same server at the same time.
  const form = isMobile ? '/manage/material-audiovisual' : '/manage/carrera-popular'
  await openAs(page, 'ines', form)
  await page.getByRole('link', { name: 'Personas' }).click()
  await expect(page.getByRole('heading', { name: 'Quién puede ver las respuestas' })).toBeVisible()
  const people = page.getByRole('list', { name: 'Quién puede ver las respuestas' }).getByRole('listitem')
  await expect(people).toHaveText(/Inés Robledo.*Lo creaste tú/)

  const email = page.getByLabel('Añadir a alguien por su correo')
  const add = page.getByRole('button', { name: 'Añadir' })
  await email.fill('marcos')
  await add.click()
  await expect(email).toHaveAccessibleDescription(/Escribe un correo completo/)
  await expect(email).toBeFocused()
  await expectAccessible(page)
  await email.fill('Ines@example.org')
  await add.click()
  await expect(email).toHaveAccessibleDescription(/Inés Robledo ya está en la lista/)

  await email.fill('marcos@example.org')
  await email.press('Enter')
  await expect(page.getByRole('group', { name: /No le llega ningún aviso: díselo tú/ })).toBeFocused()
  await expect(people).toHaveCount(2)
  await expect(email).toHaveValue('')
  await expectAccessible(page)

  const other = await (await browser.newContext()).newPage()
  await openAs(other, 'marcos', form)
  await expect(other.getByRole('link', { name: 'Respuestas' })).toBeVisible()
  await expect(other.getByRole('link', { name: 'Personas' })).toHaveCount(0)

  await page.getByRole('button', { name: /^Quitar/ }).click()
  await expect(people).toHaveCount(1)
  const notAllowed = other.getByRole('heading', { name: 'No puedes ver esta página' })
  await other.reload()
  await expect(notAllowed).toBeVisible()

  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(people).toHaveCount(2)
  await other.reload()
  await expect(other.getByRole('link', { name: 'Respuestas' })).toBeVisible()
  await other.goto(`${form}/members`)
  await expect(notAllowed).toBeVisible()
  await page.getByRole('button', { name: /^Quitar/ }).click()
  await expect(people).toHaveCount(1)
})
