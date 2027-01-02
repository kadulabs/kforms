import { expect, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'

test('the home page is of the university', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Formularios · Universidad de Ejemplo')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Universidad de Ejemplo')
  await expectAccessible(page)
})

test('the list leads to each form', async ({ page }) => {
  await page.goto('/')
  // There can be others, of the test that publishes one.
  await expect(page.getByRole('listitem').getByRole('link')).toContainText([
    'Ayudas para una estancia en otra universidad',
    'Encuesta sobre el comedor',
    'Encuesta sobre el edificio nuevo',
    'Encuesta sobre las prácticas de laboratorio',
    'Inscripción en la carrera popular',
    'Jornadas de ciencia en la calle',
    'Préstamo de material audiovisual',
    'Prueba de nivel de Matemáticas',
  ])
  await expect(page.getByText('Cámaras, sonido y proyección para una actividad.')).toBeVisible()
  await page.getByRole('link', { name: 'Préstamo de material audiovisual' }).click()
  await expect(page).toHaveURL('/material-audiovisual')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Préstamo de material audiovisual')
})

test('a page begins at its beginning, wherever the one before was', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 200 })
  const scrolled = () => page.evaluate(() => scrollY)
  await page.goto('/material-audiovisual')
  await page.getByRole('textbox').first().waitFor()
  await page.evaluate(() => scrollTo(0, 100))
  await expect.poll(scrolled).toBe(100)
  await page.goto('/encuesta-comedor')
  await page.getByRole('radio').first().waitFor()
  expect(await scrolled()).toBe(0)
  // But if it is loaded again, it stays as it was.
  await page.evaluate(() => scrollTo(0, 100))
  await page.reload()
  await page.getByRole('radio').first().waitFor()
  await expect.poll(scrolled).toBe(100)
  // Unless it is another visit.
  await page.goto('/material-audiovisual')
  await page.goto('/encuesta-comedor')
  await page.getByRole('radio').first().waitFor()
  expect(await scrolled()).toBe(0)
})

test('without forms, it says that there are none yet', async ({ page }) => {
  await page.route('/api/forms', (route) => route.fulfill({ json: { forms: [], sections: [] } }))
  await page.goto('/')
  await expect(page.getByText('Aquí todavía no hay formularios')).toBeVisible()
  await expectAccessible(page)
})

// The first one has the shape of the address of a form.
for (const address of ['/does-not-exist', '/does/not/exist'])
  test(`${address} does not exist, and leads to the home page`, async ({ page }) => {
    await page.goto(address)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta página no existe')
    await expect(page).toHaveTitle('Esta página no existe · Universidad de Ejemplo')
    await expectAccessible(page)
    await page.getByRole('main').getByRole('link', { name: 'Ir al inicio' }).click()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Formularios')
  })

test('if it cannot be loaded, it can be tried again', async ({ page }) => {
  await page.route('/api/installation', (route) =>
    route.fulfill({ status: 500, json: { error: 'internal' } }),
  )
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('No se ha podido cargar la página')
  await expectAccessible(page)
  await page.unroute('/api/installation')
  await page.getByRole('button', { name: 'Volver a intentarlo' }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Formularios')
})

test('nothing comes from another server, and the browser refuses nothing', async ({ page, baseURL }) => {
  const others: string[] = []
  const problems: string[] = []
  page.on('request', (request) => void (request.url().startsWith(baseURL!) || others.push(request.url())))
  page.on('console', (message) => void (message.type() === 'error' && problems.push(message.text())))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect({ others, problems }).toEqual({ others: [], problems: [] })
})
