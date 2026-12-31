import { type Browser, expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { openInAnotherWeb } from './another-web.ts'
import { emailTo } from './mailbox.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

/** A form that Inés has published, with a question that it should not have. */
async function publish(page: Page) {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('text'), label: 'Contraseña actual', required: true },
    { ...newQuestion('text'), label: 'Teléfono' },
  ]
  await openAs(page, 'ines', '/manage')
  await expect(page.getByRole('heading', { name: 'Mis formularios' })).toBeVisible()
  const slug = await createForm(page, form)
  await page.request.post(`/api/manage/forms/${slug}/versions`, {
    data: { revision: 1 },
    headers: origin(page),
  })
  return { slug, title: form.title }
}
/** Somebody who has not signed in, in its own browser. */
const somebody = async (browser: Browser) => await (await browser.newContext()).newPage()
const tell = async (page: Page, slug: string, report: object) =>
  await page.request.post(`/api/forms/${slug}/reports`, {
    data: { key: crypto.randomUUID(), reasons: ['passwords'], ...report },
  })
const reason = (page: Page, name: string) => page.getByRole('checkbox', { name })
const row = (page: Page, title: string) => page.getByRole('row').filter({ hasText: title })

test('somebody tells that a form looks like a trick', async ({ page, browser }) => {
  const { slug, title } = await publish(page)
  const visitor = await somebody(browser)
  await visitor.goto(`/${slug}`)
  await visitor.getByLabel('Teléfono').fill('600 000 000')
  await expect(visitor.getByRole('contentinfo')).toContainText('No escribas contraseñas en un formulario.')
  await expectAccessible(visitor)
  await visitor.getByRole('link', { name: '¿Parece un engaño?' }).click()
  await expect(visitor.getByRole('heading', { name: 'Avisar de este formulario' })).toBeFocused()
  await expect(visitor).toHaveTitle(/Avisar de este formulario/)

  // What has to be corrected is said beside it, and the first one is where it continues.
  await visitor.getByRole('button', { name: 'Avisar' }).click()
  await expect(reason(visitor, 'Pide contraseñas')).toBeFocused()
  await expect(visitor.getByRole('group', { name: '¿Qué te parece raro?' })).toHaveAccessibleDescription(
    /Marca al menos una/,
  )
  await reason(visitor, 'Otra cosa').check()
  await visitor.getByLabel('Tu correo').fill('lucia')
  await visitor.getByRole('button', { name: 'Avisar' }).click()
  await expect(visitor.getByLabel('Cuéntanos más')).toBeFocused()
  await expect(visitor.getByLabel('Cuéntanos más')).toHaveAccessibleDescription(/Cuéntanos qué es/)
  await expect(visitor.getByLabel('Tu correo')).toHaveAttribute('aria-invalid', 'true')
  await expectAccessible(visitor)

  // What it had written in the form is still there.
  await visitor.getByRole('link', { name: 'Cancelar' }).click()
  await expect(visitor.getByLabel('Teléfono')).toHaveValue('600 000 000')
  await visitor.getByRole('link', { name: '¿Parece un engaño?' }).click()
  await reason(visitor, 'Pide contraseñas').check()
  await visitor.getByLabel('Cuéntanos más').fill('Me ha llegado por correo.')
  await visitor.getByRole('button', { name: 'Avisar' }).click()
  await expect(visitor.getByRole('heading', { name: 'Gracias por avisar' })).toBeFocused()
  await expect(visitor.getByRole('link', { name: 'formularios@example.org' })).toBeVisible()
  await expectAccessible(visitor)

  // Of the same form and the same day, only what it tells last.
  await visitor.goto(`/${slug}/report`)
  await reason(visitor, 'Se hace pasar').check()
  await visitor.getByRole('button', { name: 'Avisar' }).click()
  await expect(visitor.getByRole('heading', { name: 'Gracias por avisar' })).toBeVisible()
  await expect(visitor.getByRole('link', { name: 'formularios@example.org' })).toBeHidden()

  const { Text: text } = await emailTo('lorena@example.org', `Han avisado de «${title}»`)
  expect(text).toContain(`/reports/${slug}`)
  expect(text).not.toContain('Me ha llegado por correo')

  const lorena = await somebody(browser)
  await openAs(lorena, 'lorena', `/reports/${slug}`)
  const told = lorena.getByRole('region', { name: 'Qué dicen' })
  await expect(told.getByRole('listitem')).toHaveCount(1)
  await expect(told).toContainText('Se hace pasar por otra persona o por un servicio')
  await expect(told).not.toContainText('Me ha llegado por correo')
})

test('in the language of who reads it, and not in a trial', async ({ page, browser }) => {
  const { slug } = await publish(page)
  const visitor = await (await browser.newContext({ locale: 'en-GB' })).newPage()
  await visitor.goto(`/${slug}`)
  // It is only written in Spanish: so is all the rest.
  await expect(visitor.getByRole('link', { name: '¿Parece un engaño?' })).toBeVisible()
  await page.goto(`/manage/${slug}/preview/form`)
  await expect(page.getByLabel('Teléfono')).toBeVisible()
  await expect(page.getByRole('link', { name: '¿Parece un engaño?' })).toBeHidden()
  await visitor.goto('/no-existe/report')
  await expect(visitor.getByRole('heading', { name: 'Esta página no existe' })).toBeVisible()
})

