import { readFile } from 'node:fs/promises'
import { expect, type Locator, type Page, test } from '@playwright/test'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { send } from './settings.ts'
import { openAs } from './sign-in.ts'

/** Whether it has arrived and the browser can show it. */
const isSeen = (image: Locator) =>
  image.evaluate((drawing: HTMLImageElement) => drawing.complete && drawing.naturalWidth > 0)
const expectSeen = async (image: Locator) => {
  await image.scrollIntoViewIfNeeded()
  await expect.poll(() => isSeen(image)).toBe(true)
}

/** A photo of 3000 × 1500 pixels, or a drawing. */
const contentOf = async (page: Page, type: 'image/jpeg' | 'image/png', [width, height] = [3000, 1500]) =>
  Buffer.from(
    await page.evaluate(
      async ([kind, wide, high]) => {
        const canvas = new OffscreenCanvas(wide, high)
        const context = canvas.getContext('2d')!
        context.fillStyle = 'teal'
        context.fillRect(0, 0, wide / 2, high)
        return [...new Uint8Array(await (await canvas.convertToBlob({ type: kind })).arrayBuffer())]
      },
      [type, width!, height!] as const,
    ),
  )

/** Something that a photo says of itself. */
const tag = (name: number, type: number, count: number, value: number) => {
  const entry = Buffer.alloc(12)
  entry.writeUInt16BE(name, 0)
  entry.writeUInt16BE(type, 2)
  entry.writeUInt32BE(count, 4)
  if (type === 3) entry.writeUInt16BE(value, 8)
  else entry.writeUInt32BE(value, 8)
  return entry
}

/** As the one of a telephone, that was upright: it says so, and also where it was. */
function withWhere(photo: Buffer): Buffer {
  const place = Buffer.from('40.33 N, 3.87 W\0')
  const data = Buffer.concat([
    Buffer.from('Exif\0\0MM\0*\0\0\0\x08\0\x02', 'latin1'),
    tag(0x010e, 2, place.length, 8 + 2 + 24 + 4),
    tag(0x0112, 3, 1, 6),
    Buffer.alloc(4),
    place,
  ])
  const start = Buffer.from([0xff, 0xe1, 0, 0])
  start.writeUInt16BE(data.length + 2, 2)
  return Buffer.concat([photo.subarray(0, 2), start, data, photo.subarray(2)])
}

const file = (name: string, buffer: Buffer) => ({ name, mimeType: `image/${name.split('.').at(-1)}`, buffer })
/** In the window of the browser that a button opens. */
async function choose(page: Page, button: Locator, chosen: ReturnType<typeof file>) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button.click()])
  await chooser.setFiles(chosen)
}
const properties = (page: Page) => page.locator('.editor__props')
const button = (page: Page, name: string) => properties(page).getByRole('button', { name, exact: true })
const isSaved = (page: Page) => expect(page.getByText('Guardado', { exact: false }).first()).toBeVisible()

/** One of Inés, open in the editor. */
async function edit(page: Page, form: Form): Promise<string> {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  return slug
}
function aForm(): Form {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    {
      ...newQuestion('choice'),
      id: 'room',
      label: '¿Dónde?',
      options: ['En la biblioteca', 'En el aula', 'En la terraza'].map((label, index) => ({
        id: `o${index}`,
        label,
      })),
    } as Form['pages'][number]['blocks'][number]['questions'][number],
  ]
  return form
}

test('somebody answers with images, and hears what is seen in them', async ({ page }) => {
  await page.goto('/encuesta-edificio')
  const plan = page.getByRole('img', { name: /^Plano de la planta baja/ })
  await expectSeen(plan)
  const tables = page.getByRole('group', { name: '¿Cómo prefieres las mesas del aula 1?' })
  await expect(tables.getByRole('radio')).toHaveCount(4)
  // First its name, and then what is seen.
  const ring = tables.getByRole('radio', { name: 'En U Mesas en forma de U, abierta hacia la pizarra' })
  await expectSeen(tables.locator('img').nth(1))
  await tables.locator('img').nth(1).click()
  await expect(ring).toBeChecked()

  const sign = page.getByRole('group', { name: '¿Se entiende esta señal?' })
  await expect(sign).toHaveAccessibleDescription('Cuadrado azul con un bocadillo de conversación tachado')
  await expectSeen(sign.locator('img'))
  const terrace = page.getByRole('group', { name: '¿Qué pondrías en la terraza?' })
  await terrace.getByRole('checkbox', { name: 'Árboles Y bancos debajo', exact: true }).check()
  await expectAccessible(page)

  await send(page)
  await expect(page.locator('.answer').first()).toContainText('En U')
})

