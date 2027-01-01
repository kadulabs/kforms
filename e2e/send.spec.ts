import { expect, type Page, type Route, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'

const submissions = '/api/forms/*/submissions'
const send = (page: Page) => page.getByRole('button', { name: 'Enviar' }).click()
const number = (page: Page) => page.locator('.receipt__number')
const aNumber = /^[2-9B-Z]{4}-[2-9B-Z]{4}$/

async function fillSurvey(page: Page) {
  await page.goto('/encuesta-comedor')
  await page.getByRole('radio', { name: 'Uno o dos' }).check()
  await page.getByLabel('¿Alguna idea?').fill('Más fruta')
}

async function fillRace(page: Page) {
  await page.goto('/carrera-popular')
  await page.getByLabel('Nombre y apellidos').fill('Inés Robledo')
  await page.getByLabel('Fecha de nacimiento').fill('2001-01-01')
  await page.getByLabel('Correo').fill('ines@example.org')
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('radio', { name: '10 kilómetros' }).check()
  await page.getByLabel('Talla de la camiseta').selectOption('M')
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Revisar y enviar')
}

test('a form is sent after its review, and the number is still there after loading the page again', async ({
  page,
}) => {
  await fillRace(page)
  await send(page)
  await expect(page).toHaveURL('/carrera-popular/sent')
  const heading = page.getByRole('heading', { level: 2 })
  await expect(heading).toHaveText('Hemos recibido tu respuesta')
  await expect(heading).toBeFocused()
  await expect(number(page)).toHaveText(aNumber)
  await expect(page.locator('time')).toHaveText(/^\d+ de \w+ de 20\d\d a las? \d+:\d\d$/)
  await expectAccessible(page)

  const before = await number(page).textContent()
  await page.reload()
  await expect(number(page)).toHaveText(before!)
  // It has been sent: neither the browser keeps it, nor the button to go back shows it.
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  await page.goto('/carrera-popular')
  await expect(page.getByLabel('Nombre y apellidos')).toHaveValue('')
})

test('a form with only one page is sent from there', async ({ page }) => {
  await page.goto('/encuesta-comedor')
  await expect(page.getByText('6 preguntas')).toBeVisible()
  await expect(page.getByText(/^Paso/)).toHaveCount(0)
  await send(page)
  await expect(page.getByRole('group', { name: 'Hay una respuesta que corregir' })).toBeFocused()
  await fillSurvey(page)
  await expectAccessible(page)
  await send(page)
  await expect(number(page)).toHaveText(aNumber)
})

test('if the answer is lost, to send it again gives the number of the first time', async ({ page }) => {
  let first: { number: string } | undefined
  await page.route(
    submissions,
    async (route: Route) => {
      first = (await (await route.fetch()).json()) as { number: string }
      await route.abort('connectionreset')
    },
    { times: 1 },
  )
  await fillSurvey(page)
  await send(page)
  await expect(page.getByRole('alert')).toContainText('No se ha podido enviar')
  await expect(page.getByLabel('¿Alguna idea?')).toHaveValue('Más fruta')
  await expectAccessible(page)

  // Also if the page is closed in the meantime.
  await page.reload()
  await send(page)
  await expect(number(page)).toHaveText(first!.number)
})

test('what is changed after a failure is not lost', async ({ page }) => {
  const keys: string[] = []
  await page.route(submissions, async (route) => {
    keys.push((route.request().postDataJSON() as { key: string }).key)
    await (keys.length === 1 ? route.abort() : route.continue())
  })
  await fillSurvey(page)
  await send(page)
  await expect(page.getByRole('alert')).toContainText('No se ha podido enviar')
  await page.getByLabel('¿Alguna idea?').fill('Más verdura')
  await send(page)
  await expect(number(page)).toHaveText(aNumber)
  expect(new Set(keys).size).toBe(2)
})

test('to press twice sends it once', async ({ page }) => {
  let requests = 0
  await page.route(submissions, async (route) => {
    requests++
    await new Promise((resolve) => setTimeout(resolve, 300))
    await route.continue()
  })
  await fillSurvey(page)
  await page.getByRole('button', { name: 'Enviar' }).dblclick()
  await expect(page.getByRole('button', { name: 'Enviando…' })).toBeFocused()
  await expect(number(page)).toHaveText(aNumber)
  expect(requests).toBe(1)
})

for (const [status, message] of [
  [429, 'Espera unos minutos'],
  [422, 'recarga la página'],
  [500, 'Comprueba tu conexión'],
] as const)
  test(`if the server answers ${status}, it says what to do, and nothing is lost`, async ({ page }) => {
    await page.route(submissions, (route) => route.fulfill({ status, json: { error: 'x' } }))
    await fillRace(page)
    await send(page)
    await expect(page.getByRole('alert')).toContainText(message)
    await expect(page.getByText('Inés Robledo')).toBeVisible()
  })

test('without having sent anything, the page of the number leads to the form', async ({ page }) => {
  await page.goto('/encuesta-comedor/sent')
  await expect(page).toHaveURL('/encuesta-comedor')
})
