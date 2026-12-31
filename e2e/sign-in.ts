import type { Page } from '@playwright/test'

/** Write the name and the password of a person of a trial, in the page of Keycloak. */
export async function writeAccount(page: Page, username: string, password = username) {
  await page.getByLabel('Usuario o correo').fill(username)
  await page.getByLabel('Contraseña', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
}

/** Open a page that needs somebody who has signed in. */
export async function openAs(page: Page, username: string, address: string) {
  await page.goto(address)
  await writeAccount(page, username)
}
