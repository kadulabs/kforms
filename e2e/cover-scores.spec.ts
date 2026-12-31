import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { receive } from './corrected.ts'

const cover = (page: Page) => page.getByRole('button', { name: 'Tapar las notas' })
const uncover = (page: Page) => page.getByRole('button', { name: 'Ver las notas' })
const scores = (page: Page) => page.locator('.table__score')

test('the scores of the table are covered, and this browser remembers it', async ({ page, isMobile }) => {
  const slug = await receive(page, ['Pondría crema', 'Pondría agua'])
  await expect(scores(page)).toHaveText(['1 por ahora', '0 por ahora'])
  await expect(page.getByText('No acertada:')).toHaveCount(1)
  const place = await cover(page).boundingBox()
  await cover(page).click()
  await expect(uncover(page)).toBeFocused()
  expect(await uncover(page).boundingBox()).toEqual(place)
  await expect(scores(page)).toHaveText(['•••Tapada', '•••Tapada'])
  // Neither what is right or wrong. What is still to be corrected does not say anything.
  await expect(page.getByText('No acertada:')).toHaveCount(0)
  await expect(page.getByRole('cell', { name: 'Falta 1' })).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Nota de 3' })).toHaveCount(0)
  if (isMobile) await expect(page.getByRole('combobox').getByRole('option', { name: /nota/i })).toHaveCount(0)
  await expectAccessible(page)

  await page.reload()
  await expect(scores(page).first()).toContainText('Tapada')
  // Not even the order says it.
  await page.goto(`/manage/${slug}?sort=quizScore`)
  await expect(page).toHaveURL(`/manage/${slug}`)
  await uncover(page).click()
  await expect(scores(page)).toHaveText(['1 por ahora', '0 por ahora'])
})

test('to present a questionnaire covers the scores of the tab that is behind', async ({
  page,
  context,
  isMobile,
}) => {
  test.skip(isMobile, 'It is presented with a computer')
  const slug = await receive(page, ['Pondría agua'])
  await expect(cover(page)).toBeVisible()
  const wall = await context.newPage()
  await wall.goto(`/manage/${slug}/present`)
  await expect(uncover(page)).toBeVisible()
  await expect(scores(page)).toContainText('Tapada')
})
