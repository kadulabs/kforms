import { readFile } from 'node:fs/promises'
import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, newQuestion, newPage } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

const publish = (page: Page, name: string | RegExp = 'Publicar') =>
  page.getByRole('main').getByRole('button', { name }).click()
const heading = (page: Page) => page.getByRole('main').getByRole('heading', { level: 2 })

/** With a question of text in each page. */
function aForm(...labels: string[]): Form {
  const form = newForm(aTitle())
  form.pages = labels.map((label, index) => {
    const page = { ...newPage(), title: labels.length > 1 ? `Parte ${index + 1}` : '' }
    page.blocks[0]!.questions = [{ ...newQuestion('text'), label }]
    return page
  })
  return form
}

/** What the editor does when something is written in it. */
async function changeDraft(page: Page, slug: string, form: Form) {
  const address = `/api/manage/forms/${slug}/draft`
  const { revision } = await (await page.request.get(address)).json()
  const response = await page.request.put(address, { data: { form, revision }, headers: origin(page) })
  expect(response.ok()).toBe(true)
}

/** A form of Inés that receives submissions, with its page to publish open. */
async function openPublished(page: Page, form: Form): Promise<string> {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/publish`)
  await publish(page)
  await expect(heading(page)).toHaveText('Publicada la versión 1')
  return slug
}

/** Somebody without an account answers it. */
async function answer(page: Page, slug: string, label: string) {
  await page.goto(`/${slug}`)
  await page.getByLabel(label).fill('Algo')
  await page.getByRole('button', { name: 'Enviar' }).click()
}

test('to try a form until its number, without sending anything', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, aForm('Nombre', 'Aula'))
  await page.goto(`/manage/${slug}`)
  await page.getByRole('link', { name: 'Vista previa' }).click()
  await expect(page.getByText('nada de lo que escribas se envía ni se guarda')).toBeVisible()
  const form = page.frameLocator('iframe')
  await form.getByLabel('Nombre').fill('Ana')
  await expectAccessible(page)
  await form.getByRole('button', { name: 'Siguiente' }).click()
  await form.getByLabel('Aula').fill('3.1')
  await form.getByRole('button', { name: 'Siguiente' }).click()
  await expect(form.getByRole('heading', { level: 2 })).toHaveText('Revisar y enviar')
  await form.getByRole('button', { name: 'Enviar' }).click()
  await expect(form.getByRole('heading', { level: 2 })).toHaveText('Hemos recibido tu respuesta')
  await expect(form.locator('.receipt__number')).not.toBeEmpty()
  await expectAccessible(page)

  // Neither the server nor the browser keeps anything.
  await form.getByRole('link', { name: 'Volver a empezar' }).click()
  await expect(form.getByLabel('Nombre')).toHaveValue('')
  await page.goto(`/manage/${slug}/preview/form`)
  await expect(page.getByLabel('Nombre')).toHaveValue('')
  await expectAccessible(page)
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('heading', { name: 'Todavía no se puede responder' })).toBeVisible()
})

test('to publish a form, that somebody without an account answers', async ({ page, browser }) => {
  await openAs(page, 'ines', '/manage')
  const form = aForm('Aula')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/preview`)
  await page.getByRole('link', { name: 'Publicar' }).click()
  await expect(heading(page)).toHaveText('Publicar')
  await expect(page.getByText('Quien tenga la dirección podrá responder')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Dejar de recibir respuestas' })).toHaveCount(0)
  await expectAccessible(page)

  await publish(page)
  await expect(heading(page)).toHaveText('Publicada la versión 1')
  await expect(heading(page)).toBeFocused()
  await expect(page.getByLabel('Dirección del formulario')).toHaveValue(new RegExp(`/${slug}$`))
  await expect(page.getByRole('region', { name: form.title })).toContainText('Recibe respuestas')
  await expectAccessible(page)

  const other = await (await browser.newContext()).newPage()
  await other.goto('/')
  await expect(other.getByRole('link', { name: 'Encuesta sobre el comedor' })).toBeVisible()
  await expect(other.getByRole('link', { name: form.title })).toHaveCount(0)
  await answer(other, slug, 'Aula')
  await expect(other.getByRole('heading', { level: 2 })).toHaveText('Hemos recibido tu respuesta')

  await page.reload()
  await expect(heading(page)).toHaveText('La versión 1 está publicada')
  await page.getByRole('link', { name: 'Ver respuestas' }).click()
  await expect(page.getByText('1 respuesta', { exact: true })).toBeVisible()
})

