import { readFile } from 'node:fs/promises'
import { expect, type Locator, type Page, test } from '@playwright/test'
import { newForm, newQuestion, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, choose, heading, openAsMarcos, openSettings, send } from './settings.ts'
import { openAs } from './sign-in.ts'

const fileOf = (name: string, content = 'Una prueba') => ({
  name,
  mimeType: 'application/octet-stream',
  buffer: Buffer.from(content),
})
const question = (page: Page, name: string) => page.getByRole('group', { name })
const field = (part: Locator) => part.locator('input[type="file"]')
const files = (part: Locator) => part.locator('.file')
const next = (page: Page) => page.getByRole('button', { name: 'Siguiente' }).click()
const acceptRules = (page: Page) =>
  page.getByRole('checkbox', { name: 'He leído las bases y las acepto' }).check()

/** The example, in the page where the documents are attached. */
async function openDocuments(page: Page) {
  await page.goto('/ayudas-estancia')
  await page.getByLabel('Universidad o centro de destino').fill('Instituto Superior de Muestra')
  await page.getByLabel('País').fill('Portugal')
  await page.getByLabel('Primer día').fill('2027-03-01')
  await page.getByLabel('¿Cuántas semanas?').fill('6')
  await page.getByLabel('¿Qué vas a hacer allí?').fill('Terminar un artículo.')
  await next(page)
  await page.getByLabel('Nombre y apellidos').fill('Carmen Vidal Ros')
  await page.getByLabel('DNI, NIE o pasaporte').fill('12345678Z')
  await page.getByLabel('Teléfono').fill('600123456')
  await page.getByLabel('IBAN').fill('ES9121000418450200051332')
  await next(page)
  await expect(heading(page)).toHaveText('Los documentos')
}

test('files are attached, reviewed and sent, and who manages the form downloads them', async ({ page }) => {
  await openDocuments(page)
  const letter = question(page, 'Carta de aceptación')
  await expect(letter).toContainText('Un PDF, de 10 MB como máximo.')
  await next(page)
  await expect(letter).toContainText('Adjunta un fichero.')
  await expectAccessible(page)
  await acceptRules(page)
  await page.getByRole('link', { name: 'Carta de aceptación', exact: true }).click()
  await expect(field(letter)).toBeFocused()

  await field(letter).setInputFiles(fileOf('carta.pdf'))
  await expect(files(letter)).toContainText(['carta.pdf'])
  await expect(letter.locator('.file__state')).toHaveText('Subido, 10 bytes')
  await expect(letter.getByRole('status')).toHaveText('Subido: carta.pdf')
  // There is no room for another one.
  await expect(field(letter)).toHaveCount(0)
  await field(question(page, 'Expediente académico')).setInputFiles(fileOf('expediente.pdf'))
  const languages = question(page, 'Certificados de idiomas')
  await field(languages).setInputFiles([fileOf('inglés.pdf', 'inglés'), fileOf('IMG_2031.JPG')])
  await expect(languages).toContainText('2 de 5')
  await expect(languages.getByText('Subido,')).toHaveCount(2)
  await expectAccessible(page)

  // It is still there another day.
  await page.reload()
  await expect(files(languages)).toContainText(['inglés.pdf', 'IMG_2031.JPG'])
  await languages.getByRole('button', { name: 'Quitar «IMG_2031.JPG»' }).click()
  await expect(files(languages)).toHaveCount(1)
  await expect(field(languages)).toBeFocused()

  await next(page)
  await expect(heading(page)).toHaveText('Revisar y enviar')
  await expect(page.locator('.answer__file')).toContainText([
    'carta.pdf 10 bytes',
    'expediente.pdf',
    'inglés.pdf',
  ])
  await expectAccessible(page)
  await send(page)
  const number = (await page.locator('.receipt__number').textContent())!

  await openAs(page, 'ines', `/manage/ayudas-estancia?search=${number}`)
  const row = page.getByRole('row').filter({ hasText: number })
  await expect(row).toContainText('carta.pdf')
  await expectAccessible(page)
  await page.getByText('Descargar', { exact: true }).click()
  const [all] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Los ficheros .zip, 27 bytes' }).click(),
  ])
  expect(all.suggestedFilename()).toBe('ayudas-estancia-ficheros.zip')
  const inside = await readFile(await all.path())
  for (const name of ['Carta de aceptación - carta.pdf', 'Certificados de idiomas - inglés.pdf'])
    expect(inside.includes(`${number}/${name}`)).toBe(true)
  await page.getByRole('link', { name: number }).click()
  await expectAccessible(page)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Descargar «inglés.pdf»' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('inglés.pdf')
  expect(await readFile(await download.path(), 'utf8')).toBe('inglés')
})

