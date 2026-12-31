import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { openOne, pointsOf, receive, receiveSheets, scoreIn, sheetQuestion } from './corrected.ts'

const part = (page: Page, name: string) => page.getByRole('article', { name, exact: true })
const row = (page: Page, question: string, name: string) =>
  part(page, question).getByRole('row').filter({ hasText: name })

test('the summary of a questionnaire has its scores, and which questions are difficult', async ({ page }) => {
  const slug = await receive(page, ['Pondría crema', 'Pondría agua', 'Echaría agua'])
  await openOne(page, 0)
  await pointsOf(page, 'Alguien se quema').fill('2')
  await expect(scoreIn(page).getByRole('status').last()).toHaveText('Guardado')
  await page.goto(`/manage/${slug}/results`)
  // The ones that are not finished are not in the average.
  await expect(page.getByText('Faltan 2 notas: tienen algo por corregir.')).toBeVisible()
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(['Las notas', 'Las quemaduras'])
  await expect(part(page, 'Reparto de las notas')).toContainText(/1 respuesta.*de 3, de media\s*3Mediana/)
  const hits = 'Aciertos de cada pregunta'
  await expect(row(page, hits, '¿Qué va primero?')).toContainText(/67\s%.*0\s%.*33\s%/)
  await expect(row(page, hits, 'Alguien se quema')).toContainText(/100\s%/)
  await expect(part(page, hits)).toContainText('sólo cuentan las que ya están corregidas')
  await expect(row(page, '¿Qué va primero?', 'El agua')).toContainText('Correcta')
  await expect(row(page, '¿Qué va primero?', 'La crema')).not.toContainText('Correcta')
  await expectAccessible(page)

  await page.getByRole('link', { name: 'Corregirlas' }).click()
  await expect(page.getByRole('heading', { level: 3, name: 'Alguien se quema' })).toBeVisible()
})

test('what is written is counted together if it says the same, and the right ones go first', async ({
  page,
}) => {
  const others = ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho']
  const slug = await receiveSheets(page, ['La hoja', 'la hoja.', 'FICHA', ...others])
  await page.goto(`/manage/${slug}/results`)
  // The first row is the one of the names of the columns.
  const rows = part(page, sheetQuestion).getByRole('row')
  await expect(rows.nth(1)).toContainText(/FICHA.*Correcta/)
  await expect(rows.nth(2)).toContainText(/La hoja.*2.*18\s%/)
  await expect(page.getByText('por corregir')).toHaveCount(0)
  await expectAccessible(page)
  await part(page, sheetQuestion).getByRole('link', { name: 'Ver también otras 2 distintas' }).click()
  await expect(page).toHaveURL(`/manage/${slug}/correct/sheet`)
})
