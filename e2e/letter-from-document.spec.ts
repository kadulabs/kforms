import { Buffer } from 'node:buffer'
import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { aWord, paragraph } from '../packages/web/test/a-document.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'

// A document that somebody already has, as one that the form writes, with its data where there were gaps.

const trips = (): Form => {
  const form: Form = { ...newForm(aTitle()), request: true }
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('text'), id: 'name', label: 'Nombre y apellidos' },
    { ...newQuestion('text'), id: 'city', label: 'Ciudad de destino' },
    { id: 'day', type: 'date', label: 'Primer día' },
  ]
  return form
}
const permit = aWord(
  paragraph('AUTORIZACIÓN PARA VIAJAR', { style: 'Ttulo' }),
  paragraph('D./Dña. ____________, [cargo de quien firma], autoriza el viaje a la ciudad de ________.'),
  paragraph('Teléfono en el viaje: __________'),
  paragraph('En Madrid, a __ de ________ de 20__'),
)

const field = (page: Page) => page.getByRole('button', { name: 'Desde un documento' })
const choose = (page: Page, name: string, content: Uint8Array | string) =>
  field(page).setInputFiles({ name, mimeType: '', buffer: Buffer.from(content) })
const words = (page: Page) => page.getByRole('textbox', { name: 'Qué dice' })
const gaps = (page: Page) => words(page).locator('.datum--gap')
const left = (page: Page) => page.getByRole('button', { name: /^\d+ huecos?: poner lo que va en/ })

async function openLetters(page: Page) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, trips())
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: 'Documentos', exact: true }).click()
  await expect(field(page)).toHaveAccessibleDescription(/no se envía a ningún sitio/)
}

test.describe('in the editor', () => {
  test.skip(({ isMobile }) => isMobile, 'It needs a wider window.')

  test('its gaps have the data that are clear, and the others are filled in one by one', async ({ page }) => {
    await openLetters(page)
    await choose(page, 'permiso.docx', permit)
    await expect(words(page)).toBeFocused()
    await expect(page.getByRole('status').filter({ hasText: 'por rellenar' })).toHaveText(
      '3 datos puestos y 2 huecos por rellenar. Repásalo.',
    )
    await expect(page.getByLabel('Título')).toHaveValue('AUTORIZACIÓN PARA VIAJAR')
    await expect(words(page)).toContainText(
      'D./Dña. Nombre y apellidos, [cargo de quien firma], autoriza el viaje a la ciudad de Ciudad de destino.',
    )
    await expect(words(page)).toContainText('En Madrid, a Fecha del estado')
    await expect(gaps(page)).toHaveText(['[cargo de quien firma]', '____'])
    // It is signed when it is accepted.
    await expect(page.getByRole('checkbox', { name: 'Aceptada' })).toBeChecked()
    await expectAccessible(page)

    // From one to the next, and around.
    await expect(left(page)).toHaveText('2 huecos')
    await left(page).click()
    await expect(page.getByRole('dialog', { name: 'Qué va en [cargo de quien firma]' })).toBeVisible()
    await left(page).click()
    const gap = page.getByRole('dialog', { name: 'Qué va en el hueco' })
    await expect(gap).toBeVisible()
    await left(page).click()
    await expect(page.getByRole('dialog', { name: 'Qué va en [cargo de quien firma]' })).toBeVisible()
    await expectAccessible(page)
    await page.keyboard.press('Escape')
    await expect(words(page)).toBeFocused()

    // One is pressed, and what is chosen takes its place.
    await gaps(page).last().click()
    await expect(gap).toBeVisible()
    await page.keyboard.type('primer')
    await page.keyboard.press('Enter')
    await expect(words(page)).toContainText('Teléfono en el viaje: Primer día')
    await expect(left(page)).toHaveText('1 hueco')

    // It can also be written over, and then there is nothing left to fill in.
    await gaps(page).click()
    await page.keyboard.press('Escape')
    await page.keyboard.press('Backspace')
    await page.keyboard.type('Rectora')
    await expect(words(page)).toContainText('Nombre y apellidos, Rectora, autoriza')
    await expect(left(page)).toHaveCount(0)
  })

  test('room to write by hand is a gap also when it is written here', async ({ page }) => {
    await openLetters(page)
    await page.getByRole('button', { name: 'Añadir documento' }).click()
    await words(page).click()
    await page.keyboard.type('Firma: ________ y fecha: __/__/____')
    await expect(gaps(page)).toHaveText(['________', '__/__/____'])
    // With the keyboard, to the first one.
    await page.keyboard.press('Control+Home')
    await page.keyboard.press('Alt+F10')
    await page.keyboard.press('ArrowLeft')
    await expect(left(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.type('nombre y')
    await page.keyboard.press('Enter')
    await expect(words(page)).toHaveText('Firma: Nombre y apellidos y fecha: __/__/____')
    // What is not filled in is printed as it is, to write on it.
    await page.getByRole('button', { name: 'Cómo queda' }).click()
    await expect(page.getByRole('article')).toContainText('y fecha: __/__/____')
  })

  test('if it cannot be read, it is said why, and another one can be chosen', async ({ page }) => {
    await openLetters(page)
    const alert = page.getByRole('region', { name: 'Desde un documento' }).getByRole('alert')
    await choose(page, 'notas.txt', 'Sólo unas notas')
    await expect(alert).toContainText('No es un Word (.docx) ni un PDF.')
    await expectAccessible(page)
    await choose(page, 'fotos.docx', aWord(paragraph(' ')))
    await expect(alert).toContainText('Es un escaneado')
    await choose(page, 'permiso.docx', permit)
    await expect(page.getByRole('heading', { name: 'AUTORIZACIÓN PARA VIAJAR' })).toBeVisible()
    // It is undone at once.
    await page.getByRole('button', { name: 'Deshacer' }).click()
    await expect(page.getByRole('heading', { name: 'AUTORIZACIÓN PARA VIAJAR' })).toHaveCount(0)
  })
})