test('inside another web, it is told in another tab', async ({ page }) => {
  const { slug } = await publish(page)
  const { other, frame } = await openInAnotherWeb(
    page,
    `<iframe src="${new URL(`/embed/${slug}`, page.url())}" title="Formulario" width="600" height="700"></iframe>`,
  )
  const opened = other.waitForEvent('popup')
  await frame.getByRole('link', { name: '¿Parece un engaño?' }).click()
  await expect((await opened).getByRole('heading', { name: 'Avisar de este formulario' })).toBeVisible()
})

test('who runs the installation reviews what has been told', async ({ page, browser, isMobile }) => {
  const { slug, title } = await publish(page)
  for (const email of ['a@example.org', 'b@example.org', 'c@example.org', undefined, undefined])
    await tell(page, slug, { email })
  await tell(page, slug, { reasons: ['other'], details: 'El logotipo no es el nuestro.' })

  const lorena = await somebody(browser)
  await openAs(lorena, 'lorena', '/sent')
  await lorena.getByRole('link', { name: 'Denuncias' }).click()
  await expect(row(lorena, title)).toContainText('Pide contraseñas, claves o datos del banco')
  await expect(row(lorena, title).getByRole('cell').nth(2)).toHaveText(/^6/)
  await expectAccessible(lorena)
  await lorena.getByRole('link', { name: `Revisar «${title}»` }).click()

  // The last ones first, and the rest only if they are asked for.
  const told = lorena.getByRole('region', { name: 'Qué dicen' })
  await expect(told.getByRole('listitem')).toHaveCount(5)
  await expect(told.getByRole('listitem').first()).toContainText('El logotipo no es el nuestro.')
  await told.getByRole('button', { name: 'Ver las 6' }).click()
  await expect(told.getByRole('listitem')).toHaveCount(6)
  await expect(lorena.getByRole('region', { name: 'Qué pregunta' }).getByRole('listitem')).toHaveText([
    'Contraseña actual obligatoria',
    'Teléfono',
  ])
  const facts = lorena.getByRole('region', { name: 'El formulario', exact: true })
  await expect(facts).toContainText('Inés Robledo')
  await expect(facts).toContainText(`/${slug}`)
  await expectAccessible(lorena)

  // It can be seen as who answers it, without sending anything.
  const opened = lorena.waitForEvent('popup')
  await lorena.getByRole('link', { name: 'Ver el formulario' }).click()
  const trial = await opened
  await trial.getByLabel('Contraseña actual').fill('Una de mentira')
  await trial.getByRole('button', { name: 'Enviar' }).click()
  await expect(trial.getByRole('heading', { name: 'Hemos recibido tu respuesta' })).toBeVisible()
  await expect(trial.getByRole('link', { name: '¿Parece un engaño?' })).toBeHidden()
  await lorena.reload()
  await expect(facts).toContainText('Ninguna')

  // Another one arrives while it was reading.
  await tell(page, slug, { reasons: ['impostor'] })
  await lorena.getByRole('button', { name: 'No tiene nada malo' }).click()
  await expect(lorena.getByText('Acaba de llegar otra denuncia')).toBeVisible()
  await lorena.getByRole('button', { name: 'No tiene nada malo' }).click()
  await expect(lorena.getByText(`«${title}» sigue abierto. Está en «Sin problemas».`)).toBeVisible()
  await expect(row(lorena, title)).toHaveCount(0)
  await lorena.getByRole('button', { name: 'Deshacer' }).click()
  await expect(row(lorena, title)).toBeVisible()

  await row(lorena, title).getByRole('link').click()
  await lorena.getByRole('button', { name: 'No tiene nada malo' }).click()
  await expect(lorena.getByText(`«${title}» sigue abierto.`)).toBeVisible()
  if (isMobile) await lorena.getByRole('combobox', { name: 'Qué denuncias ver' }).selectOption('fine')
  else await lorena.getByRole('link', { name: 'Sin problemas' }).click()
  await expect(row(lorena, title)).toBeVisible()

  // Another one takes it back to the ones that have to be reviewed.
  await tell(page, slug, {})
  await lorena.goto('/reports')
  await expect(row(lorena, title)).toBeVisible()
})

test('nobody else sees what has been told', async ({ page, browser }) => {
  const { slug } = await publish(page)
  await tell(page, slug, {})
  await expect(page.getByRole('link', { name: 'Denuncias' })).toBeHidden()
  await page.goto(`/reports/${slug}`)
  await expect(page.getByRole('heading', { name: 'No puedes ver esta página' })).toBeVisible()
  await expect(page.getByText('Has entrado como ines@example.org.')).toBeVisible()
  await expectAccessible(page)
  const lorena = await somebody(browser)
  await openAs(lorena, 'lorena', '/reports/no-existe')
  await expect(lorena.getByRole('heading', { name: 'Este formulario ya no está aquí' })).toBeVisible()
  await expectAccessible(lorena)
})