test('the budget is asked for only if the trip costs a lot', async ({ page }) => {
  await openDocuments(page)
  await expect(question(page, 'Presupuesto de una agencia')).toHaveCount(0)
  await page.getByRole('link', { name: 'Anterior' }).click()
  await page.getByLabel('¿Cuánto cuesta el viaje?').fill('600')
  await next(page)
  await expect(question(page, 'Presupuesto de una agencia')).toContainText('600 € o más')
  await expectAccessible(page)
})

test('what is wrong with a file is said in its line, and it does not let anybody go on', async ({ page }) => {
  await openDocuments(page)
  const others = question(page, 'Otros documentos')
  await field(others).setInputFiles([
    fileOf('programa.exe'),
    fileOf('vacío.txt', ''),
    fileOf('malo.txt', 'a virus'),
  ])
  await expect(files(others)).toHaveText([
    /Los programas no se admiten/,
    /Está vacío/,
    /Tiene un virus, y no lo hemos guardado/,
  ])
  await expect(others).toContainText('0 de 3')
  await expect(others.getByRole('status')).toHaveText('malo.txt: Tiene un virus, y no lo hemos guardado.')
  await field(question(page, 'Carta de aceptación')).setInputFiles(fileOf('carta.docx'))
  await expect(files(question(page, 'Carta de aceptación'))).toContainText('Aquí sólo valen PDF.')
  await expectAccessible(page)
  await next(page)
  await expect(page.getByText('Hay 4 respuestas que corregir')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Otros documentos' })).toBeVisible()
  for (const name of ['programa.exe', 'vacío.txt', 'malo.txt'])
    await others.getByRole('button', { name: `Quitar «${name}»` }).click()
  await expect(page.getByText('Hay 3 respuestas que corregir')).toBeVisible()

  // Until there are three, and one more does not fit.
  await field(others).setInputFiles(['a', 'b', 'c', 'd'].map((name) => fileOf(`${name}.txt`)))
  await expect(others).toContainText('Ya están los 3. Para cambiar uno, quítalo antes.')
  await expect(files(others).last()).toContainText('Ya hay 3. Quita uno y vuelve a elegir este.')
  await expect(others.locator('.files__full')).toBeFocused()
  await expect(others.getByText('Subido,')).toHaveCount(3)
  await expectAccessible(page)
})

test('without a connection it is tried again, and who is waiting can go on', async ({ page }) => {
  await openDocuments(page)
  const letter = question(page, 'Carta de aceptación')
  await page.route('**/files?*', (route) => route.abort())
  await field(letter).setInputFiles(fileOf('carta.pdf'))
  await expect(files(letter)).toContainText('Se ha cortado la conexión.')
  await page.unroute('**/files?*')
  await letter.getByRole('button', { name: 'Reintentar «carta.pdf»' }).click()
  await expect(letter.getByText('Subido,')).toBeVisible()

  // It takes as long as the test says.
  const wait = Promise.withResolvers<void>()
  await page.route('**/files?*', async (route) => {
    await wait.promise
    await route.continue()
  })
  await field(question(page, 'Expediente académico')).setInputFiles(fileOf('expediente.pdf'))
  await expect(question(page, 'Expediente académico').getByRole('progressbar')).toBeVisible()
  await expectAccessible(page)
  await acceptRules(page)
  await next(page)
  await expect(page.getByText('Falta terminar con un fichero. En cuanto acabe, podrás enviar.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enviar' })).toBeDisabled()
  await expectAccessible(page)
  wait.resolve()
  await expect(page.getByText('Los ficheros ya están. Puedes enviar.')).toBeAttached()
  await send(page)
  await expect(page.getByText('Hemos recibido tu respuesta')).toBeVisible()
})

test('they can be dropped, also out of their place without losing the page', async ({ page, isMobile }) => {
  test.skip(isMobile, 'With a finger nothing is dropped')
  await openDocuments(page)
  const drop = async (place: Locator, names: string[]) => {
    const dataTransfer = await page.evaluateHandle((all) => {
      const transfer = new DataTransfer()
      for (const name of all) transfer.items.add(new File(['Una prueba'], name))
      return transfer
    }, names)
    for (const type of ['dragover', 'drop']) await place.dispatchEvent(type, { dataTransfer })
  }
  const languages = question(page, 'Certificados de idiomas')
  await drop(languages.locator('.files__add'), ['a.pdf', 'b.png'])
  await expect(languages.getByText('Subido,')).toHaveCount(2)
  await drop(heading(page), ['c.pdf'])
  await expect(files(languages)).toHaveCount(2)
  await expect(page).toHaveURL(/step=3$/)
})

