import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'

const institution = 'Universidad de Ejemplo'
const drawing = (width: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 10"><path d="M0 0h${width}v10H0z"/></svg>`

/** As if the installation had them: the other tests use the same server at the same time. */
async function pretendBrand(page: Page, color: string, width: number, isOnDark = false) {
  const logo = { address: '/brand/logo/pretend', ratio: width / 10, hasName: width >= 25, isOnDark }
  await page.route('/api/installation', (route) => route.fulfill({ json: { institution, logo, links: {} } }))
  await page.route(logo.address, (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: drawing(width) }),
  )
  await page.route('/brand/style.css', (route) =>
    route.fulfill({ contentType: 'text/css', body: `:root:root { --brand: ${color}; }` }),
  )
}

test('a logo with the name inside is alone, and it is read all the same', async ({ page }) => {
  await pretendBrand(page, '#ffdf6b', 35)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: institution })).toBeVisible()
  await expect(page.getByRole('img', { name: institution })).toBeVisible()
  await expect(page.getByText(institution, { exact: true })).toHaveCount(0)
  await expectAccessible(page)
})

test('the name is next to a shield, and it is read only once', async ({ page }) => {
  await pretendBrand(page, '#7b1e3a', 10)
  await page.goto('/material-audiovisual')
  await expect(page.getByRole('link', { name: institution, exact: true })).toHaveText(institution)
  await expect(page.getByRole('img', { name: institution })).toHaveCount(0)
  await expectAccessible(page)
})

for (const [name, color, onIt] of [
  ['light', '#ffdf6b', 'rgb(0, 0, 0)'],
  ['dark', '#7b1e3a', 'rgb(255, 255, 255)'],
  ['neither one nor the other', '#e8590c', 'rgb(0, 0, 0)'],
] as const)
  test(`with a colour that is ${name}, everything can be read`, async ({ page }) => {
    await pretendBrand(page, color, 35, true)
    await page.goto('/material-audiovisual')
    const next = page.getByRole('button', { name: 'Siguiente' })
    await expect(next).toBeVisible()
    const colors = await next.evaluate((button) => {
      // As the browser paints it, whatever way it is written.
      const { backgroundColor, color: text } = getComputedStyle(button)
      const painter = document.createElement('canvas').getContext('2d')!
      return [backgroundColor, text].map((value) => {
        painter.fillStyle = value
        painter.fillRect(0, 0, 1, 1)
        return `rgb(${painter.getImageData(0, 0, 1, 1).data.slice(0, 3).join(', ')})`
      })
    })
    const [red, green, blue] = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16))
    expect(colors).toEqual([`rgb(${red}, ${green}, ${blue})`, onIt])
    await next.click()
    await expect(page.getByText(/Hay \d+ respuestas que corregir/)).toBeVisible()
    await expectAccessible(page)
  })
