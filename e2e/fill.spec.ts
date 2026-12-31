import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'

const heading = (page: Page) => page.getByRole('heading', { level: 2 })
const next = (page: Page) => page.getByRole('button', { name: 'Siguiente' }).click()

/** The first page of the example, right. */
async function fillFirst(page: Page) {
  await page.getByLabel('Nombre y apellidos').fill('Inés Robledo')
  await page.getByLabel('Correo').fill('ines@example.org')
  await page.getByRole('radio', { name: 'Estudio' }).check()
  await next(page)
  await expect(heading(page)).toHaveText('El préstamo')
}

async function fillSecond(page: Page) {
  await page.getByLabel('Nombre de la actividad').fill('Muestra de cortos')
  await page.getByLabel('¿Cuántas personas participan?').fill('25')
  await page.getByRole('checkbox', { name: 'Cámara de vídeo' }).check()
  await page.getByRole('checkbox', { name: 'Otro' }).check()
  await page.getByLabel('Otro: escribe cuál').fill('Un trípode')
  await page.getByRole('group', { name: '¿Saldrá del campus?' }).getByRole('radio', { name: 'No' }).check()
  await page.getByLabel('Día de recogida').fill('2027-03-15')
  await page.getByRole('radio', { name: 'Por la mañana' }).check()
  await page.getByLabel('Mostrador').selectOption('Biblioteca central')
  await next(page)
  await expect(heading(page)).toHaveText('Condiciones')
}

async function fillThird(page: Page) {
  await page.getByRole('checkbox', { name: 'Me hago cargo del material' }).check()
  await next(page)
  await expect(heading(page)).toHaveText('Revisar y enviar')
}

test('a form is filled in from its address to the review', async ({ page }) => {
  await page.goto('/material-audiovisual')
  await expect(page).toHaveTitle('Tus datos · Préstamo de material audiovisual · Universidad de Ejemplo')
  await expect(page.getByText('Paso 1 de 4')).toBeVisible()
  await expectAccessible(page)
  await fillFirst(page)
  await expect(page.getByText('Paso 2 de 4')).toBeVisible()
  await expectAccessible(page)
  await fillSecond(page)
  await fillThird(page)

  await expect(page.getByText('Paso 4 de 4')).toBeVisible()
  const answer = (question: string) => page.locator('dl > div').filter({ hasText: question }).locator('dd')
  await expect(answer('Nombre y apellidos')).toHaveText('Inés Robledo')
  await expect(answer('¿Qué necesitas?')).toHaveText(['Cámara de vídeo', 'Otro: Un trípode'])
  await expect(answer('¿Saldrá del campus?')).toHaveText('No')
  await expect(answer('Día de recogida')).toHaveText('15/03/2027')
  await expect(answer('¿En qué consiste?')).toHaveText('Sin responder')
  await expectAccessible(page)
})

test('something is changed from the review, and the rest is the same', async ({ page }) => {
  await page.goto('/material-audiovisual')
  await fillFirst(page)
  await fillSecond(page)
  await fillThird(page)
  await page.getByRole('link', { name: 'Cambiar «Tus datos»' }).click()
  await page.getByLabel('Nombre y apellidos').fill('Inés Robledo Sanz')
  await page.getByRole('button', { name: 'Volver a la revisión' }).click()
  await expect(page.getByText('Inés Robledo Sanz')).toBeVisible()
  await expect(page.getByText('Muestra de cortos')).toBeVisible()
})

test('to go back loses nothing, also with the button of the browser', async ({ page }) => {
  await page.goto('/material-audiovisual')
  await fillFirst(page)
  await page.getByLabel('Nombre de la actividad').fill('Muestra')
  await page.goBack()
  await expect(heading(page)).toHaveText('Tus datos')
  await expect(page.getByLabel('Nombre y apellidos')).toHaveValue('Inés Robledo')
  await expect(page.getByRole('radio', { name: 'Estudio' })).toBeChecked()
  await page.goForward()
  await expect(page.getByLabel('Nombre de la actividad')).toHaveValue('Muestra')
  await page.getByRole('link', { name: 'Anterior' }).click()
  await expect(heading(page)).toHaveText('Tus datos')
  await expect(heading(page)).toBeFocused()
})

test('a step cannot be skipped by its address', async ({ page }) => {
  await page.goto('/material-audiovisual?step=4')
  await expect(heading(page)).toHaveText('Tus datos')
  await expect(page).toHaveURL('/material-audiovisual?step=1')
})

