import { expect, type Page, test } from '@playwright/test'
import { aTitle } from './new-form.ts'
import { writeAccount } from './sign-in.ts'

const canvas = (page: Page) => page.getByRole('region', { name: /^Página: / })

async function add(page: Page, kind: string, label: string) {
  await canvas(page)
    .getByRole('button', { name: new RegExp(`^${kind} `) })
    .click()
  await page.getByLabel('Pregunta', { exact: true }).fill(label)
}

/** The steps of docs/guide/first-form.md, with its words. If this does not pass, what the guide says is not true. */
test('the first form, as the guide says', async ({ page, browser, isMobile }) => {
  test.skip(isMobile, 'The guide asks for a computer')
  const title = `Taller de encuadernación. ${aTitle()}`

  await page.goto('/')
  await page.getByRole('link', { name: 'Entra en Mis formularios' }).click()
  await writeAccount(page, 'ines')
  await page.getByRole('link', { name: 'Crear formulario' }).click()
  await page.getByRole('region', { name: 'En blanco' }).getByLabel('Título').fill(title)
  await page.getByRole('button', { name: 'Crear', exact: true }).click()

  await expect(page.getByText('Añade la primera pregunta')).toBeVisible()
  await add(page, 'Texto', 'Nombre y apellidos')
  await page.getByLabel('Obligatoria', { exact: true }).check()
  await canvas(page).getByText('Añadir pregunta al final').click()
  await add(page, 'Correo', 'Tu correo')
  await page.getByLabel('Obligatoria', { exact: true }).check()
  await canvas(page).getByText('Añadir pregunta al final').click()
  await add(page, 'Una opción', '¿Qué día te viene mejor?')
  await page.getByRole('textbox', { name: 'Opción 1', exact: true }).fill('Martes 9 de marzo')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('textbox', { name: 'Opción 2', exact: true })).toBeFocused()
  await page.keyboard.type('Jueves 11 de marzo')
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Vista previa' }).click()
  const preview = page.locator('iframe').contentFrame()
  await preview.getByLabel('Nombre y apellidos').fill('Ada Prieto')
  await preview.getByRole('button', { name: 'Enviar' }).click()
  await expect(preview.getByRole('group', { name: 'Hay una respuesta que corregir' })).toContainText(
    'Tu correo',
  )
  await page.getByText('Móvil', { exact: true }).click()

  await page.getByRole('link', { name: 'Publicar' }).click()
  await expect(page.getByText('Responde cualquiera que tenga la dirección.')).toBeVisible()
  await page.getByRole('button', { name: 'Publicar' }).click()
  const address = await page.getByLabel('Dirección del formulario').inputValue()
  await expect(page.getByRole('button', { name: 'Copiar' })).toBeVisible()

  const other = await (await browser.newContext()).newPage()
  await other.goto(address)
  await other.getByLabel('Nombre y apellidos').fill('Ada Prieto')
  await other.getByLabel('Tu correo').fill('ada@example.org')
  await other.getByLabel('Jueves 11 de marzo').check()
  await other.getByRole('button', { name: 'Enviar' }).click()
  await expect(other.getByText(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/)).toBeVisible()
  await other.context().close()

  await page.getByRole('link', { name: 'Respuestas', exact: true }).click()
  await expect(page.getByRole('heading', { name: '1 respuesta' })).toBeVisible()
  await expect(page.getByText('Descargar', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Resumen' })).toBeVisible()
  await page.getByRole('row').filter({ hasText: 'Ada Prieto' }).click()
  await expect(page.getByText('ada@example.org')).toBeVisible()

  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByRole('button', { name: 'Dejar de recibir respuestas' }).click()
  await expect(page.getByText('Cerrado').first()).toBeVisible()
  await page.getByRole('button', { name: 'Eliminar el formulario' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Mis formularios')
  await expect(page.getByRole('row').filter({ hasText: title })).toBeHidden()
})
