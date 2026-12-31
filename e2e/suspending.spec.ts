import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { openInAnotherWeb } from './another-web.ts'
import { emailTo } from './mailbox.ts'
import { origin } from './new-form.ts'
import { publish, somebody, tell } from './reported.ts'
import { openAs } from './sign-in.ts'

const row = (page: Page, title: string) => page.getByRole('row').filter({ hasText: title })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const heading = (page: Page, name: string) => page.getByRole('heading', { name })
/** What is said under the bar of the form. */
const strip = (page: Page) => page.locator('.strip--form')

async function answer(page: Page, slug: string) {
  await page.goto(`/${slug}`)
  await page.getByLabel('Contraseña actual').fill('Una de mentira')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(heading(page, 'Hemos recibido tu respuesta')).toBeVisible()
}

test('a form is suspended while it is reviewed, and opened again as it was', async ({ page, browser }) => {
  const { slug, title } = await publish(page)
  const visitor = await somebody(browser)
  await answer(visitor, slug)
  await visitor.goto(`/${slug}`)
  await visitor.getByLabel('Contraseña actual').fill('Otra de mentira')
  await tell(page, slug, {})

  const lorena = await somebody(browser)
  await openAs(lorena, 'lorena', `/reports/${slug}`)
  await button(lorena, 'Suspender').click()
  const dialog = lorena.getByRole('alertdialog', { name: '¿Suspender este formulario?' })
  await expect(dialog).toContainText('A Inés Robledo le llegará un correo.')
  // Somebody has said that it asks for passwords.
  await expect(dialog.getByRole('checkbox', { name: 'Que Inés Robledo no vea las respuestas' })).toBeChecked()
  await expect(dialog.getByRole('checkbox')).toBeFocused()
  await dialog.getByLabel('Qué decirle').fill('Quita la pregunta de la contraseña')
  await expectAccessible(lorena)
  await dialog.getByRole('button', { name: 'Suspender' }).click()
  await expect(lorena.getByText('El formulario está suspendido. Hemos escrito a Inés Robledo.')).toBeVisible()
  await expect(lorena.getByRole('region', { name: 'Qué hacer' })).toContainText(
    /Desde hoy a las? .*, por Lorena Pastor\. Inés Robledo no puede ver las respuestas\./,
  )
  await expect(lorena.getByText('Lorena Pastor lo suspendió: «Quita la pregunta')).toBeVisible()
  await expectAccessible(lorena)

  // Who was answering it does not lose what it had written.
  await visitor.getByRole('button', { name: 'Enviar' }).click()
  await expect(visitor.getByRole('alert')).toContainText('Se está revisando este formulario')
  await visitor.reload()
  await expect(heading(visitor, 'Ahora no se puede responder')).toBeVisible()
  await expect(visitor.getByRole('main')).toContainText('no quiere decir que tenga nada malo')
  await expect(visitor.getByRole('link', { name: 'formularios@example.org' })).toBeVisible()
  await expect(visitor.getByRole('link', { name: '¿Parece un engaño?' })).toBeHidden()
  await expect(visitor.getByText('Contraseña')).toBeHidden()
  await expectAccessible(visitor)

  // Its owner knows it in all its pages, and by email.
  const { Text: written } = await emailTo('ines@example.org', `Hemos suspendido «${title}»`)
  expect(written).toContain('Quita la pregunta de la contraseña')
  await page.goto(`/manage/${slug}`)
  await expect(strip(page)).toContainText(/Está suspendido desde hoy a las? /)
  await expect(strip(page)).toContainText('Te dicen: «Quita la pregunta de la contraseña».')
  await expect(strip(page)).not.toContainText('sigue aquí')
  await expect(heading(page, 'Ahora no puedes ver las respuestas')).toBeVisible()
  await expectAccessible(page)
  for (const part of ['results', 'present']) {
    await page.goto(`/manage/${slug}/${part}`)
    await expect(heading(page, 'Ahora no puedes ver las respuestas')).toBeVisible()
  }
  await page.goto(`/manage/${slug}/settings`)
  await expect(page.getByText('Cuando lo vuelvan a abrir, estará como lo tenías.')).toBeVisible()
  await expect(page.getByText('Mientras está suspendido no se puede eliminar')).toBeVisible()
  await expect(page.getByRole('button', { name: /Eliminar/ })).toBeHidden()
  await expectAccessible(page)
  await page.goto(`/manage/${slug}/members`)
  await expect(page.getByText('Mientras está suspendido no se puede pasar a nadie.')).toBeVisible()
  await page.goto(`/manage/${slug}/share`)
  await expect(page.getByText('Ahora no se puede invitar a nadie.')).toBeVisible()
  await expectAccessible(page)

  await button(lorena, 'Volver a abrirlo').click()
  await expect(lorena.getByText('El formulario vuelve a estar como lo tenía.')).toBeVisible()
  await expect(lorena.getByText('Lorena Pastor lo volvió a abrir')).toBeVisible()
  await emailTo('ines@example.org', `Hemos terminado de revisar «${title}»`)
  await page.goto(`/manage/${slug}`)
  await expect(strip(page)).toBeHidden()
  await expect(page.getByRole('row')).toHaveCount(2)
  await visitor.reload()
  await expect(visitor.getByLabel('Contraseña actual')).toHaveValue('Otra de mentira')
  await visitor.getByRole('button', { name: 'Enviar' }).click()
  await expect(heading(visitor, 'Hemos recibido tu respuesta')).toBeVisible()
})

