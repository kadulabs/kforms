import { expect, type Locator, type Page, test } from '@playwright/test'
import { type Form, type FormLook, newForm, newQuestion, themes } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

const example = '/ciencia-calle'
const lookOf = async (page: Page) =>
  ((await (await page.request.get(`/api/forms${example}`)).json()) as { form: Form }).form.look!

const aPage = (id: string, title: string, label: string) => ({
  id,
  title,
  blocks: [{ id: `${id}-block`, questions: [{ ...newQuestion('text'), label }] }],
})

/** With two pages, each one with a question. */
function aForm(look?: FormLook): Form {
  const form = newForm(aTitle())
  return {
    ...form,
    description: 'De todo un poco.',
    contact: 'jornadas@example.org',
    ...(look && { look }),
    pages: [aPage('one', 'La primera', 'Aula'), aPage('two', 'La segunda', 'Planta')],
  }
}

/** One of Inés, that can already be answered. */
async function publish(page: Page, look: FormLook, settings: object = {}) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, aForm(look))
  const headers = origin(page)
  await page.request.post(`/api/manage/forms/${slug}/versions`, { data: { revision: 1 }, headers })
  const changed = await page.request.patch(`/api/manage/forms/${slug}`, { data: settings, headers })
  expect(changed.ok()).toBe(true)
  return slug
}

const styleOf = (page: Page, name: string) =>
  page.evaluate((each) => getComputedStyle(document.documentElement).getPropertyValue(each).trim(), name)
const isDrawn = (image: Locator) =>
  image.evaluate((drawing: HTMLImageElement) => drawing.complete && drawing.naturalWidth > 0)

test('a form looks as its owner has chosen, and the university is still there', async ({
  page,
  isMobile,
}) => {
  const asked: string[] = []
  page.on('request', (request) => asked.push(request.url()))
  await page.goto(example)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const { banner, background } = await lookOf(page)
  expect(await styleOf(page, '--brand')).toBe('#b4492a')
  await expect.poll(() => isDrawn(page.locator('.banner'))).toBe(true)
  await expect(page.getByRole('img', { name: 'Ciencia en la calle' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Universidad de Ejemplo' })).toBeVisible()
  // What is not seen in a phone is not downloaded there.
  expect(asked.some((url) => url.endsWith(banner!.sha256))).toBe(true)
  await expect(page.locator('.backdrop')).toBeVisible({ visible: !isMobile })
  expect(asked.some((url) => url.endsWith(background!.sha256))).toBe(!isMobile)
  await expectAccessible(page)

  await page.getByRole('textbox', { name: 'Nombre y apellidos' }).fill('Lucía Marín')
  await page.getByRole('textbox', { name: 'Correo' }).fill('lucia@example.org')
  await page.getByRole('radio', { name: 'Sábado 17' }).check()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'La entrada' })).toBeFocused()
  // It says what it is about where it begins.
  await expect(page.locator('.banner')).toHaveCount(0)
  await expectAccessible(page)

  // The rest of the pages are of the university.
  await page.getByRole('link', { name: 'Universidad de Ejemplo' }).click()
  await expect(page).toHaveURL('/')
  await expect.poll(() => styleOf(page, '--brand')).not.toBe('#b4492a')
})

test('who reads decides on the colours', async ({ page, isMobile }) => {
  await page.goto(example)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const ground = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const themed = await ground()
  await page.getByRole('button', { name: 'Ayudas de lectura' }).click()
  for (const name of ['Crema', 'Oscuro']) {
    await page.getByRole('radio', { name }).check({ force: true })
    expect(await ground()).not.toBe(themed)
    await expect(page.locator('.backdrop')).toBeHidden()
    await expectAccessible(page)
  }
  await page.getByRole('radio', { name: 'Claro' }).check({ force: true })
  expect(await ground()).toBe(themed)
  await expect(page.locator('.backdrop')).toBeVisible({ visible: !isMobile })
})

