import { readFile } from 'node:fs/promises'
import { expect, type Locator, type Page, test } from '@playwright/test'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

// What a question, or a block, gives to download before answering it.

const fileOf = (name: string, text: string) => ({
  name,
  mimeType: 'application/octet-stream',
  buffer: Buffer.from(text),
})
/** In the window of the browser that a button opens. */
async function choose(page: Page, button: Locator, chosen: ReturnType<typeof fileOf>) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button.click()])
  await chooser.setFiles(chosen)
}
/** What its name is when it is downloaded, and what it says. */
async function download(page: Page, button: Locator) {
  const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
  return { name: file.suggestedFilename(), text: await readFile(await file.path(), 'utf8') }
}
const properties = (page: Page) => page.getByRole('main').locator('#properties')
const button = (page: Page, name: string | RegExp) =>
  properties(page).getByRole('button', { name, exact: true })
const isSaved = (page: Page) => expect(page.getByText('Guardado', { exact: false }).first()).toBeVisible()

function aForm(): Form {
  const form = newForm(aTitle())
  const [block] = form.pages[0]!.blocks
  block!.title = 'El viaje'
  block!.questions = [
    { id: 'letter', type: 'file', label: 'Carta de aceptación' },
    { id: 'why', type: 'text', label: 'Motivo' },
  ]
  return form
}

test('who writes a form adds documents, and who answers downloads them', async ({
  page,
  browser,
  isMobile,
}) => {
  test.skip(isMobile, 'The editor is not for a phone.')
  await openAs(page, 'ines', '/manage')
  const form = aForm()
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.locator('#pick-letter').click()
  await expect(properties(page).getByRole('group', { name: 'Imagen, vídeo o documento' })).toBeVisible()
  await choose(page, button(page, 'Añadir documento'), fileOf('modelo_de-carta v2.docx', 'El modelo'))
  // It is called as its file, until somebody writes what it is.
  const title = properties(page).getByLabel('Qué es')
  await expect(title).toHaveValue('Modelo de-carta v2')
  await expect(title).toBeFocused()
  await title.fill('')
  const group = properties(page).getByRole('group', { name: 'Documentos para descargar' })
  await expect(group).toContainText('modelo_de-carta v2.docx')
  await expect(group).toContainText('DOCX, 9 bytes')
  await expectAccessible(page)
  const link = page.locator('#edited-form').getByRole('listitem').filter({ hasText: 'DOCX' })
  await expect(link).toContainText('modelo_de-carta v2.docx')
  await isSaved(page)

  // It cannot be published without saying what it is, and there is where it is said.
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('link', { name: 'Uno de sus documentos no dice qué es' }).click()
  await expect(title).toBeFocused()
  await title.fill('Modelo de carta')
  await expect(link).toContainText('Modelo de carta')

  // Another one, and then the file of the first one is another one.
  await choose(page, button(page, 'Añadir otro documento'), fileOf('bases.pdf', 'Las bases'))
  await expect(title.nth(1)).toHaveValue('Bases')
  await expect(title.nth(1)).toBeFocused()
  await choose(page, button(page, 'Cambiar «modelo_de-carta v2.docx»'), fileOf('carta.odt', 'El nuevo'))
  await expect(title.first()).toBeFocused()
  await expect(title.first()).toHaveValue('Modelo de carta')
  await expect(group).toContainText('carta.odt')
  await expect(group).not.toContainText('modelo_de-carta v2.docx')

  // What cannot be one says why, and the others stay.
  for (const [file, why] of [
    [fileOf('instalar.exe', 'x'), 'Los programas no se pueden dar a descargar.'],
    [fileOf('vacío.pdf', ''), 'Ese fichero está vacío.'],
    [fileOf('malo.pdf', 'a virus'), 'Tiene un virus, así que no se ha subido.'],
  ] as const) {
    await choose(page, button(page, 'Añadir otro documento'), file)
    await expect(group.getByRole('alert')).toContainText(why)
  }
  await expect(title).toHaveCount(2)
  await button(page, 'Quitar «bases.pdf»').click()
  await expect(title).toHaveCount(1)
  await expect(button(page, 'Añadir otro documento')).toBeFocused()
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(title).toHaveCount(2)
  await isSaved(page)
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Publicada la versión 1' })).toBeVisible()

  const other = await (await browser.newContext()).newPage()
  await other.goto(`/${slug}`)
  const list = other.getByRole('group', { name: 'Carta de aceptación' }).getByRole('list', {
    name: 'Documentos para descargar',
  })
  await expect(list.getByRole('link')).toHaveText([/^Modelo de carta ODT, 8 bytes$/, /^Bases PDF, 9 bytes$/])
  expect(await download(other, list.getByRole('link').first())).toEqual({
    name: 'carta.odt',
    text: 'El nuevo',
  })
  await expectAccessible(other)
})

test('the file of a form has its documents, and the form that is created with it too', async ({
  page,
  isMobile,
}) => {
  await openAs(page, 'ines', '/manage/ayudas-estancia/publish')
  const file = await download(page, page.getByRole('button', { name: 'Descargar la definición' }))
  const form = JSON.parse(file.text) as Form & { documents: Record<string, string> }
  expect(Object.keys(form.documents)).toHaveLength(1)
  test.skip(isMobile, 'The editor is not for a phone.')
  const title = aTitle()
  const written = {
    ...fileOf('otro.json', JSON.stringify({ ...form, title })),
    mimeType: 'application/json',
  }
  await page.goto('/manage/new')
  await page.getByText('Importar un formulario de Kadu Forms').click()
  await page.getByLabel('Fichero del formulario').setInputFiles(written)
  await page.getByRole('button', { name: 'Importar' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText(title)
  await page.locator('#outline-documents').click()
  await expect(page.locator('#edited-form').getByText('Modelo de carta de aceptación')).toBeVisible()
})

test('a document of a block', async ({ page }) => {
  const form = aForm()
  await openAs(page, 'ines', '/manage')
  const headers = { ...origin(page), 'content-type': 'application/octet-stream' }
  const response = await page.request.post('/api/manage/documents?name=normas.pdf', {
    data: Buffer.from('Las normas'),
    headers,
  })
  expect(response.status()).toBe(201)
  const kept = (await response.json()) as { sha256: string; name: string; size: number }
  form.pages[0]!.blocks[0]!.documents = [{ id: 'rules', title: 'Normas del viaje', ...kept }]
  const slug = await createForm(page, form)
  await page.request.post(`/api/manage/forms/${slug}/versions`, {
    data: { revision: 1 },
    headers: origin(page),
  })
  await page.goto(`/${slug}`)
  const block = page.getByRole('region', { name: 'El viaje' })
  const link = block.getByRole('link', { name: /Normas del viaje/ })
  expect(await download(page, link)).toEqual({ name: 'normas.pdf', text: 'Las normas' })
  await expectAccessible(page)
  // On paper it only says which ones there are.
  await page.goto(`/manage/${slug}/share/paper`)
  await expect(page.getByText('En la página del formulario se pueden descargar:')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Normas del viaje' })).toBeVisible()
})
