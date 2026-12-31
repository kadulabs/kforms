import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, choose, heading, openAsMarcos, openSettings, send } from './settings.ts'
import { openAs } from './sign-in.ts'

const start = (page: Page) => page.getByRole('button', { name: 'Empezar' }).click()
const saved = (page: Page) => expect(page.locator('.saved')).toHaveText('Guardado')
const limit = (page: Page) => page.getByLabel('Tiempo máximo para responder, en minutos')

/** To answer it there are 30 minutes. */
async function setLimit(page: Page, minutes = 30) {
  await limit(page).fill(`${minutes}`)
  await expect(page.getByRole('region', { name: 'Cuándo' }).getByText('Guardado')).toBeVisible()
}
/** It has to be soon: the time of the server is the real one. */
async function closeIn(page: Page, slug: string, seconds: number) {
  const closesAt = new Date(Date.now() + seconds * 1000).toISOString()
  const options = { data: { closesAt }, headers: origin(page) }
  expect((await page.request.patch(`/api/manage/forms/${slug}`, options)).status()).toBe(200)
}
async function openAsAnyone(page: Page, slug: string) {
  const other = await (await page.context().browser()!.newContext()).newPage()
  await other.goto(`/${slug}`)
  return other
}

test('somebody answers in time, and goes on in another browser', async ({ page, browser }) => {
  const { slug } = await openSettings(page)
  await askForAccount(page)
  await limit(page).fill('nada')
  await expect(page.getByText('Escribe un número.')).toBeVisible()
  await setLimit(page)
  await expectAccessible(page)

  const other = await openAsMarcos(browser, slug)
  await expect(heading(other)).toHaveText('Tienes 30 minutos para responder')
  await expect(other.getByText('Respondes como Marcos Vidal')).toBeVisible()
  await expect(other.getByLabel('Aula')).toHaveCount(0)
  await expectAccessible(other)
  await other.getByRole('button', { name: 'Empezar' }).focus()
  await other.keyboard.press('Enter')
  await expect(heading(other)).toBeFocused()
  await expect(other.getByText('Te quedan 30 min de 30 min')).toBeVisible()
  await expectAccessible(other)
  await other.getByLabel('Aula').fill('La del fondo')
  await saved(other)

  const another = await openAsMarcos(browser, slug)
  await expect(another.getByLabel('Aula')).toHaveValue('La del fondo')
  await another.getByLabel('Aula').fill('La 3.1')
  await send(another)
  await expect(heading(another)).toHaveText('Hemos recibido tu respuesta')
  // What was open in the first one has already been sent, and it is told.
  await other.getByLabel('Aula').fill('La 3.2')
  await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')
  await expect(other.locator('.receipt__number')).toHaveText(
    (await another.locator('.receipt__number').textContent())!,
  )
  await other.getByRole('link', { name: 'Mis envíos' }).click()
  await expect(other.getByText('La 3.1')).toBeVisible()
})

test('when the time is over, what there is is sent', async ({ page }) => {
  const { slug } = await openSettings(page)
  await setLimit(page)
  await closeIn(page, slug, 200)
  const other = await openAsAnyone(page, slug)
  await expect(heading(other)).toHaveText('Tienes 3 minutos para responder')
  await expect(other.getByText(/^No llega a 30 minutos porque el formulario se cierra a la/)).toBeVisible()
  await start(other)
  await expect(other.locator('.time-left--short')).toBeVisible()
  await closeIn(page, slug, 6)
  await other.getByLabel('Aula').fill('La del fondo')
  await expect(other.locator('.time-left')).toHaveText(/^Te quedan \d s de 30 min$/)
  await expect(heading(other)).toHaveText('Se ha acabado el tiempo')
  await expect(heading(other)).toBeFocused()
  await expect(other.getByText('Hemos enviado lo que habías respondido.')).toBeVisible()
  await expectAccessible(other)
  const number = (await other.locator('.receipt__number').textContent())!

  await page.goto(`/manage/${slug}`)
  await page.getByRole('link', { name: number }).click()
  await expect(page.getByText('La del fondo')).toBeVisible()
  await expect(page.getByText('Se envió sola al acabarse el tiempo')).toBeVisible()
  await expectAccessible(page)
})

