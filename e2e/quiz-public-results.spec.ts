import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { receive } from './corrected.ts'
import { origin } from './new-form.ts'

const texts = (total: number, says: string) => Array.from({ length: total }, () => says)
const check = (page: Page, name: string) => page.getByRole('checkbox', { name })

test('the scores of a questionnaire are told without saying whose they are', async ({ page, isMobile }) => {
  const slug = await receive(page, [...texts(8, 'Pondría agua'), ...texts(6, 'Pondría crema')])
  await page.goto(`/manage/${slug}/public-results`)
  // Nobody has corrected them yet.
  await expect(check(page, 'Reparto de las notas')).toBeDisabled()
  await expect(page.getByText('Todavía no: a 14 notas les falta algo por corregir.')).toBeVisible()
  await expect(check(page, 'Aciertos de cada pregunta')).not.toBeChecked()
  await expect(check(page, 'Cuál es la correcta')).not.toBeChecked()
  await expect(page.getByText('quien no haya respondido la sabrá antes')).toBeVisible()
  await expectAccessible(page)

  const { submissions } = await (await page.request.get(`/api/manage/forms/${slug}/submissions`)).json()
  for (const [index, { number }] of submissions.entries()) {
    const address = `/api/manage/forms/${slug}/submissions/${number}/marks/burn`
    const data = { points: index % 2 }
    // oxlint-disable-next-line no-await-in-loop -- They are few, and the server is the one of the tests.
    expect((await page.request.patch(address, { data, headers: origin(page) })).status()).toBe(200)
  }
  await page.reload()
  const preview = page.frameLocator('iframe')
  await expect(preview.getByRole('article', { name: '¿Qué va primero?' })).toBeVisible()
  await expect(preview.getByText('Correcta')).toHaveCount(0)
  for (const name of ['Reparto de las notas', 'Aciertos de cada pregunta', 'Cuál es la correcta'])
    // oxlint-disable-next-line no-await-in-loop -- As a person does it.
    await check(page, name).check()
  await expect(preview.getByRole('article', { name: 'Reparto de las notas' })).toContainText('14 respuestas')
  await expect(preview.getByRole('row', { name: /El agua/ })).toContainText('Correcta')
  await page.getByRole('main').getByRole('button', { name: 'Publicar los resultados' }).click()
  await expect(page.getByText('Publicados. Ya los puede ver')).toBeVisible()

  const anybody = await (await page.context().browser()!.newContext()).newPage()
  await anybody.goto(`/${slug}/results`)
  await expect(anybody.getByRole('heading', { level: 2 })).toHaveText(['Las notas', 'Las quemaduras'])
  const hits = anybody.getByRole('article', { name: 'Aciertos de cada pregunta' })
  await expect(hits.getByRole('row').filter({ hasText: '¿Qué va primero?' })).toContainText(/8\s*57\s%/)
  await expect(hits.getByRole('row').filter({ hasText: 'Alguien se quema' })).toBeVisible()
  await expect(anybody.getByRole('row', { name: /El agua/ })).toContainText('Correcta')
  await expect(anybody.getByText(/Más (alta|baja)/)).toHaveCount(0)
  await expectAccessible(anybody)
  if (isMobile) expect(await anybody.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