test('what is changed is not seen until it is published again', async ({ page, browser }) => {
  const form = aForm('Aula')
  const slug = await openPublished(page, form)
  const other = await (await browser.newContext()).newPage()
  await answer(other, slug, 'Aula')
  await expect(other.getByRole('heading', { level: 2 })).toHaveText('Hemos recibido tu respuesta')

  const { questions } = form.pages[0]!.blocks[0]!
  questions[0]!.label = 'Aula o laboratorio'
  questions.push({ ...newQuestion('number'), label: 'Personas' })
  await changeDraft(page, slug, form)
  await other.goto(`/${slug}`)
  await expect(other.getByLabel('Aula', { exact: true })).toBeVisible()

  await page.reload()
  await expect(heading(page)).toHaveText('Publicar la versión 2')
  const changes = page.getByRole('region', { name: 'Qué cambia' })
  await expect(changes.getByRole('listitem')).toHaveText([
    /«Personas» saldrá sin responder/,
    /«Aula o laboratorio» antes decía «Aula»\./,
  ])
  await expect(changes).toContainText('La respuesta que ya ha llegado se queda como está.')
  await expectAccessible(page)

  // In another window there is one question less, and it is published there.
  questions.pop()
  await changeDraft(page, slug, form)
  const { revision } = await (await page.request.get(`/api/manage/forms/${slug}/draft`)).json()
  const elsewhere = { data: { revision }, headers: origin(page) }
  expect((await page.request.post(`/api/manage/forms/${slug}/versions`, elsewhere)).status()).toBe(201)
  await publish(page, 'Publicar la versión 2')
  await expect(page.getByRole('alert').filter({ hasText: 'ya lo ha hecho otra persona' })).toBeVisible()
  await expect(heading(page)).toHaveText('La versión 2 está publicada')
  await expectAccessible(page)
  await other.reload()
  await expect(other.getByLabel('Aula o laboratorio')).toBeVisible()
  await expect(other.getByLabel('Personas')).toHaveCount(0)
})

test('to stop receiving submissions, also from who is answering, and to receive them again', async ({
  page,
  browser,
}) => {
  const form = { ...aForm('Aula'), contact: 'aulas@example.org' }
  const slug = await openPublished(page, form)
  const other = await (await browser.newContext()).newPage()
  await other.goto(`/${slug}`)
  await other.getByLabel('Aula').fill('3.1')

  await page.goto(`/manage/${slug}/settings`)
  await page.getByRole('button', { name: 'Dejar de recibir respuestas' }).click()
  await expect(page.getByText('Quien entre verá que ya no se puede responder.')).toBeVisible()
  await expectAccessible(page)
  await other.getByRole('button', { name: 'Enviar' }).click()
  await expect(other.getByText('Este formulario ya no recibe respuestas')).toBeVisible()
  await expect(other.getByLabel('Aula')).toHaveValue('3.1')
  await expectAccessible(other)

  await other.reload()
  await expect(other.getByRole('heading', { level: 1 })).toHaveText(form.title)
  await expect(other.getByRole('heading', { level: 2 })).toHaveText('Ya no recibe respuestas')
  await expect(other.getByRole('link', { name: 'aulas@example.org' })).toBeVisible()
  await expect(other.getByLabel('Aula')).toHaveCount(0)
  await expectAccessible(other)

  // Not with the forms of all the other tests, that take long to be checked.
  await page.goto(`/manage?search=${encodeURIComponent(form.title)}`)
  const row = page.getByRole('row').filter({ hasText: form.title })
  await expect(row).toContainText('Cerrado')
  await expect(row.getByRole('link', { name: `Abrir ${form.title}` })).toHaveCount(0)
  await expectAccessible(page)

  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('link', { name: 'Cambiar los ajustes' }).click()
  await page.getByRole('button', { name: 'Volver a recibir respuestas' }).click()
  await expect(page.getByText('Hasta que lo cierres.')).toBeVisible()
  await other.reload()
  await expect(other.getByLabel('Aula')).toHaveValue('3.1')
  await other.getByRole('button', { name: 'Enviar' }).click()
  await expect(other.getByRole('heading', { level: 2 })).toHaveText('Hemos recibido tu respuesta')
})