test('who comes back later knows that it was sent', async ({ page }) => {
  const { slug } = await openSettings(page)
  await setLimit(page)
  const other = await openAsAnyone(page, slug)
  await start(other)
  await other.getByLabel('Aula').fill('La del fondo')
  // It is closed before it has been saved.
  await other.goto('/')
  await closeIn(page, slug, 1)
  await page.waitForTimeout(1500)
  await other.goto(`/${slug}`)
  await expect(heading(other)).toHaveText('Se ha acabado el tiempo')
  await expect(other.locator('.only-printed')).toContainText('La del fondo')
  // It is only told once.
  await other.goto(`/${slug}`)
  await expect(heading(other)).toHaveText('Ya no recibe respuestas')
})

test('without a connection it goes on, and it is saved when it comes back', async ({ page }) => {
  const { slug } = await openSettings(page)
  await setLimit(page)
  const other = await openAsAnyone(page, slug)
  await start(other)
  await expect(other.getByLabel('Aula')).toBeVisible()
  await other.context().setOffline(true)
  await other.getByLabel('Aula').fill('La del fondo')
  await expect(other.locator('.saved')).toContainText('Sin guardar.')
  await expectAccessible(other)
  await other.context().setOffline(false)
  await saved(other)
  await other.reload()
  await expect(other.getByLabel('Aula')).toHaveValue('La del fondo')
  other.on('dialog', (dialog) => dialog.accept())
  await other.getByRole('button', { name: 'Borrar lo que he escrito' }).click()
  await expect(other.getByLabel('Aula')).toHaveValue('')
  await saved(other)
  await other.reload()
  await expect(other.getByLabel('Aula')).toHaveValue('')
})

test('what was written before there was a time limit is not lost', async ({ page }) => {
  const { slug } = await openSettings(page)
  const other = await openAsAnyone(page, slug)
  await other.getByLabel('Aula').fill('La del fondo')
  await setLimit(page)
  await send(other)
  await expect(other.getByText('Ahora hay un tiempo máximo para responder')).toBeVisible()
  await other.getByRole('button', { name: 'Recargar la página' }).click()
  await start(other)
  await expect(other.getByLabel('Aula')).toHaveValue('La del fondo')
  await send(other)
  await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')
})

test('without its name and only once, it goes on where it was begun', async ({ page, browser }) => {
  const { slug } = await openSettings(page)
  await askForAccount(page)
  for (const option of ['Una respuesta por persona', 'Respuestas anónimas']) await choose(page, option)
  await setLimit(page)
  await expect(page.getByText('Con respuestas anónimas no se puede: no se sabe')).toBeVisible()
  const other = await openAsMarcos(browser, slug)
  await start(other)
  await other.getByLabel('Aula').fill('La del fondo')
  await saved(other)
  const another = await openAsMarcos(browser, slug)
  await expect(heading(another)).toHaveText('Ya has empezado a responder')
  await expectAccessible(another)
  await other.reload()
  await expect(other.getByLabel('Aula')).toHaveValue('La del fondo')
  await send(other)
  await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')
})

test('its owner tries it as it will be', async ({ page }) => {
  const { slug } = await openSettings(page)
  await setLimit(page, 1)
  await page.goto(`/manage/${slug}/preview`)
  const trial = page.frameLocator('iframe')
  await expect(trial.getByText('Tienes 1 minuto para responder')).toBeVisible()
  await trial.getByRole('button', { name: 'Empezar' }).click()
  await expect(trial.locator('.time-left')).toHaveText(/^Te quedan \d\d s de 1 min$/)
  await trial.getByLabel('Aula').fill('La del fondo')
  await trial.getByRole('button', { name: 'Enviar' }).click()
  await expect(trial.getByText('Hemos recibido tu respuesta')).toBeVisible()
})

test('in a phone, the time and the steps are in the same strip', async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage()
  const form = newForm(aTitle())
  form.pages[0]!.title = 'La primera'
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), label: 'Aula' }]
  form.pages.push({ ...structuredClone(form.pages[0]!), id: 'second', title: 'La segunda' })
  form.pages[1]!.blocks[0] = { id: 'other', questions: [{ ...newQuestion('text'), label: 'Planta' }] }
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const headers = origin(page)
  await page.request.post(`/api/manage/forms/${slug}/versions`, { data: { revision: 1 }, headers })
  await page.request.patch(`/api/manage/forms/${slug}`, { data: { timeLimit: 90 }, headers })
  await page.goto(`/${slug}`)
  await start(page)
  await page.getByLabel('Aula').fill('La del fondo')
  await saved(page)
  await expect(page.locator('.time-left strong')).toHaveText('90 min')
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBeLessThanOrEqual(360)
  await expectAccessible(page)
})
