import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion, type QuestionTypeName } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'

const outline = (page: Page) => page.getByRole('navigation', { name: 'Partes del formulario' })
const canvas = (page: Page) => page.getByRole('region', { name: /^Página: / })
const properties = (page: Page) => page.getByRole('main').locator('#properties')
const saved = (page: Page) => page.getByText('Guardado', { exact: true })

/** The editor of another form, with a question of text for each label. */
async function openNewForm(page: Page, labels: string[] = []): Promise<string> {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = labels.map((label) => ({ ...newQuestion('text'), label }))
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  return slug
}

const pick = (page: Page, label: string) => canvas(page).getByRole('button', { name: `${label}. Texto` })
/** The questions that are seen, in their order. The page can be still loading. */
const expectQuestions = (page: Page, labels: string[]) =>
  expect
    .poll(() =>
      canvas(page)
        .locator('.slot > .pick')
        .evaluateAll((all) => all.map((one) => one.getAttribute('aria-label')!.split('. ')[0])),
    )
    .toEqual(labels)

test.describe('in a computer', () => {
  test.skip(({ isMobile }) => isMobile)

  test('to create a form with a question of each kind, and to find it later', async ({ page }) => {
    // With each kind, everything is looked at again.
    test.slow()
    const title = aTitle()
    await openAs(page, 'ines', '/manage')
    await page.getByRole('link', { name: 'Crear formulario' }).click()
    await page.getByRole('button', { name: 'Crear' }).click()
    await expect(page.getByLabel('Título', { exact: true })).toBeFocused()
    await expect(page.getByText('Escribe un título.')).toBeVisible()
    await expectAccessible(page)
    await page.getByLabel('Título', { exact: true }).fill(title)
    await page.getByRole('button', { name: 'Crear' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    await expect(page.getByText('Añade la primera pregunta')).toBeVisible()
    await expectAccessible(page)

    const kinds: Record<QuestionTypeName, string> = {
      text: 'Texto',
      number: 'Número',
      date: 'Fecha',
      time: 'Hora',
      email: 'Correo',
      phone: 'Teléfono',
      web: 'Página web',
      identity: 'DNI o NIE',
      postcode: 'Código postal',
      iban: 'Cuenta bancaria',
      choice: 'Una opción',
      choices: 'Varias opciones',
      'yes-no': 'Sí o no',
      rating: 'Valoración',
      nps: 'Recomendación',
      matrix: 'Escala por filas',
      table: 'Tabla',
      schedule: 'Horario',
      file: 'Fichero',
      consent: 'Aceptar un texto',
      ranking: 'Ordenar',
    }
    await canvas(page)
      .getByRole('button', { name: /^Texto/ })
      .click()
    for (const [index, kind] of Object.values(kinds).entries()) {
      if (index > 0) {
        await canvas(page).getByText('Añadir pregunta al final').click()
        await canvas(page)
          .getByRole('button', { name: new RegExp(`^${kind} `) })
          .click()
      }
      // To write is the first thing that is done with it.
      // It is always required, and its asterisk is next to its text.
      const isConsent = kind === kinds.consent
      const label = page.getByLabel(isConsent ? 'Junto a la casilla' : 'Pregunta', { exact: true })
      await expect(label).toBeFocused()
      await expect(canvas(page).getByText('Pregunta sin texto')).toBeVisible()
      await label.fill(`De ${kind.toLowerCase()}`)
      await expect(
        canvas(page).getByText(`De ${kind.toLowerCase()}`, { exact: !isConsent }).first(),
      ).toBeVisible()
      await expectAccessible(page)
    }
    await expect(saved(page)).toBeVisible()

    await page.reload()
    await expectQuestions(
      page,
      Object.values(kinds).map((kind) => `De ${kind.toLowerCase()}`),
    )
    await page.getByRole('link', { name: 'Mis formularios' }).click()
    const row = page.getByRole('row').filter({ hasText: title })
    await expect(row).toContainText('Borrador')
    await row.getByRole('link', { name: `Editar ${title}` }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
  })

  test('what is written is seen where it will be read', async ({ page }) => {
    await openNewForm(page, ['Aula'])
    await pick(page, 'Aula').click()
    await page.getByRole('textbox', { name: 'Ayuda' }).fill('Con proyector o sin él.')
    await expect(canvas(page).getByText('Con proyector o sin él.')).toBeVisible()
    await page.getByLabel('Obligatoria', { exact: true }).check()
    await expect(canvas(page).getByRole('textbox', { name: 'Aula', includeHidden: true })).toHaveAttribute(
      'required',
    )
    await page.getByLabel('Varias líneas').check()
    await expect(canvas(page).locator('textarea')).toBeVisible()
    await page.getByLabel('Máximo').fill('doce')
    await expect(properties(page).getByText('Escribe un número.')).toBeVisible()
    await expectAccessible(page)
    await page.getByLabel('Máximo').fill('12')
    await expect(properties(page).getByText('Escribe un número.')).toBeHidden()
    await expect(canvas(page).getByText('Te quedan 12 de 12 caracteres')).toBeVisible()
  })

  test('the options of a question, one by one and all at once', async ({ page }) => {
    await openNewForm(page)
    await canvas(page)
      .getByRole('button', { name: /^Una opción/ })
      .click()
    const option = (number: number) => page.getByRole('textbox', { name: `Opción ${number}`, exact: true })
    await option(1).fill('Por la mañana')
    await option(1).press('Enter')
    await expect(option(2)).toBeFocused()
    await option(2).evaluate((field) => {
      const clipboardData = new DataTransfer()
      clipboardData.setData('text', '1. Lunes\n2. Martes\n\n3. Miércoles\n')
      field.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    })
    await expect(option(4)).toBeFocused()
    await expect(option(4)).toHaveText('Miércoles')
    await page.getByLabel('Añadir «Otro»').check()
    await page.getByRole('button', { name: 'Subir «Miércoles»' }).click()
    await page.getByRole('button', { name: 'Eliminar «Por la mañana»' }).click()
    await expect(option(1)).toBeFocused()
    const names = canvas(page).locator('.option__name')
    await expect(names).toHaveText([/^Lunes/, /^Miércoles/, /^Martes/, /^Otro/])
    await expectAccessible(page)
  })

  test('to move, duplicate and remove, and to change your mind, only with the keyboard', async ({ page }) => {
    await openNewForm(page, ['Uno', 'Dos', 'Tres'])
    const press = async (button: string) => {
      await page.keyboard.press('Tab')
      await expect(page.getByRole('button', { name: 'Ir a sus propiedades' })).toBeFocused()
      const wanted = canvas(page)
        .getByRole('group', { name: /^Qué hacer con/ })
        .getByRole('button', { name: button })
      while (!(await wanted.evaluate((one) => one === document.activeElement)))
        await page.keyboard.press('Tab')
      await page.keyboard.press('Enter')
    }
    const said = page.locator('p[role="status"].visually-hidden')
    await pick(page, 'Uno').focus()
    await page.keyboard.press('Enter')
    await press('Bajar')
    await expect(said).toHaveText('«Uno» es ahora 2 de 3.')
    await expectQuestions(page, ['Dos', 'Uno', 'Tres'])

    await pick(page, 'Uno').focus()
    await press('Eliminar')
    await expect(said).toHaveText('Eliminado «Uno». Se puede deshacer.')
    await expect(pick(page, 'Tres')).toBeFocused()

    await press('Duplicar')
    await expect(said).toHaveText('Duplicado «Tres».')
    await expectQuestions(page, ['Dos', 'Tres', 'Tres'])
    await expect(pick(page, 'Tres').last()).toBeFocused()

    await page.keyboard.press('Control+z')
    await page.keyboard.press('Control+z')
    await page.keyboard.press('Control+z')
    await expectQuestions(page, ['Uno', 'Dos', 'Tres'])
    await expect(page.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
    await page.keyboard.press('Control+Shift+z')
    await expectQuestions(page, ['Dos', 'Uno', 'Tres'])

    // To its properties, and back.
    await pick(page, 'Dos').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(properties(page)).toBeFocused()
    await page.getByRole('button', { name: 'Volver al formulario' }).press('Enter')
    await expect(pick(page, 'Dos')).toBeFocused()
  })

  test('pages and blocks, and a question that goes to another one', async ({ page }) => {
    await openNewForm(page, ['Uno', 'Dos'])
    await expect(outline(page).getByRole('button', { name: 'Eliminar' })).toBeHidden()
    await page.getByRole('button', { name: 'Añadir página' }).click()
    await page.getByLabel('Título', { exact: true }).fill('El final')
    await page.getByRole('button', { name: 'Añadir bloque' }).click()
    await page.getByLabel('Título', { exact: true }).fill('Para acabar')
    await expect(canvas(page).getByRole('heading', { name: 'Para acabar' })).toBeVisible()

    await outline(page).getByRole('button', { name: /^1 / }).click()
    await pick(page, 'Uno').click()
    await page.getByLabel('Está en').selectOption({ label: 'Para acabar' })
    // The page where it is now is seen.
    await expect(canvas(page).getByRole('heading', { level: 2 })).toHaveText('El final')
    await expectQuestions(page, ['Uno'])
    await expect(pick(page, 'Uno')).toHaveAttribute('aria-current', 'true')

    await outline(page).getByRole('button', { name: /^2 / }).click()
    await outline(page).getByRole('button', { name: 'Eliminar' }).click()
    await expect(outline(page).getByRole('button', { name: /^1 / })).toBeFocused()
    await expect(outline(page).getByRole('button', { name: 'Eliminar' })).toBeDisabled()
    await page.getByRole('button', { name: 'Deshacer' }).click()
    await expect(canvas(page).getByRole('heading', { level: 2 })).toHaveText('El final')
    await expectQuestions(page, ['Uno'])
  })

  test('the same form in two windows', async ({ page, context }) => {
    const slug = await openNewForm(page, ['Uno'])
    const other = await context.newPage()
    await other.goto(`/manage/${slug}/edit`)
    await pick(other, 'Uno').click()
    await other.getByLabel('Pregunta', { exact: true }).fill('De la otra')
    await expect(saved(other)).toBeVisible()
    // It gets to this one alone, and it is not something to undo here.
    await expectQuestions(page, ['De la otra'])
    await expect(page.getByRole('button', { name: 'Deshacer' })).toBeDisabled()

    // The same text in both, before knowing about the other one.
    await pick(page, 'De la otra').click()
    await page.route('**/draft', (route) => setTimeout(() => void route.continue(), 1500))
    await page.getByLabel('Pregunta', { exact: true }).fill('De ésta')
    await other.getByLabel('Pregunta', { exact: true }).fill('Otra vez')
    const clash = page.getByRole('group', { name: 'Dos textos para lo mismo' })
    await expect(clash).toContainText('Has cambiado este texto en otra ventana a la vez que en ésta.')
    await page.unroute('**/draft')
    await expectAccessible(page)
    await clash.getByRole('button', { name: 'Dejar el otro' }).click()
    await expect(clash).toBeHidden()
    await expectQuestions(page, ['Otra vez'])
    await page.reload()
    await expectQuestions(page, ['Otra vez'])
  })

  test('nothing is lost without a connection, nor when the session ends', async ({ page, context }) => {
    const slug = await openNewForm(page, ['Uno'])
    await pick(page, 'Uno').click()
    const label = page.getByLabel('Pregunta', { exact: true })
    await context.setOffline(true)
    await label.fill('Sin conexión')
    const offline = page.getByText(/^Sin conexión desde/)
    await expect(offline).toBeVisible()
    await expectAccessible(page)
    // To leave has to be confirmed.
    const asked = new Promise<void>((done) => {
      page.once('dialog', (dialog) => void dialog.dismiss().then(done))
    })
    await page.getByRole('link', { name: 'Mis formularios' }).click()
    await asked
    await expect(offline).toBeVisible()
    await expect(page).toHaveURL(`/manage/${slug}/edit`)
    await context.setOffline(false)
    await expect(page.getByText('Tu cambio ya está guardado.')).toBeVisible()
    await expect(saved(page)).toBeVisible()

    const cookies = await context.cookies()
    await context.clearCookies()
    await label.fill('Sin sesión')
    await expect(page.getByText('Tu sesión ha terminado.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Entrar en otra pestaña' })).toBeVisible()
    await expectAccessible(page)
    await context.addCookies(cookies)
    await page.getByRole('button', { name: 'Reintentar' }).click()
    await expect(saved(page)).toBeVisible()
    await page.reload()
    await expectQuestions(page, ['Sin sesión'])
  })

  test('to change its address', async ({ page }) => {
    const slug = await openNewForm(page)
    const address = page.getByLabel('Dirección')
    await address.fill('encuesta-comedor')
    await address.press('Enter')
    await expect(page.getByText('Ya la tiene otro formulario. Prueba con otra.')).toBeVisible()
    await expect(page).toHaveURL(`/manage/${slug}/edit`)
    await expectAccessible(page)

    // It is written as a person would, and it is accepted when going to another field.
    await address.fill(`Cambio ${slug}`)
    await page.getByLabel('Resumen').fill('Un resumen')
    await expect(page).toHaveURL(`/manage/cambio-${slug}/edit`)
    await expect(page.getByLabel('Resumen')).toHaveValue('Un resumen')
    await expect(saved(page)).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('Resumen')).toHaveValue('Un resumen')
  })
})

test('who only sees the submissions, or may not create forms, is told so', async ({ page }) => {
  await openAs(page, 'marcos', '/manage/carrera-popular/edit')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No puedes ver esta página')
  await page.goto('/manage/new')
  await expect(page.getByRole('heading', { name: 'No puedes crear formularios' })).toBeVisible()
  await expectAccessible(page)
})

test('in a narrow window, the editor asks for a wider one', async ({ page, isMobile }) => {
  await openAs(page, 'ines', '/manage/carrera-popular/edit')
  if (!isMobile) await page.setViewportSize({ width: 640, height: 800 })
  await expect(
    page.getByRole('heading', { name: 'Para editar hace falta una pantalla más ancha' }),
  ).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('main').getByRole('link', { name: 'Ver respuestas' }).click()
  await expect(page).toHaveURL('/manage/carrera-popular')
})