test('an error is said when leaving the question, and it goes when it is corrected', async ({ page }) => {
  await page.goto('/material-audiovisual')
  await fillFirst(page)
  const people = page.getByLabel('¿Cuántas personas participan?')
  await people.fill('250')
  await expect(page.getByText('El máximo es 200.')).toHaveCount(0)
  await people.press('Tab')
  await expect(people).toHaveAccessibleDescription(/El máximo es 200\./)
  await expect(page.getByRole('status').filter({ hasText: 'El máximo es 200.' })).toHaveCount(1)
  await expectAccessible(page)
  await people.fill('25')
  await expect(people).not.toHaveAccessibleDescription(/máximo/)
  await people.fill('25 o 30')
  await people.blur()
  await expect(people).toHaveAccessibleDescription(/Escribe un número\./)
})

test('the error of one question does not make the click in the next one be lost', async ({ page }) => {
  await page.goto('/material-audiovisual')
  await fillFirst(page)
  await page.getByLabel('¿Cuántas personas participan?').fill('250')
  await page.getByRole('checkbox', { name: 'Cámara de vídeo' }).check()
  await expect(page.getByText('El máximo es 200.').first()).toBeVisible()
  await page.getByLabel('Correo de quien lo recoge').fill('ines@')
  await next(page)
  await expect(page.getByRole('group', { name: /Hay \d respuestas que corregir/ })).toBeFocused()
})

test('to go through a question without answering it says nothing yet', async ({ page }) => {
  await page.goto('/material-audiovisual')
  await page.getByLabel('Nombre y apellidos').focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.getByText('Falta responder')).toHaveCount(0)
})

test('with something wrong it does not go on, and a summary leads to each question', async ({ page }) => {
  await page.goto('/material-audiovisual')
  await page.getByLabel('Nombre y apellidos').fill('Inés Robledo')
  await next(page)
  const summary = page.getByRole('group', { name: 'Hay 2 respuestas que corregir' })
  await expect(summary).toBeFocused()
  await expect(summary.getByRole('link')).toHaveText(['Correo', '¿Qué haces en la universidad?'])
  await expect(page).toHaveURL('/material-audiovisual')
  await expectAccessible(page)
  await summary.getByRole('link', { name: '¿Qué haces en la universidad?' }).click()
  await expect(page.getByRole('radio', { name: 'Estudio' })).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByRole('group', { name: 'Hay una respuesta que corregir' })).toBeVisible()
  // The second time it also says it.
  await next(page)
  await expect(page.getByRole('group', { name: 'Hay una respuesta que corregir' })).toBeFocused()
})

test('«other» without saying which one leads to the field where it is written', async ({ page }) => {
  await page.goto('/encuesta-comedor')
  await page.getByRole('radio', { name: 'Uno o dos' }).check()
  await page.getByRole('checkbox', { name: 'Otra cosa' }).check()
  await page.getByRole('button', { name: 'Enviar' }).click()
  await page.getByRole('link', { name: '¿Qué cambiarías primero?' }).click()
  const which = page.getByLabel('Otra cosa: escribe cuál')
  await expect(which).toBeFocused()
  await expect(which).toHaveAccessibleDescription(/Escribe cuál\./)
  await expectAccessible(page)
  await which.fill('La música')
  await expect(which).toHaveAccessibleDescription('')
})

test('what is written is there after closing, also half done, and it can be erased', async ({
  page,
  context,
}) => {
  await page.goto('/material-audiovisual')
  await page.getByLabel('Correo').fill('ines@')
  await expect(page.getByText(/Guardado en este navegador a las? /)).toBeVisible()
  await page.close()

  const later = await context.newPage()
  await later.goto('/material-audiovisual')
  await expect(later.getByLabel('Correo')).toHaveValue('ines@')
  later.once('dialog', (dialog) => void dialog.dismiss())
  await later.getByRole('button', { name: 'Borrar lo que he escrito' }).click()
  await expect(later.getByLabel('Correo')).toHaveValue('ines@')
  later.once('dialog', (dialog) => void dialog.accept())
  await later.getByRole('button', { name: 'Borrar lo que he escrito' }).click()
  await expect(later.getByLabel('Correo')).toHaveValue('')
  expect(await later.evaluate(() => localStorage.length)).toBe(0)
})

test('a browser that saves nothing can fill in the form, and it is said', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('denied')
    }
  })
  await page.goto('/material-audiovisual')
  await fillFirst(page)
  await expect(page.getByText('Sin guardar.')).toBeVisible()
  await expect(page.getByText(/Guardado en/)).toHaveCount(0)
})