test('a form is left closed, and it is said why', async ({ page, browser, isMobile }) => {
  const { slug, title } = await publish(page)
  await answer(await somebody(browser), slug)
  await tell(page, slug, { reasons: ['impostor'] })
  const lorena = await somebody(browser)
  await openAs(lorena, 'lorena', `/reports/${slug}`)
  await button(lorena, 'Suspender').click()
  // Nobody has said that it asks for passwords.
  await expect(lorena.getByRole('checkbox')).not.toBeChecked()
  await lorena.getByRole('alertdialog').getByRole('button', { name: 'Suspender' }).click()
  await expect(lorena.getByText('Inés Robledo puede ver las respuestas.')).toBeVisible()
  await page.goto(`/manage/${slug}`)
  await expect(strip(page)).toContainText('La respuesta que hay sigue aquí.')
  await expect(page.getByRole('row')).toHaveCount(2)
  await page.getByRole('row').last().getByRole('link').first().click()
  await expect(page.getByText('Una de mentira')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Eliminar' })).toBeHidden()

  await button(lorena, 'Dejarlo cerrado').click()
  const dialog = lorena.getByRole('alertdialog', { name: '¿Dejarlo cerrado?' })
  await dialog.getByRole('button', { name: 'Dejarlo cerrado' }).click()
  await expect(dialog.getByLabel('Por qué')).toBeFocused()
  await expect(dialog.getByLabel('Por qué')).toHaveAccessibleDescription(/Escribe por qué/)
  await expectAccessible(lorena)
  await dialog.getByLabel('Por qué').fill('No es del Servicio de Informática.')
  await dialog.getByRole('button', { name: 'Dejarlo cerrado' }).click()
  await expect(lorena.getByText('El formulario está cerrado. Hemos escrito a Inés Robledo.')).toBeVisible()
  await expect(lorena.getByText('Inés Robledo no puede abrirlo.')).toBeVisible()
  await lorena.goto('/reports')
  await expect(row(lorena, title)).toHaveCount(0)
  if (isMobile) await lorena.getByRole('combobox', { name: 'Qué denuncias ver' }).selectOption('closed')
  else await lorena.getByRole('link', { name: 'Cerrados' }).click()
  await expect(row(lorena, title)).toContainText('Cerrado')
  await expectAccessible(lorena)

  const visitor = await somebody(browser)
  await visitor.goto(`/${slug}`)
  await expect(heading(visitor, 'Este formulario se ha cerrado')).toBeVisible()
  await expectAccessible(visitor)
  await page.goto(`/manage/${slug}/settings`)
  await expect(strip(page)).toContainText(/La universidad lo ha cerrado hoy a las? /)
  await expect(strip(page)).toContainText('Te dicen: «No es del Servicio de Informática.»')
  await expect(page.getByText('Lo ha cerrado la universidad.')).toBeVisible()
  await expect(page.getByLabel('Se abre')).toBeHidden()
  // What it has received can be seen, so there is nothing to hold.
  await expect(button(page, 'Eliminar el formulario')).toBeVisible()
  await expectAccessible(page)
})

test('inside another web, and in its public results, it is not seen either', async ({ page, browser }) => {
  const { slug } = await publish(page)
  await tell(page, slug, {})
  const lorena = await somebody(browser)
  await openAs(lorena, 'lorena', `/reports/${slug}`)
  await expect(button(lorena, 'No tiene nada malo')).toBeVisible()
  await lorena.request.put(`/api/reports/${slug}`, {
    data: { status: 'suspended', from: 'pending' },
    headers: origin(lorena),
  })
  // Somebody else has already done it.
  await button(lorena, 'No tiene nada malo').click()
  await expect(lorena.getByText('Algo ha cambiado mientras lo mirabas')).toBeVisible()
  await expect(button(lorena, 'Volver a abrirlo')).toBeVisible()

  const { frame } = await openInAnotherWeb(
    page,
    `<iframe src="${new URL(`/embed/${slug}`, page.url())}" title="Formulario" width="600" height="700"></iframe>`,
  )
  await expect(frame.getByRole('heading', { name: 'Ahora no se puede responder' })).toBeVisible()
  await expect(frame.getByRole('link', { name: '¿Parece un engaño?' })).toBeHidden()
  const visitor = await somebody(browser)
  await visitor.goto(`/${slug}/results`)
  await expect(heading(visitor, 'Esta página no existe')).toBeVisible()
})