test('a photo is put in a question: smaller, and without where it was taken', async ({ page, isMobile }) => {
  test.skip(isMobile, 'In a narrow window it is the same.')
  const slug = await edit(page, aForm())
  await page
    .getByRole('button', { name: /^¿Dónde\?/ })
    .last()
    .click()
  const photo = withWhere(await contentOf(page, 'image/jpeg'))
  expect(photo.includes('40.33 N')).toBe(true)
  await choose(page, button(page, 'Añadir imagen'), file('sala.jpeg', photo))
  await expect(properties(page).getByText('1000 × 2000')).toBeVisible()
  const what = properties(page).getByLabel('Qué se ve')
  await expect(what).toBeFocused()
  await what.fill('La entrada, con la biblioteca al fondo')
  await expectAccessible(page)
  const seen = page
    .locator('.editor__form')
    .getByRole('img', { name: 'La entrada, con la biblioteca al fondo' })
  await expectSeen(seen)
  const kept = await (await page.request.get((await seen.getAttribute('src'))!)).body()
  expect(kept.includes('40.33 N')).toBe(false)
  expect(kept.length).toBeLessThan(photo.length)

  // Another one is not what this one was.
  await choose(
    page,
    button(page, 'Cambiar'),
    file('plano.png', await contentOf(page, 'image/png', [600, 300])),
  )
  await expect(properties(page).getByText('600 × 300')).toBeVisible()
  await expect(what).toHaveValue('')
  await choose(page, button(page, 'Cambiar'), {
    name: 'plano.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF'),
  })
  await expect(properties(page).getByRole('alert')).toContainText('Aquí sólo valen imágenes JPG, PNG y WebP.')
  await choose(page, button(page, 'Cambiar'), file('rota.png', Buffer.from('\x89PNG')))
  await expect(properties(page).getByRole('alert')).toContainText('Esa imagen no se puede abrir.')
  await expect(properties(page).getByText('600 × 300')).toBeVisible()

  // What is missing is said before it is published, and leads to its field.
  await isSaved(page)
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('link', { name: /No dice qué se ve en su imagen/ }).click()
  await expect(what).toBeFocused()
  await properties(page).getByLabel('Es sólo un adorno').check()
  await expect(what).toHaveCount(0)
  await button(page, 'Quitar').click()
  await expect(button(page, 'Añadir imagen')).toBeFocused()
  await expect(page.locator('.editor__form img')).toHaveCount(0)
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.locator('.editor__form img')).toHaveCount(1)
})

test('the options have images, and the file of the form takes them to another one', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'In a narrow window it is the same.')
  const slug = await edit(page, aForm())
  await page
    .getByRole('button', { name: /^¿Dónde\?/ })
    .last()
    .click()
  const drawing = file('biblioteca.png', await contentOf(page, 'image/png', [1600, 1200]))
  await choose(page, button(page, 'Añadir una imagen a «En la biblioteca»'), drawing)
  const panel = properties(page).getByRole('group', { name: 'Imagen de «En la biblioteca»' })
  await expect(panel.getByText('800 × 600')).toBeVisible()
  await expect(panel.getByLabel('Qué se ve')).toBeFocused()
  await panel.getByLabel('Qué se ve').fill('Una mesa larga entre estanterías')
  await expectAccessible(page)
  await button(page, 'Imagen de «En la biblioteca»').click()
  await expect(panel).toHaveCount(0)

  // The others keep their place.
  await expect(page.locator('.editor__form .option__blank')).toHaveCount(2)
  await isSaved(page)
  await page.goto(`/manage/${slug}/publish`)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Descargar la definición' }).click(),
  ])
  const written = await readFile(await download.path(), 'utf8')
  expect(Object.values(JSON.parse(written).images)).toEqual([
    expect.stringMatching(/^data:image\/png;base64,/),
  ])

  const load = async (content: string) => {
    await page.goto('/manage/new')
    await page.getByLabel('Título').fill(aTitle())
    await page.getByRole('radio', { name: 'Un fichero' }).check()
    await page.getByLabel('Qué fichero').setInputFiles({
      name: 'formulario.json',
      mimeType: 'application/json',
      buffer: Buffer.from(content),
    })
    await page.getByRole('button', { name: 'Crear' }).click()
  }
  await load(written.replace(/"data:image\/png;base64,[^"]+"/, '"data:image/png;base64,AAAA"'))
  await expect(page.getByText('Una de sus imágenes no se puede abrir, o pesa más de 5 MB.')).toBeVisible()
  await load(written)
  await expect(page).toHaveURL(/\/edit$/)
  await expectSeen(
    page.locator('.editor__form').getByRole('img', { name: 'Una mesa larga entre estanterías' }),
  )
})
