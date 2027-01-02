import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { emailTo } from './mailbox.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAsMarcos } from './settings.ts'
import { openAs } from './sign-in.ts'
import { download, upload, writeRows } from './spreadsheet.ts'

// A form that nobody answers: who manages it writes one for each person, and each one reads only its own.

const certificates = (): Form => {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    { id: 'name', type: 'text', label: 'Nombre', required: true },
    { id: 'hours', type: 'number', label: 'Horas', unit: 'h', max: 100 },
  ]
  return {
    ...form,
    contact: 'cursos@example.org',
    letters: [{ id: 'certificate', title: 'Certificado', text: '{name} ha hecho el curso, de {hours}.' }],
  }
}

/** One of Inés, that is published and that nobody answers. */
async function open(page: Page, form = certificates()) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const headers = origin(page)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers,
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  await page.goto(`/manage/${slug}/settings`)
  await page.getByRole('radio', { name: /^Nadie: lo rellena la unidad/ }).click()
  await expect(page.getByRole('link', { name: 'Añadir desde una hoja de cálculo' })).toBeVisible()
  return slug
}
const result = (page: Page) => page.getByRole('region', { name: /nuevas?|cambian?|No hay nada|^Hay/ })

test('each person reads what has been written for it in the spreadsheet', async ({ browser, page }) => {
  const form = certificates()
  const slug = await open(page, form)
  // Nothing of what is decided of who answers has an effect.
  await expect(page.getByRole('region', { name: 'Cuándo' })).toHaveCount(0)
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Añadir desde una hoja de cálculo' }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Añadir desde una hoja de cálculo')
  await expectAccessible(page, 'main')

  const file = await download(page)
  await upload(
    page,
    writeRows(file, [
      { Correo: 'marcos@example.org', Nombre: 'Marcos Vidal', 'Horas (h)': 400 },
      { Nombre: 'Eva' },
    ]),
  )
  await expect(result(page).getByRole('heading')).toHaveText('Hay 2 cosas por corregir')
  await expect(result(page).getByRole('definition')).toHaveText([
    'El máximo es 100\u00a0h.',
    'Falta el correo de la persona.',
  ])

  const email = `${crypto.randomUUID().slice(0, 8)}@example.org`
  await upload(
    page,
    writeRows(file, [
      { Correo: 'Marcos@example.org', Nombre: 'Marcos Vidal', 'Horas (h)': 20 },
      { Correo: email, Nombre: 'Eva Ruiz', 'Horas (h)': 15 },
    ]),
  )
  await expect(result(page).getByRole('heading')).toBeFocused()
  await expect(result(page).getByRole('heading')).toHaveText('2 nuevas')
  await expect(result(page)).toContainText(/(?:Una persona no ha|2 personas no han) entrado nunca aquí/)
  await expect(result(page).getByRole('listitem').first()).toContainText('20\u00a0h')
  await expectAccessible(page, 'main')
  await expect(result(page).getByRole('checkbox', { name: 'Avisar por correo' })).toBeChecked()
  await result(page).getByRole('button', { name: 'Añadir 2 y avisar' }).click()
  await expect(page).toHaveURL(new RegExp(`/manage/${slug}$`))
  await expect(page.getByText('Guardadas 2 respuestas. Los avisos ya están saliendo.')).toBeVisible()
  await expectAccessible(page, 'main')

  await page.getByRole('row').filter({ hasText: 'Eva Ruiz' }).getByRole('link').click()
  await expect(page.getByText(`Para ${email} · todavía no ha entrado nunca con ese correo`)).toBeVisible()

  // Who has no account reads it with the link that it receives.
  const { Text } = await emailTo(email, `Hay algo para ti: ${form.title}`)
  expect(Text).not.toContain('Eva')
  const eva = await (await browser.newContext()).newPage()
  await eva.goto(/\/reply\/[\w-]+/.exec(Text)![0])
  await expect(
    eva.getByText('Este enlace es sólo tuyo: quien lo tenga puede leer lo que pone.'),
  ).toBeVisible()
  await expect(eva.getByText('Eva Ruiz')).toBeVisible()
  await expectAccessible(eva)
  await eva.close()
  await expect(async () => {
    await page.reload()
    await expect(page.getByText('Se le avisó por correo: ')).toBeVisible({ timeout: 2000 })
  }).toPass()

  const other = await openAsMarcos(browser, slug)
  await expect(other.getByRole('heading', { name: 'Hay algo para ti' })).toBeVisible()
  await expectAccessible(other)
  await other.getByRole('link', { name: 'Leerlo' }).click()
  await expect(other.getByText('Lo han rellenado para ti.')).toBeVisible()
  await expect(other.getByText('Eva')).toHaveCount(0)
  await expectAccessible(other)
  const number = await other.locator('.submission-head__number').textContent()
  await other.goto(`/sent/${number}/letters/certificate`)
  await expect(other.getByText('Marcos Vidal ha hecho el curso, de 20\u00a0h.')).toBeVisible()
  await expect(other.locator('.letter__foot')).toContainText('entregado el')
  await other.goto('/sent')
  await expect(other.getByRole('row').filter({ hasText: number! })).toContainText('Recibido')
  await expectAccessible(other)
  await other.close()
})