test('everything can be read with any theme', async ({ page }) => {
  test.setTimeout(90_000)
  const looks: FormLook[] = [
    ...themes.map((theme) => ({ theme })),
    ...(['grey', 'soft', 'deep'] as const).map((backdrop) => ({
      theme: 'own' as const,
      color: '#ffd400',
      backdrop,
    })),
    { theme: 'own', color: '#000000', backdrop: 'deep' },
  ]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, aForm())
  let revision = 1
  for (const look of looks) {
    const answer = await page.request.put(`/api/manage/forms/${slug}/draft`, {
      data: { form: { ...aForm(look), title: 'Las jornadas' }, revision: revision++ },
      headers: origin(page),
    })
    expect(answer.ok()).toBe(true)
    await page.goto(`/manage/${slug}/preview/form`)
    await page.getByRole('textbox', { name: 'Aula' }).fill('La del fondo')
    await expectAccessible(page)
  }
})

test('the questions can come after a page that says what it is about', async ({ page }) => {
  const slug = await publish(page, { theme: 'night', cover: 'page' })
  await page.goto(`/${slug}`)
  await expect(page.getByText('De todo un poco.')).toBeVisible()
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Empezar' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'La primera' })).toBeFocused()
  await page.getByRole('textbox', { name: 'Aula' }).fill('La del fondo')
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  // What was written is still there.
  await page.getByRole('link', { name: 'Seguir' }).click()
  await expect(page.getByRole('textbox', { name: 'Aula' })).toHaveValue('La del fondo')
})

test('with a time limit, that page is the one that begins it', async ({ page }) => {
  const slug = await publish(page, { cover: 'page' }, { timeLimit: 30 })
  await page.goto(`/${slug}`)
  await expect(page.getByRole('heading', { name: 'Tienes 30 minutos para responder' })).toBeVisible()
  await expect(page.getByText('De todo un poco.')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Empezar' }).click()
  await expect(page.getByRole('textbox', { name: 'Aula' })).toBeVisible()
})

test('with only its title, what it is about is one press away', async ({ page }) => {
  const slug = await publish(page, { cover: 'title' })
  await page.goto(`/${slug}`)
  await expect(page.getByRole('textbox', { name: 'Aula' })).toBeVisible()
  await expect(page.getByText('De todo un poco.')).toBeHidden()
  await page.getByText('De qué va').click()
  await expect(page.getByText('De todo un poco.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'jornadas@example.org' })).toBeVisible()
  await expectAccessible(page)
})

const properties = (page: Page) => page.locator('.editor__props')
const inside = (page: Page) => page.frameLocator('.stage__frame')
const brandInside = (page: Page) =>
  inside(page)
    .locator(':root')
    .evaluate((root) => getComputedStyle(root).getPropertyValue('--brand').trim())
/** What is pressed is what is drawn around it. */
const pick = async (page: Page, name: string, within = properties(page)) => {
  const choice = within.getByRole('radio', { name, exact: true })
  const label = { has: page.getByRole('radio', { name, exact: true }) }
  await within.locator('label').filter(label).click()
  await expect(choice).toBeChecked()
}
const pickCover = (page: Page, name: string) =>
  pick(page, name, properties(page).getByRole('group', { name: 'Portada' }))

async function openLook(page: Page, form = aForm()) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: 'Aspecto' }).click()
  await expect(inside(page).getByRole('heading', { level: 1 })).toHaveText(form.title)
  return slug
}

