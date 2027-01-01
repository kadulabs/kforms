import { expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

const labels = [
  'Aula',
  'Día y hora',
  'Motivo',
  'Personas',
  'Teléfono',
  'Material',
  'Limpieza',
  'Observaciones',
]

/** The table of a form of Inés with many questions, and two submissions. */
async function receive(page: Page) {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = labels.map((label, index) => ({
    ...newQuestion('text'),
    id: `q${index}`,
    label,
  }))
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const headers = origin(page)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers,
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  for (const which of ['roble', 'abeto']) {
    const sent = await page.request.post(`/api/forms/${slug}/submissions`, {
      headers: { ...headers, 'x-forwarded-for': '198.51.183.3' },
      data: {
        version: 1,
        key: randomUUID(),
        answers: Object.fromEntries(labels.map((label, index) => [`q${index}`, `${label} ${which}`])),
        isAnonymous: false,
      },
    })
    expect(sent.status()).toBe(201)
  }
  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('table')).toBeVisible()
}
const open = (page: Page) => page.getByRole('button', { name: /^Columnas/ })
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Columnas de la tabla' })
const titles = (page: Page) => page.getByRole('columnheader')

test('who looks at the answers sees only the columns that it wants', async ({ page, isMobile }) => {
  await receive(page)
  await expect(titles(page)).toHaveText(['Número', 'Fecha', ...labels])
  await open(page).click()
  await expect(dialog(page).getByRole('searchbox')).toBeFocused()
  await expect(dialog(page).getByRole('checkbox', { checked: true })).toHaveCount(labels.length + 1)
  await expectAccessible(page, 'dialog')
  await dialog(page).getByRole('button', { name: 'Quitar todas' }).click()
  await expect(dialog(page).getByRole('checkbox', { checked: true })).toHaveCount(0)
  await dialog(page).getByRole('checkbox', { name: 'Fecha' }).check()
  await dialog(page).getByRole('checkbox', { name: 'Teléfono' }).check()
  // Only the ones that are found.
  await dialog(page).getByRole('searchbox').fill('ma')
  await dialog(page).getByRole('button', { name: 'Marcar todas' }).click()
  await dialog(page).getByRole('button', { name: 'Guardar' }).click()
  await expect(dialog(page)).toBeHidden()
  await expect(titles(page)).toHaveText(['Número', 'Fecha', 'Teléfono', 'Material'])
  await expect(open(page)).toBeFocused()
  await expect(open(page)).toHaveAccessibleName('Columnas 3 de 9')
  await expectAccessible(page)
  const first = page.getByRole('row').nth(1)
  await expect(first).toContainText('Teléfono abeto')
  await expect(first).not.toContainText('Aula abeto')
  if (isMobile) await expect(first.getByRole('cell', { name: 'Material abeto' })).toBeVisible()

  // It is like that the next time, and what is not seen is also found.
  await page.reload()
  await expect(titles(page)).toHaveCount(4)
  await page.getByRole('searchbox').fill('Aula roble')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('1 de 2 respuestas')

  await open(page).click()
  await dialog(page).getByRole('button', { name: 'Marcar todas' }).click()
  await dialog(page).getByRole('button', { name: 'Guardar' }).click()
  await expect(titles(page)).toHaveCount(labels.length + 2)
  await expect(open(page)).toHaveAccessibleName('Columnas')
})

test('they are not in the order of a column that is no longer seen', async ({ page, isMobile }) => {
  await receive(page)
  if (isMobile) await page.getByLabel('Ordenar').selectOption({ label: 'Por «Motivo», al revés' })
  else {
    const title = titles(page).filter({ hasText: 'Motivo' })
    await title.getByRole('button').click()
    await expect(title).toHaveAttribute('aria-sort', 'ascending')
    await title.getByRole('button').click()
  }
  await expect(page).toHaveURL(/sort=q2/)
  await expect(page.getByRole('row').nth(1)).toContainText('Motivo roble')
  await open(page).click()
  await dialog(page).getByRole('checkbox', { name: 'Motivo' }).uncheck()
  await dialog(page).getByRole('button', { name: 'Guardar' }).click()
  await expect(titles(page)).toHaveCount(labels.length + 1)
  await expect(page).not.toHaveURL(/sort=/)
  await expect(page.getByRole('row').nth(1)).toContainText('Aula abeto')
})

test('if it cannot be kept, it is said and it can be tried again', async ({ page }) => {
  await receive(page)
  await page.route('**/columns', (route) => route.abort(), { times: 1 })
  await open(page).click()
  await dialog(page).getByRole('checkbox', { name: 'Aula' }).uncheck()
  await dialog(page).getByRole('button', { name: 'Guardar' }).click()
  await expect(dialog(page).getByText('No se ha podido')).toBeVisible()
  await dialog(page).getByRole('button', { name: 'Guardar' }).click()
  await expect(dialog(page)).toBeHidden()
  await expect(titles(page)).toHaveCount(labels.length + 1)
})