test('who changes what was sent keeps some files and adds others', async ({ page, browser }) => {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('file'), label: 'Fotos', maxFiles: 3 } as Question]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.request.post(`/api/manage/forms/${slug}/versions`, {
    data: { revision: 1 },
    headers: origin(page),
  })
  await page.goto(`/manage/${slug}/settings`)
  await askForAccount(page)
  await choose(page, 'Se puede cambiar lo enviado')

  const other = await openAsMarcos(browser, slug)
  const photos = question(other, 'Fotos')
  await field(photos).setInputFiles([fileOf('a.png', 'a'), fileOf('b.png', 'b')])
  await expect(photos.getByText('Subido,')).toHaveCount(2)
  await send(other)
  const number = (await other.locator('.receipt__number').textContent())!
  await other.goto(`/sent/${number}/change`)
  await photos.getByRole('button', { name: 'Quitar «a.png»' }).click()
  await field(photos).setInputFiles(fileOf('c.png', 'c'))
  await expect(photos.getByText('Subido,')).toHaveCount(2)
  await send(other)
  await expect(other.locator('.answer__name')).toHaveText([/^b\.png/, /^c\.png/])
  await expectAccessible(other)
  const [download] = await Promise.all([
    other.waitForEvent('download'),
    other.getByRole('link', { name: 'Descargar «c.png»' }).click(),
  ])
  expect(await readFile(await download.path(), 'utf8')).toBe('c')
  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('row').filter({ hasText: number })).toContainText('2 ficheros')
  await page.getByRole('link', { name: 'Resumen' }).click()
  await expect(page.getByRole('article', { name: 'Fotos' })).toContainText('Ficheros2')
  const [all] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Descargar los ficheros de «Fotos»' }).click(),
  ])
  expect(all.suggestedFilename()).toBe(`${slug}-ficheros.zip`)
})

test('without files in an installation, it is said to who asks for them and to who answers', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'To edit a form needs a wider window')
  await page.route('**/api/installation', async (route) => {
    const response = await route.fetch()
    const { files: _, ...rest } = await response.json()
    await route.fulfill({ response, json: rest })
  })
  await openDocuments(page)
  await expect(question(page, 'Carta de aceptación')).toContainText(
    'Aquí ahora no se pueden adjuntar ficheros.',
  )
  await openSettings(page)
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('file'), label: 'Fotos' }]
  await page.goto('/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/publish`)
  await expect(page.getByText('Pide un fichero, y aquí no se pueden adjuntar')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Publicar' })).toHaveCount(0)
})

test.describe('in the editor', () => {
  test.skip(({ isMobile }) => isMobile, 'It needs a wider window')

  test('to say how many, of what kind and how big, and to try it', async ({ page }) => {
    const form = newForm(aTitle())
    form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('file'), label: 'Fotos' }]
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, form)
    await page.goto(`/manage/${slug}/edit`)
    await page.getByRole('button', { name: 'Fotos. Fichero' }).click()
    const canvas = page.locator('.question').filter({ hasText: 'Fotos' })
    await expect(canvas).toContainText('Un PDF o una imagen, de 10 MB como máximo.')
    await page.getByLabel('Cuántos, como máximo').selectOption('5')
    await page.getByRole('checkbox', { name: /^PDF/ }).uncheck()
    await expect(canvas).toContainText('Hasta 5 imágenes, de 10 MB como máximo cada una.')
    await page.getByLabel('Tamaño máximo de cada uno').selectOption('50 MB')
    await expect(canvas).toContainText('de 50 MB como máximo')
    await expectAccessible(page)
    await page.getByRole('checkbox', { name: /^Cualquiera/ }).check()
    await expect(page.getByRole('checkbox', { name: /^Imágenes/ })).not.toBeChecked()
    await expect(canvas).toContainText('Hasta 5 ficheros de cualquier tipo, de 50 MB como máximo cada uno.')
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()

    await page.goto(`/manage/${slug}/preview`)
    const trial = page.frameLocator('iframe')
    await trial.locator('input[type="file"]').setInputFiles(fileOf('a.txt'))
    await expect(trial.getByText('Subido,')).toBeVisible()
    await trial.getByRole('button', { name: 'Enviar' }).click()
    await expect(trial.getByText('Hemos recibido tu respuesta')).toBeVisible()
  })
})