test.describe('in the editor', () => {
  test.skip(({ isMobile }) => isMobile, 'It needs a wide window.')

  test('a theme is seen in the form as soon as it is chosen', async ({ page }) => {
    await openLook(page)
    await expect(properties(page).getByRole('radio', { name: /^El de la universidad/ })).toBeChecked()
    await expectAccessible(page)
    await pick(page, 'Bosque')
    await expect.poll(() => brandInside(page)).toBe('#2c7a4b')
    // The editor stays as it was.
    expect(await styleOf(page, '--brand')).not.toBe('#2c7a4b')
    await pickCover(page, 'Página aparte')
    await expect(inside(page).getByRole('link', { name: 'Empezar' })).toBeVisible()
    await pickCover(page, 'En columna')
    await expect(inside(page).getByRole('textbox', { name: 'Aula' })).toBeVisible()

    await page.getByRole('button', { name: 'Volver al aspecto de la universidad' }).click()
    await expect(properties(page).getByRole('radio', { name: /^El de la universidad/ })).toBeFocused()
    await expect.poll(() => brandInside(page)).not.toBe('#2c7a4b')
    await page.getByRole('button', { name: 'Deshacer' }).click()
    await expect.poll(() => brandInside(page)).toBe('#2c7a4b')
  })

  test('a colour of its own: one that cannot be read is told, and still can be used', async ({ page }) => {
    const slug = await openLook(page)
    await pick(page, 'Mar')
    await pick(page, 'Color propio')
    const written = properties(page).getByLabel('El color, escrito')
    // It begins with the one that it had.
    await expect(written).toHaveValue('#0b7a8c')
    await written.fill('amarillo')
    await expect(properties(page).getByText(/Escribe # y seis cifras o letras/)).toBeVisible()
    await expect.poll(() => brandInside(page)).toBe('#0b7a8c')
    await expectAccessible(page)
    await written.fill('FFD400')
    await expect(properties(page).getByText('#776100')).toBeVisible()
    await expect.poll(() => brandInside(page)).toBe('#ffd400')
    await pick(page, 'Oscuro')
    await expectAccessible(page)
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
    const kept = await (await page.request.get(`/api/manage/forms/${slug}/draft`)).json()
    expect(kept.form.look).toEqual({ theme: 'own', color: '#ffd400', backdrop: 'deep' })

    // To look at another one does not forget it.
    await pick(page, 'Sol')
    await expect(written).toHaveCount(0)
    await pick(page, 'Color propio')
    await expect(written).toHaveValue('#ffd400')
  })

  test('an image over the title, and the part of it that has to be seen', async ({ page }) => {
    const slug = await openLook(page)
    const content = await page.evaluate(async () => {
      const canvas = new OffscreenCanvas(1000, 800)
      const context = canvas.getContext('2d')!
      context.fillStyle = 'teal'
      context.fillRect(0, 0, 500, 800)
      return [...new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer())]
    })
    const banner = properties(page).getByRole('group', { name: 'Imagen de cabecera' })
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      banner.getByRole('button', { name: 'Añadir imagen' }).click(),
    ])
    await chooser.setFiles({ name: 'carpas.png', mimeType: 'image/png', buffer: Buffer.from(content) })
    await expect(banner.getByRole('button', { name: 'Cambiar imagen de cabecera' })).toBeFocused()
    const seen = inside(page).locator('.banner')
    await expect(seen).toBeVisible()
    await pick(page, 'Abajo a la izquierda')
    await expect(seen).toHaveCSS('object-position', '10% 90%')
    // At the side it is small, and over the questions it is as wide as the window.
    await expect(banner.getByText(/^Se verá borrosa/)).toHaveCount(0)
    await pickCover(page, 'Arriba')
    await expect(
      banner.getByText('Se verá borrosa. Mejor si mide 1600 píxeles de ancho o más.'),
    ).toBeVisible()
    await expectAccessible(page)
    await pickCover(page, 'Sólo el título')
    await expect(banner.getByText(/^Con «Sólo el título» no sale/)).toBeVisible()
    await pickCover(page, 'En columna')

    // Without saying what is seen, it is not published.
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'Publicar' }).click()
    await page.getByRole('link', { name: 'No dice qué se ve en la imagen de cabecera' }).click()
    await expect(properties(page).getByLabel('Qué se ve')).toBeFocused()
    await properties(page).getByLabel('Qué se ve').fill('Dos carpas')
    await expect(inside(page).getByRole('img', { name: 'Dos carpas' })).toBeVisible()
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'Publicar' }).click()
    await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
    await expect(page.getByRole('heading', { name: 'Publicada la versión 1' })).toBeVisible()
    await page.goto(`/${slug}`)
    await expect.poll(() => isDrawn(page.getByRole('img', { name: 'Dos carpas' }))).toBe(true)
  })
})
