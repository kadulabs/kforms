import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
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
  const slug = await open(page)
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
  await result(page).getByRole('button', { name: 'Añadir 2' }).click()
  await expect(page).toHaveURL(new RegExp(`/manage/${slug}$`))
  await expect(page.getByText('Guardadas 2 respuestas.')).toBeVisible()
  await expectAccessible(page, 'main')

  await page.getByRole('row').filter({ hasText: 'Eva Ruiz' }).getByRole('link').click()
  await expect(page.getByText(`Para ${email} · todavía no ha entrado nunca con ese correo`)).toBeVisible()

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
  await result(page).getByRole('button', { name: 'Añadir 1' }).click()
  await expect(page.getByText('Guardada 1 respuesta.')).toBeVisible()

  await page.getByRole('link', { name: 'Añadir desde una hoja de cálculo' }).click()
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