test('one that is already there is changed with its number, and the same sheet twice changes nothing', async ({
  page,
}) => {
  const slug = await open(page)
  await page.goto(`/manage/${slug}/deliver`)
  const rows = [{ Correo: 'marcos@example.org', Nombre: 'Marcos', 'Horas (h)': 20 }]
  const file = writeRows(await download(page), rows)
  await upload(page, file)
  await result(page).getByText('Avisar por correo').click()
  await result(page).getByRole('button', { name: 'Añadir 1', exact: true }).click()
  await expect(page.getByText('Guardada 1 respuesta. Su persona ya la puede leer.')).toBeVisible()

  await page.locator('summary', { hasText: 'Añadir' }).click()
  await page.getByRole('link', { name: 'Desde una hoja de cálculo' }).click()
  await upload(page, file)
  await expect(result(page).getByRole('heading')).toHaveText('No hay nada nuevo')
  const { submissions } = (await (
    await page.request.get(`/api/manage/forms/${slug}/submissions`)
  ).json()) as { submissions: { number: string }[] }
  const [{ number }] = submissions as [{ number: string }]
  await upload(
    page,
    writeRows(file, [
      { Número: number, Correo: 'marcos@example.org', Nombre: 'Marcos Vidal', 'Horas (h)': 20 },
    ]),
  )
  await expect(result(page).getByRole('heading')).toHaveText('1 cambia')
  await expect(result(page).getByRole('listitem')).toContainText('Marcos Vidal antes Marcos')
  await result(page).getByRole('button', { name: 'Cambiar 1' }).click()
  await expect(page.getByRole('row').filter({ hasText: number })).toContainText('Marcos Vidal')
})

test('who has nothing knows with which account it has come, and who has none has to sign in', async ({
  browser,
  page,
}) => {
  const slug = await open(page)
  await page.goto(`/${slug}`)
  await expect(page.getByRole('heading', { name: 'Todavía no hay nada para ti' })).toBeVisible()
  await expect(page.getByText('Has entrado como ines@example.org.')).toBeVisible()
  await expectAccessible(page)
  const nobody = await (await browser.newContext()).newPage()
  await nobody.goto(`/${slug}`)
  await expect(nobody.getByRole('heading', { name: 'Entra con tu cuenta para leer lo tuyo' })).toBeVisible()
  await expectAccessible(nobody)
  // Nobody signs in inside another web.
  await nobody.goto(`/embed/${slug}`)
  await expect(nobody.getByRole('heading', { name: 'Entra con tu cuenta para leer lo tuyo' })).toBeVisible()
  const apart = nobody.getByRole('main').getByRole('link')
  await expect(apart).toHaveCount(1)
  await expect(apart).toHaveAttribute('href', `/${slug}`)
  await expect(apart).toHaveAttribute('target', '_blank')
  await expectAccessible(nobody)
  await nobody.close()

  // It can be shared, but not to be answered.
  await page.goto(`/manage/${slug}/share`)
  await expect(page.getByText('Nadie lo responde.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Invitar por correo' })).toHaveCount(0)
  await expectAccessible(page, 'main')
  await page.goto(`/manage/${slug}/publish`)
  await expect(page.getByText('Nadie lo responde: lo rellena la unidad')).toBeVisible()
  await expectAccessible(page, 'main')
})

