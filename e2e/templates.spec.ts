import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { templates } from '../packages/web/src/templates/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

test('a form that begins with a template', async ({ page }) => {
  const title = aTitle()
  await openAs(page, 'ines', '/manage/new')
  const all = page.getByRole('region', { name: 'Con una plantilla' })
  await expect(all.getByRole('link')).toHaveCount(templates.length)
  await expect(all.getByRole('list', { name: 'Investigación' }).getByRole('link')).toHaveText([
    'Cuestionario con consentimiento informado',
    'Escala de acuerdo',
  ])
  await expectAccessible(page)

  await all.getByRole('link', { name: 'Cuestionario con consentimiento informado' }).click()
  await expect(page).toHaveURL('/manage/new/research-consent')
  await expect(page.getByText('Plantilla de investigación. 11 preguntas, en 3 páginas.')).toBeVisible()
  await expectAccessible(page)

  const name = page.getByLabel('Título de tu formulario')
  await expect(name).toHaveValue('Cuestionario con consentimiento informado')
  await name.fill(' ')
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page.getByText('Escribe un título.')).toBeVisible()
  await name.fill(title)
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page).toHaveURL(/\/edit$/)

  // What is still between brackets is said before it is published, but it can be.
  await page.goto(page.url().replace('/edit', '/publish'))
  const toFill = page.getByRole('region', { name: 'Queda algo entre corchetes' })
  await expect(toFill.getByRole('link', { name: '[Primera frase] y 3 más' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByRole('heading', { name: 'Publicada la versión 1' })).toBeFocused()

  // What the list says of the template is not what the form says of itself.
  const slug = new URL(page.url()).pathname.split('/')[2]
  const { form } = await (await page.request.get(`/api/manage/forms/${slug}/draft`)).json()
  expect(form).toMatchObject({ title, summary: '' })
})

test('a template is tried as who answers would do it, and nothing is sent', async ({ page }) => {
  await openAs(page, 'ines', '/manage/new/activity')
  const sent: string[] = []
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(request.url())
  })
  const inside = page.frameLocator('iframe')
  await inside.getByRole('button', { name: 'Enviar' }).click()
  await expect(inside.getByLabel(/^Nombre y apellidos/)).toHaveAttribute('aria-invalid', 'true')
  await inside.getByLabel(/^Nombre y apellidos/).fill('Ana García')
  await inside.getByLabel(/^Correo/).fill('ana@example.org')
  await inside.getByRole('button', { name: 'Enviar' }).click()
  await expect(inside.getByText('K7QM-2VXD')).toBeVisible()
  await inside.getByRole('link', { name: 'Volver a empezar' }).click()
  await expect(inside.getByLabel(/^Nombre y apellidos/)).toHaveValue('')
  expect(sent).toEqual([])
})

test('the one of the certificates shows what each person will read, and nobody answers it', async ({
  page,
}) => {
  await openAs(page, 'ines', '/manage/new')
  const all = page.getByRole('region', { name: 'Con una plantilla' })
  await all.getByRole('link', { name: 'Certificado de un curso' }).click()
  await expect(
    page.getByText(/No lo responde nadie: lo rellenas tú, con 6 datos por persona\./),
  ).toBeVisible()
  const read = page.getByRole('region', { name: 'Lo que lee cada persona' })
  await expect(read.getByText(/^certifica que Ana García López ha asistido al curso/)).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
  await expectAccessible(page)

  const title = aTitle()
  await page.getByLabel('Título de tu formulario').fill(title)
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page).toHaveURL(/\/edit$/)
  const slug = new URL(page.url()).pathname.split('/')[2]!
  await page.goto(`/manage/${slug}/publish`)
  await expect(page.getByText('Nadie lo responde: lo rellena la unidad')).toBeVisible()
  // What is missing in its document is said too.
  const toFill = page.getByRole('region', { name: 'Queda algo entre corchetes' })
  await expect(toFill.getByRole('listitem').filter({ hasText: 'Documento «Certificado»' })).toContainText(
    '[Nombre y apellidos] y 5 más',
  )
  await expectAccessible(page)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByRole('heading', { name: 'Publicada la versión 1' })).toBeFocused()

  // A copy of it is not for anybody to answer either.
  await page.goto('/manage/new')
  await page.getByLabel('Qué formulario').selectOption({ label: title })
  await page.getByRole('button', { name: 'Copiar', exact: true }).click()
  await expect(page).toHaveURL(/\/edit$/)
  await page.goto(page.url().replace('/edit', '/settings'))
  await expect(page.getByLabel('Nadie: lo rellena la unidad')).toBeChecked()
})

