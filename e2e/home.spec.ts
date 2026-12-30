import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** What an automatic check can find of the level AA of WCAG 2.2, and that nothing is wider than the window. */
async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  expect(violations.map(({ id, nodes }) => ({ id, where: nodes.map(({ target }) => target) }))).toEqual([])
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
}

test('the home page is of the university', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Formularios · Universidad de Ejemplo')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Universidad de Ejemplo')
  await expect(page.getByText('Todavía no hay formularios publicados')).toBeVisible()
  await expectAccessible(page)
})

test('an address that does not exist leads to the home page', async ({ page }) => {
  await page.goto('/does/not/exist')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta página no existe')
  await expect(page).toHaveTitle('Esta página no existe · Universidad de Ejemplo')
  await expectAccessible(page)
  await page.getByRole('main').getByRole('link', { name: 'Ir al inicio' }).click()
  await expect(page).toHaveURL('/')
  await expect(page.getByText('Todavía no hay formularios publicados')).toBeVisible()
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
  await expect(page.getByText('Todavía no hay formularios publicados')).toBeVisible()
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