test('nothing of what is written leaves the browser before sending it', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (request) => void sent.push(`${request.url()} ${request.postData() ?? ''}`))
  await page.goto('/material-audiovisual')
  await fillFirst(page)
  await fillSecond(page)
  expect(sent.join('\n')).not.toMatch(/In%C3%A9s|Inés|ines@|Muestra/)
})

test('an answer that is not needed can be taken away', async ({ page }) => {
  await page.goto('/carrera-popular')
  await page.getByLabel('Nombre y apellidos').fill('Inés Robledo')
  await page.getByLabel('Fecha de nacimiento').fill('2015-01-01')
  await page.getByLabel('Correo').fill('ines@example.org')
  await next(page)
  // The message that the form has written.
  await expect(page.getByLabel('Fecha de nacimiento')).toHaveAccessibleDescription(/hay que tener 16 años\./)
  await page.getByLabel('Fecha de nacimiento').fill('2001-01-01')
  await next(page)
  const first = page.getByRole('group', { name: '¿Es tu primera carrera?' })
  await first.getByRole('radio', { name: 'Sí' }).check()
  await page.getByRole('button', { name: 'Desmarcar' }).click()
  await expect(first.getByRole('radio', { name: 'Sí' })).not.toBeChecked()
})

test('the whole form, only with the keyboard', async ({ page }) => {
  const press = async (...keys: string[]) => {
    for (const key of keys) await page.keyboard.press(key)
  }
  const type = (text: string) => page.keyboard.type(text)
  const tabTo = async (name: string | RegExp) => {
    for (let presses = 0; presses < 40; presses++) {
      await press('Tab')
      // Not `:focus`: the button of the calendar, that is of the browser, does not have it.
      const labels = await page.evaluate(() => {
        const focused = document.activeElement as HTMLInputElement
        return [focused, ...(focused.labels ?? [])].map(({ textContent }) => textContent ?? '')
      })
      if (labels.some((label) => (typeof name === 'string' ? label.includes(name) : name.test(label)))) return
    }
    throw new Error(`The keyboard does not reach ${String(name)}`)
  }

  await page.goto('/material-audiovisual')
  await expect(heading(page)).toHaveText('Tus datos')
  await tabTo('Nombre y apellidos')
  await type('Inés Robledo')
  await tabTo('Correo')
  await type('ines@example.org')
  await tabTo('Estudio')
  await press('Space')
  await tabTo('Siguiente')
  await press('Enter')

  await expect(heading(page)).toHaveText('El préstamo')
  await expect(heading(page)).toBeFocused()
  await tabTo('Nombre de la actividad')
  await type('Muestra de cortos')
  await tabTo('¿Cuántas personas')
  await type('25')
  await tabTo('Micrófono')
  await press('Space')
  await tabTo(/^Sí/)
  await press('ArrowRight')
  await tabTo('Día de recogida')
  await type('15032027')
  await tabTo('Por la mañana')
  await press('Space')
  await tabTo('Mostrador')
  await type('Biblioteca c')
  await tabTo('Siguiente')
  await press('Enter')

  await expect(heading(page)).toBeFocused()
  await expect(heading(page)).toHaveText('Condiciones')
  await tabTo('Me hago cargo')
  await press('Space')
  await tabTo('Siguiente')
  await press('Enter')
  await expect(heading(page)).toHaveText('Revisar y enviar')
  await expect(heading(page)).toBeFocused()
  await expect(page.getByText('15/03/2027')).toBeVisible()
  await tabTo('Enviar')
  await press('Enter')
  await expect(heading(page)).toHaveText('Hemos recibido tu respuesta')
})

test('an old address leads to the form, which says who it is for and who answers for it', async ({
  page,
}) => {
  // None of the examples has had another one.
  await page.route(/\/api\/forms\/(comedor|encuesta-comedor)$/, async (route) => {
    const address = route
      .request()
      .url()
      .replace(/[^/]+$/, 'encuesta-comedor')
    const response = await route.fetch({ url: address })
    const published = await response.json()
    Object.assign(published.form, { audience: 'Quien come en el campus', contact: 'comedor@example.org' })
    await route.fulfill({ response, json: published })
  })
  await page.goto('/comedor')
  await expect(page).toHaveURL('/encuesta-comedor')
  await expect(page.getByText('Quien come en el campus')).toBeVisible()
  await expect(page.getByRole('link', { name: 'comedor@example.org' })).toHaveAttribute(
    'href',
    'mailto:comedor@example.org',
  )
  await expectAccessible(page)
})