test('a template that does not exist leads to the ones that there are', async ({ page }) => {
  await openAs(page, 'ines', '/manage/new/another')
  await expect(page).toHaveURL('/manage/new')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Crear formulario')
})

test('who may not create forms does not see the templates', async ({ page }) => {
  await openAs(page, 'marcos', '/manage/new/activity')
  await expect(page.getByRole('heading', { name: 'No puedes crear formularios' })).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
})

/** The link to copy a form of Inés, that is published. */
async function shareAsTemplate(page: Page) {
  const form: Form = { ...newForm(aTitle()), responsible: 'Servicio de aulas', contact: 'aulas@example.org' }
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'room', label: 'Aula' }]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const versions = `/api/manage/forms/${slug}/versions`
  await page.request.post(versions, { data: { revision: 1 }, headers: origin(page) })
  await page.goto(`/manage/${slug}/share`)
  const part = page.getByRole('region', { name: 'Como plantilla' })
  await part.getByRole('button', { name: 'Crear el enlace' }).click()
  const link = part.getByLabel('Enlace de la plantilla')
  await expect(link).toBeFocused()
  return { form, slug, part, address: await link.inputValue() }
}

test('to copy the form of somebody else, that shares it as a template', async ({ page }) => {
  const { form, slug, address } = await shareAsTemplate(page)
  await expectAccessible(page)

  await page.goto(address)
  await expect(page.getByText('Te la comparte Inés Robledo. Una pregunta, en una página.')).toBeVisible()
  await expectAccessible(page)
  const inside = page.frameLocator('iframe')
  await inside.getByLabel('Aula').fill('B12')
  await inside.getByRole('button', { name: 'Enviar' }).click()
  await expect(inside.getByText('K7QM-2VXD')).toBeVisible()

  const title = aTitle()
  await page.getByLabel('Título de tu formulario').fill(title)
  await page.getByRole('button', { name: 'Hacer mi copia' }).click()
  await expect(page).toHaveURL(/\/edit$/)
  const copy = new URL(page.url()).pathname.split('/')[2]
  expect(copy).not.toBe(slug)
  const { form: copied } = await (await page.request.get(`/api/manage/forms/${copy}/draft`)).json()
  expect(copied).toEqual({ ...form, title, responsible: '[Tu unidad]', contact: '[tu correo]' })
})

test('who may not create forms sees it, and is told why it cannot be copied', async ({ page, browser }) => {
  const { form, address } = await shareAsTemplate(page)
  const other = await (await browser.newContext()).newPage()
  // The link brings to the same page after signing in.
  await openAs(other, 'marcos', address)
  await expect(other).toHaveURL(address)
  await expect(other.getByRole('heading', { level: 1 })).toHaveText(form.title)
  await expect(other.getByText(/^Con tu cuenta no puedes crear formularios/)).toBeVisible()
  await expect(other.getByRole('button', { name: 'Hacer mi copia' })).toHaveCount(0)
  await expect(other.frameLocator('iframe').getByLabel('Aula')).toBeVisible()
  await expectAccessible(other)
  await other.context().close()
})

test('a link that is cancelled is never worth again', async ({ page }) => {
  const { part, slug, address } = await shareAsTemplate(page)
  await part.getByRole('button', { name: 'Anular el enlace' }).click()
  const ask = page.getByRole('alertdialog', { name: '¿Anular el enlace de la plantilla?' })
  await expect(ask.getByRole('button', { name: 'Cancelar' })).toBeFocused()
  await expectAccessible(page)
  await ask.getByRole('button', { name: 'Anular el enlace' }).click()
  await expect(ask).toHaveCount(0)
  await expect(part.getByRole('group', { name: /^El enlace ya no vale/ })).toBeFocused()
  await part.getByRole('button', { name: 'Crear el enlace' }).click()
  await expect(part.getByLabel('Enlace de la plantilla')).not.toHaveValue(address)

  await page.goto(address)
  await expect(page.getByRole('heading', { name: 'Este enlace ya no vale' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Ir a mis formularios' }).click()
  await expect(page).toHaveURL('/manage')
  await page.goto(`/manage/${slug}/share`)
  await expect(part.getByRole('button', { name: 'Anular el enlace' })).toBeVisible()
})