test('a form is in the home page if who has created it wants', async ({ page }) => {
  const form = aForm('Aula')
  const slug = await openPublished(page, form)
  const isListed = page.getByRole('checkbox', { name: 'Que salga en la página de inicio' })
  await expect(page.getByText('No sale en la página de inicio.')).toBeVisible()
  await page.goto(`/manage/${slug}/settings`)
  await expect(isListed).not.toBeChecked()
  await isListed.click()
  await expect(isListed).toBeChecked()
  await page.goto('/')
  await page.getByRole('link', { name: form.title }).click()
  await expect(page).toHaveURL(`/${slug}`)

  await page.goto(`/manage/${slug}/settings`)
  await isListed.click()
  await expect(isListed).not.toBeChecked()
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Encuesta sobre el comedor' })).toBeVisible()
  await expect(page.getByRole('link', { name: form.title })).toHaveCount(0)
})

test('without connection, it is said and nothing is lost', async ({ page, context }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, aForm('Aula'))
  await page.goto(`/manage/${slug}/publish`)
  await expect(heading(page)).toHaveText('Publicar')
  await context.setOffline(true)
  await publish(page)
  await expect(page.getByText('No se ha podido publicar. Comprueba tu conexión')).toBeVisible()
  await context.setOffline(false)
  await publish(page)
  await expect(heading(page)).toHaveText('Publicada la versión 1')
})

const aFile = (written: string) => ({
  name: 'form.json',
  mimeType: 'application/json',
  buffer: Buffer.from(written),
})

test('to create a form from a copy, and from a file', async ({ page }) => {
  const form = aForm('Nombre', 'Aula')
  const slug = await openPublished(page, form)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Descargar la definición' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe(`${slug}.json`)
  const content = await readFile(await file.path(), 'utf8')
  expect(JSON.parse(content)).toEqual(form)

  const pagesOf = async () => {
    await expect(page).toHaveURL(/\/edit$/)
    const address = `/api/manage/forms/${new URL(page.url()).pathname.split('/')[2]}/draft`
    return (await (await page.request.get(address)).json()).form
  }
  await page.goto('/manage/new')
  const copy = page.getByRole('region', { name: 'Una copia de otro tuyo' })
  await copy.getByLabel('Qué formulario').selectOption({ label: form.title })
  await expect(copy.getByLabel('Título de la copia')).toHaveValue(form.title)
  await copy.getByLabel('Título de la copia').fill(`Copia de ${form.title}`)
  await copy.getByRole('button', { name: 'Copiar' }).click()
  expect(await pagesOf()).toEqual({ ...form, title: `Copia de ${form.title}` })

  await page.goto('/manage/new')
  await page.getByText('Importar un formulario de Kadu Forms').click()
  const load = page.getByRole('button', { name: 'Importar' })
  await load.click()
  await expect(page.getByText('Elige un fichero.')).toBeVisible()
  const chosen = page.getByLabel('Fichero del formulario')
  await expect(chosen).toBeFocused()
  await chosen.setInputFiles(aFile('{"title": 3}'))
  await load.click()
  await expect(page.getByText('Ese fichero no es la definición de un formulario.')).toBeVisible()
  await expectAccessible(page)
  await chosen.setInputFiles(aFile(content))
  await load.click()
  expect(await pagesOf()).toEqual(form)
  expect(new URL(page.url()).pathname).not.toContain(`/${slug}/`)
})