test('who could not be told is said over the table, and how many can be in a day', async ({ page }) => {
  const slug = await open(page)
  await page.goto(`/manage/${slug}/deliver`)
  const file = writeRows(await download(page), [{ Correo: 'nobody@example.org', Nombre: 'Nadie' }])
  // Nobody can be told today.
  await page.route('**/deliveries', async (route) => {
    const response = await route.fetch()
    return route.fulfill({ response, json: { ...(await response.json()), left: 0 } })
  })
  await upload(page, file)
  const tell = result(page).getByRole('checkbox', { name: 'Avisar por correo' })
  await expect(tell).not.toBeChecked()
  await expect(result(page).getByText('Hoy ya no puedes avisar a nadie más.')).toBeVisible()
  await expectAccessible(page, 'main')
  await result(page).getByRole('button', { name: 'Añadir 1', exact: true }).click()
  await expect(page.getByText('Guardada 1 respuesta. Su persona ya la puede leer.')).toBeVisible()

  // Its server of email does not want it.
  await page.route('**/submissions', async (route) => {
    const response = await route.fetch()
    const table = await response.json()
    const first = [{ number: table.submissions[0].number, email: 'nobody@example.org', failure: 'unknown' }]
    return route.fulfill({ response, json: { ...table, unreached: { total: 1, first } } })
  })
  await page.reload()
  await expect(page.getByText('No se ha podido avisar por correo a una persona:')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'nobody@example.org' })).toContainText(
    'Esa dirección no existe',
  )
  await expect(page.getByRole('button', { name: 'Volver a intentarlo' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Descartar' })).toBeVisible()
  await expectAccessible(page, 'main')
  await page.getByRole('link', { name: 'nobody@example.org' }).click()
  await expect(page.getByText('Para nobody@example.org')).toBeVisible()
})

test('somebody is added by hand, and its address is corrected until it comes', async ({ browser, page }) => {
  const form = certificates()
  const slug = await open(page, form)
  await page.goto(`/manage/${slug}`)
  await page.getByRole('link', { name: 'Añadir a una persona' }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Añadir a una persona')
  await expectAccessible(page, 'main')
  const email = page.getByRole('textbox', { name: 'Correo' })
  const name = page.getByRole('textbox', { name: 'Nombre' })
  await email.fill('eva@')
  await page.getByRole('button', { name: 'Añadir y avisar' }).click()
  await expect(email).toBeFocused()
  await expect(page.locator('.question--error')).toHaveCount(2)
  await expectAccessible(page, 'main')

  const first = `${crypto.randomUUID().slice(0, 8)}@example.org`
  await email.fill(first)
  await name.fill('Marcos')
  await page.getByText('Avisar por correo').click()
  await page.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(
    page.getByRole('group', { name: /^Añadida .{9}\. Su persona ya la puede leer\.$/ }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Añadir otra' })).toBeVisible()

  await page.getByRole('row').filter({ hasText: 'Marcos' }).getByRole('link').click()
  await page.getByRole('link', { name: 'Cambiar' }).click()
  await expect(email).toHaveValue(first)
  // To leave without having changed anything asks for nothing.
  await page.getByRole('link', { name: 'Cancelar' }).click()
  await page.getByRole('link', { name: 'Cambiar' }).click()
  await name.fill('Marcos Vidal')
  await page.getByRole('link', { name: 'Cancelar' }).click()
  const leaving = page.getByRole('alertdialog', { name: '¿Salir sin guardar?' })
  await expectAccessible(page)
  await leaving.getByRole('button', { name: 'Cancelar' }).click()
  // Nothing can be written under it.
  await expect(leaving).toHaveCount(0)
  await email.fill('marcos@example.org')
  await page.getByRole('button', { name: 'Guardar y avisar' }).click()
  await expect(page.getByText('Guardado. El aviso ya está saliendo.')).toBeVisible()
  await expect(page.getByText('Marcos Vidal').first()).toBeVisible()
  await expectAccessible(page, 'main')
  await emailTo('marcos@example.org', `Hay algo para ti: ${form.title}`)

  // Since it is of somebody, it is not given to another one.
  const other = await openAsMarcos(browser, slug)
  await expect(other.getByRole('link', { name: 'Leerlo' })).toBeVisible()
  await other.close()
  await page.getByRole('link', { name: 'Cambiar' }).click()
  await expect(page.getByText('Esa persona ya ha entrado y lo puede leer.')).toBeVisible()
  await expect(email).toHaveCount(0)
  await expectAccessible(page, 'main')
})

test('who was not told is told later, all at once or one of them again', async ({ page }) => {
  const form = certificates()
  const slug = await open(page, form)
  await page.goto(`/manage/${slug}/deliver`)
  const people = [1, 2].map((place) => `${crypto.randomUUID().slice(0, 8)}-${place}@example.org`)
  const rows = people.map((Correo, place) => ({ Correo, Nombre: `Persona ${place + 1}` }))
  await upload(page, writeRows(await download(page), rows))
  await result(page).getByText('Avisar por correo').click()
  await result(page).getByRole('button', { name: 'Añadir 2', exact: true }).click()
  await page.getByRole('button', { name: 'Enviar 2 avisos' }).click()
  const asking = page.getByRole('alertdialog')
  await expect(asking).toHaveAccessibleName('¿Enviar los 2 avisos que faltan?')
  await expectAccessible(page)
  await asking.getByRole('button', { name: 'Enviar 2 avisos' }).click()
  await expect(page.getByText('Los avisos ya están saliendo.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enviar 2 avisos' })).toHaveCount(0)
  const first = await emailTo(people[0]!, form.title)

  await page.getByRole('row').filter({ hasText: 'Persona 1' }).getByRole('link').click()
  await expect(page.getByRole('button', { name: 'Eliminar' })).toBeVisible()
  await expect(async () => {
    await page.reload()
    await expect(page.getByText('Se le avisó por correo: ')).toBeVisible({ timeout: 2000 })
  }).toPass()
  await expectAccessible(page, 'main')
  await page.getByRole('button', { name: 'Volver a avisar' }).click()
  await expect(page.getByText('El aviso por correo está saliendo.')).toBeVisible()
  await expect(page.getByText('El aviso por correo está saliendo.')).toBeFocused()
  const again = await emailTo(people[0]!, form.title, first.ID)
  expect(again.Text).toBe(first.Text)
})
