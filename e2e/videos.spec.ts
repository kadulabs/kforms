import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'

const player = 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ'

/** What is asked to other webs, that are not there. */
async function withOtherWebs(page: Page, video?: Buffer) {
  const asked: { address: string; referer: string | undefined }[] = []
  await page.context().route(/^https:/, (route) => {
    const request = route.request()
    asked.push({ address: request.url(), referer: request.headers()['referer'] })
    if (request.url().endsWith('.webm'))
      return video ? route.fulfill({ contentType: 'video/webm', body: video }) : route.abort()
    return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<h1>Aquí está el vídeo</h1>' })
  })
  return asked
}

/** One of a moment. */
const aVideo = async (page: Page) =>
  Buffer.from(
    await page.evaluate(async () => {
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')!
      const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: 'video/webm' })
      const parts: Blob[] = []
      recorder.addEventListener('dataavailable', ({ data }) => parts.push(data))
      const isDone = new Promise((resolve) => recorder.addEventListener('stop', resolve))
      recorder.start()
      for (let each = 0; each < 10; each++) {
        context.fillStyle = each % 2 ? 'teal' : 'white'
        context.fillRect(0, 0, canvas.width, canvas.height)
        await new Promise((resolve) => setTimeout(resolve, 40))
      }
      recorder.stop()
      await isDone
      return [...new Uint8Array(await new Blob(parts).arrayBuffer())]
    }),
  )

function formWith(url: string): Form {
  const form = newForm(aTitle())
  Object.assign(form.pages[0]!.blocks[0]!, {
    title: 'Cómo será',
    video: { url, title: 'Un paseo por el edificio', transcript: 'Abre en septiembre.\nTiene dos plantas.' },
    questions: [{ ...newQuestion('text'), id: 'missing', label: '¿Qué echas en falta?' }],
  })
  return form
}

/** One that has been published by Inés, and the page to answer it. */
async function open(page: Page, url: string) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, formWith(url))
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByText('Publicada la versión 1')).toBeVisible()
  await page.goto(`/${slug}`)
}

test('a video is seen in the form, and until then the other web knows nothing', async ({ page }) => {
  const asked = await withOtherWebs(page)
  await open(page, 'https://www.youtube.com/watch?v=aqz-KE-bpKQ')
  const video = page.getByRole('figure')
  await expect(video).toContainText('Está en youtube.com. Al verlo te conectas con esa web.')
  await video.getByText('Leer lo que se dice').click()
  await expect(video.getByText('Tiene dos plantas.')).toBeVisible()
  await expectAccessible(page)
  expect(asked).toEqual([])

  await video.getByRole('button', { name: 'Ver el vídeo «Un paseo por el edificio»' }).click()
  const frame = page.locator('iframe[title="Un paseo por el edificio"]')
  await expect(frame.contentFrame().getByText('Aquí está el vídeo')).toBeVisible()
  await expect(frame).toBeFocused()
  // They know the web, that they ask for, but not which form it is.
  expect(asked).toEqual([
    { address: `${player}?rel=0&autoplay=1`, referer: `${new URL(page.url()).origin}/` },
  ])

  // To answer does not start it again.
  await page.getByLabel('¿Qué echas en falta?').fill('Bancos')
  await expect(page.getByLabel('¿Qué echas en falta?')).toBeFocused()
  expect(asked).toHaveLength(1)
})

test('a file is played, and if it cannot be it is opened apart', async ({ page, isMobile }) => {
  test.skip(isMobile, 'In a narrow window it is the same.')
  await page.goto('/')
  const asked = await withOtherWebs(page, await aVideo(page))
  await open(page, 'https://video.example.org/edificio.webm')
  const play = page.getByRole('button', { name: 'Ver el vídeo «Un paseo por el edificio»' })
  await play.click()
  const video = page.locator('video')
  await expect(video).toBeFocused()
  await expect.poll(() => video.evaluate((each: HTMLVideoElement) => each.ended)).toBe(true)
  expect(asked[0]).toEqual({ address: 'https://video.example.org/edificio.webm', referer: undefined })

  await page.context().unroute(/^https:/)
  await withOtherWebs(page)
  await page.reload()
  await play.click()
  const link = page.getByRole('link', { name: 'Ver el vídeo «Un paseo por el edificio» en otra pestaña' })
  await expect(link).toBeFocused()
  await expect(page.getByRole('status').getByText('Aquí no se puede ver. Prueba a abrirlo.')).toBeVisible()
  const [apart] = await Promise.all([page.waitForEvent('popup'), link.click()])
  expect(await apart.evaluate(() => window.opener)).toBeNull()
})

test('a video is put in a block and taken away', async ({ page, isMobile }) => {
  test.skip(isMobile, 'In a narrow window it is the same.')
  const asked = await withOtherWebs(page)
  await openAs(page, 'ines', '/manage')
  const form = formWith('')
  delete form.pages[0]!.blocks[0]!.video
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: 'Bloque: Cómo será' }).click()
  const properties = page.locator('.editor__props')
  await properties.getByRole('button', { name: 'Añadir vídeo' }).click()
  const [url, title] = [properties.getByLabel('Dirección'), properties.getByLabel('De qué trata')]
  await expect(url).toBeFocused()
  await expect(properties.getByText('Sin dirección todavía')).toBeVisible()
  await expect(page.getByText('Guardado', { exact: false }).first()).toBeVisible()

  // What is missing is said before it is published, and leads to its field.
  await page.goto(`/manage/${slug}/publish`)
  await expect(page.getByRole('link', { name: /No dice de qué trata su vídeo/ })).toBeVisible()
  await page.getByRole('link', { name: /A su vídeo le falta la dirección/ }).click()
  await expect(url).toBeFocused()
  await url.fill('vimeo.com/1084537')
  await expect(properties.getByText('Tiene que empezar por «https://»')).toBeVisible()
  await url.fill('https://vimeo.com/1084537')
  await expect(properties.getByText('Se ve en el formulario')).toBeVisible()
  await title.fill('Un paseo por el edificio')
  await expectAccessible(page)
  const video = page.locator('.editor__form .video')
  await expect(video).toContainText('Un paseo por el edificio')
  await expect(video).toContainText('Está en vimeo.com.')
  expect(asked).toEqual([])

  await properties.getByRole('button', { name: 'Quitar' }).click()
  await expect(properties.getByRole('button', { name: 'Añadir vídeo' })).toBeFocused()
  await expect(video).toHaveCount(0)
})