test.describe('in a computer', () => {
  test.skip(({ isMobile }) => isMobile)

  test('to see it as in a phone, with what has just been written', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, aForm('Nombre'))
    await page.goto(`/manage/${slug}/edit`)
    await page.getByRole('button', { name: 'Nombre. Texto' }).click()
    await page.getByLabel('Pregunta', { exact: true }).fill('Nombre y apellidos')
    await page.getByRole('link', { name: 'Vista previa' }).click()
    const field = page.frameLocator('iframe').getByLabel('Nombre y apellidos')
    await expect(field).toBeVisible()
    const widthOf = async () => (await page.locator('iframe').boundingBox())!.width
    expect(await widthOf()).toBeGreaterThan(900)
    await page.getByRole('button', { name: 'Móvil' }).click()
    await expect.poll(widthOf).toBeLessThan(400)
    await expect(field).toBeVisible()
    await expectAccessible(page)
  })

  test('what has to be corrected leads to its place, with the keyboard', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const form = aForm('Aula', '')
    const [first] = form.pages[0]!.blocks[0]!.questions
    Object.assign(first!, { minLength: 10, maxLength: 5 })
    const slug = await createForm(page, form)
    await page.goto(`/manage/${slug}/publish`)
    await expect(heading(page)).toHaveText('Hay 2 cosas que corregir antes de publicar')
    await expect(page.getByRole('main').getByRole('button', { name: 'Publicar' })).toHaveCount(0)
    await expectAccessible(page)
    await page.getByRole('link', { name: 'El mínimo es mayor que el máximo' }).press('Enter')
    await expect(page.getByLabel('Mínimo')).toBeFocused()
    await page.getByLabel('Mínimo').fill('1')

    await page.getByRole('link', { name: 'Publicar' }).press('Enter')
    await expect(page.getByRole('heading', { name: 'Hay una cosa que corregir antes' })).toBeVisible()
    await page.getByRole('link', { name: 'Le falta el texto' }).press('Enter')
    await expect(page.getByLabel('Pregunta', { exact: true })).toBeFocused()
    await page.keyboard.type('Aula')
    await page.getByRole('link', { name: 'Publicar' }).press('Enter')
    await page.getByRole('main').getByRole('button', { name: 'Publicar' }).press('Enter')
    await expect(heading(page)).toHaveText('Publicada la versión 1')
  })

  test('the address that a published form had leads to the one that it has', async ({ page }) => {
    const before = await openPublished(page, aForm('Aula'))
    await page.goto(`/manage/${before}/edit`)
    await page.getByRole('button', { name: 'Datos del formulario' }).click()
    const after = `${before}-otra`
    await page.getByLabel('Dirección', { exact: true }).fill(after)
    await page.getByLabel('Dirección', { exact: true }).press('Enter')
    await expect(page).toHaveURL(`/manage/${after}/edit`)
    await page.goto(`/${before}`)
    await expect(page).toHaveURL(`/${after}`)
    await expect(page.getByLabel('Aula')).toBeVisible()
  })
})

test('a question that asks for a password is said before publishing it, but it can be', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, aForm('Tu usuario', 'Contraseña del campus virtual'))
  await page.goto(`/manage/${slug}/publish`)
  const asked = page.getByRole('region', { name: '¿Pide una contraseña?' })
  await expect(asked.getByRole('listitem')).toHaveCount(1)
  await expect(asked.getByRole('listitem')).toContainText('Página «Parte 2»')
  await expect(asked.getByRole('link', { name: 'Contraseña del campus virtual' })).toHaveAttribute(
    'href',
    /\/edit#./,
  )
  await expectAccessible(page)
  await publish(page)
  await expect(heading(page)).toHaveText('Publicada la versión 1')
  await expect(asked).toBeHidden()
})
