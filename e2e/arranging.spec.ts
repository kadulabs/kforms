import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { origin } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { answersOf, library, publish } from './survey.ts'

const part = (page: Page, number: number) => page.getByRole('region', { name: `Apartado ${number}` })
const dialog = (page: Page) => page.getByRole('dialog')
const names = (page: Page, number: number) => part(page, number).locator('.arranging__name')
const charts = (page: Page) => page.getByRole('article').getByRole('heading')
const title = (page: Page) => page.getByRole('heading', { level: 2 })

/** To mark some, and to add them. */
async function add(page: Page, number: number, ...labels: string[]) {
  await part(page, number)
    .getByRole('button', { name: /^Añadir gráficos/ })
    .click()
  for (const name of labels)
    // oxlint-disable-next-line no-await-in-loop -- One after another, as somebody does.
    await dialog(page).getByRole('checkbox', { name }).check()
  await dialog(page).getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(dialog(page)).toHaveCount(0)
}

const publishSurvey = (page: Page) =>
  publish(
    page,
    library(),
    Array.from({ length: 12 }, (_, index) => answersOf(index)),
  )

test('somebody chooses what is seen first in the summary', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publishSurvey(page)
  await page.goto(`/manage/${slug}/results`)
  await page.getByRole('link', { name: 'Organizar' }).click()
  await expect(title(page)).toHaveText('Organizar el resumen')
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Añade al menos un gráfico.')).toBeVisible()
  await part(page, 1).getByLabel('Título').fill('Qué piensan')
  await part(page, 1)
    .getByRole('button', { name: /^Añadir gráficos/ })
    .click()
  await dialog(page).getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(dialog(page).getByText('Marca al menos uno.')).toBeVisible()
  await expectAccessible(page)
  await dialog(page).getByRole('button', { name: 'Cancelar' }).click()
  await add(page, 1, '¿Cómo la valoras?', '¿Qué cambiarías?')
  await add(page, 1, '¿Cómo la valoras?')
  await expect(names(page, 1)).toHaveText(['¿Cómo la valoras?', '¿Qué cambiarías?', '¿Cómo la valoras?'])
  // A text cannot be compared.
  await expect(part(page, 1).getByLabel('Comparar según')).toHaveCount(2)
  await part(page, 1).getByLabel('Comparar según').last().selectOption('¿Qué haces en la universidad?')
  const up = part(page, 1).getByRole('button', { name: 'Subir «¿Cómo la valoras?»' }).last()
  await up.click()
  await expect(names(page, 1)).toHaveText(['¿Cómo la valoras?', '¿Cómo la valoras?', '¿Qué cambiarías?'])
  await expect(page.getByText('está en el lugar 2 de 3 del apartado 1')).toBeAttached()

  // The last one goes to the next part.
  await page.getByRole('button', { name: 'Añadir un apartado' }).click()
  await part(page, 2).getByLabel('Título').fill('Quiénes son')
  await part(page, 1).getByRole('button', { name: 'Bajar «¿Qué cambiarías?»' }).click()
  await expect(names(page, 2)).toHaveText(['¿Qué cambiarías?'])
  await add(page, 2, 'Cuándo han llegado', '¿Qué estudias?')
  await part(page, 2).getByRole('button', { name: 'Quitar «¿Qué estudias?»' }).click()
  await expect(part(page, 2).getByRole('button', { name: /^Añadir gráficos/ })).toBeFocused()
  await expectAccessible(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

  // Nothing is lost without asking.
  await page.getByRole('link', { name: 'Cancelar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click()
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page).toHaveURL(`/manage/${slug}/results`)
  await expect(page.getByText(/^Guardado\. Así lo ve/)).toBeVisible()
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(['Qué piensan', 'Quiénes son'])
  await expect(charts(page)).toHaveText([
    '¿Cómo la valoras?',
    '¿Cómo la valoras?',
    '¿Qué cambiarías?',
    'Cuándo han llegado',
  ])
  const compared = page.getByRole('article', { name: '¿Cómo la valoras?' }).nth(1)
  await expect(compared.getByRole('columnheader').first()).toHaveText('¿Qué haces en la universidad?')
  await expect(compared.getByRole('rowheader')).toHaveCount(4)
  await expect(compared).toContainText('Según «¿Qué haces en la universidad?»')
  await expectAccessible(page)

  // All of it is still there, and what is counted does not change.
  await page.getByRole('article').first().getByRole('button', { name: '5', exact: true }).click()
  await expect(title(page)).toHaveText(/^\d+ de 12 respuestas$/)
  const some = await title(page).textContent()
  await page.getByRole('link', { name: 'Ver el resumen entero' }).click()
  await expect(page.getByRole('heading', { level: 3 }).first()).toHaveText('Sobre ti')
  await expect(title(page)).toHaveText(some!)
  await page.getByRole('button', { name: 'Quitar filtros' }).first().click()
  await expect(title(page)).toHaveText('12 respuestas')
  await expect(page.getByRole('heading', { level: 3 }).first()).toHaveText('Sobre ti')
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Ver sólo los gráficos elegidos' }).click()
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(['Qué piensan', 'Quiénes son'])

  await page.getByRole('link', { name: 'Organizar' }).click()
  await expect(names(page, 2)).toHaveText(['¿Qué cambiarías?', 'Cuándo han llegado'])
  await page.getByRole('button', { name: 'Volver al resumen de siempre' }).click()
  await expect(page.getByText(/^El resumen vuelve a tener todas/)).toBeVisible()
  await expect(page.getByRole('heading', { level: 3 }).first()).toHaveText('Sobre ti')
  await expect(page.getByRole('link', { name: 'Ver sólo los gráficos elegidos' })).toHaveCount(0)
})

test('who only sees the summary sees it as somebody has arranged it', async ({ page, browser }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publishSurvey(page)
  const manage = `/api/manage/forms/${slug}`
  const headers = origin(page)
  const layout = {
    parts: [{ title: 'Lo que importa', charts: [{ question: 'nps' }, { question: 'change' }] }],
  }
  expect((await page.request.put(`${manage}/summary-layout`, { headers, data: layout })).status()).toBe(204)
  const member = { email: 'marcos@example.org', role: 'summary' }
  expect((await page.request.post(`${manage}/members`, { headers, data: member })).status()).toBe(200)

  const other = await (await browser.newContext()).newPage()
  await openAs(other, 'marcos', `/manage/${slug}`)
  await expect(other.getByRole('heading', { level: 3 })).toHaveText(['Lo que importa'])
  await expect(charts(other)).toHaveText(['¿La recomendarías?', '¿Qué cambiarías?'])
  await expect(other.getByText('Más enchufes')).toHaveCount(0)
  await expect(other.getByRole('link', { name: 'Organizar' })).toHaveCount(0)
  await expectAccessible(other)
  await other.goto(`/manage/${slug}/results/arrange`)
  await expect(other).toHaveURL(`/manage/${slug}/results`)
})
