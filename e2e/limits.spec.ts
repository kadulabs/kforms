// A limit that is what has been answered to another question.
import { expect, type Page, test } from '@playwright/test'
import {
  dayIn,
  formatDay,
  newForm,
  newQuestion,
  type Question,
  type QuestionTypeName,
} from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const ask = (type: QuestionTypeName, id: string, label: string, more: object = {}) =>
  ({ ...newQuestion(type), id, label, ...more }) as Question

function trip(more: object = {}) {
  const form = newForm(aTitle())
  const [page] = form.pages
  page!.title = 'El viaje'
  page!.blocks[0]!.questions = [
    ask('date', 'leaves', '¿Qué día sales?'),
    ask('number', 'nights', '¿Cuántas noches?'),
    ask('date', 'returns', '¿Qué día vuelves?', more),
  ]
  return form
}

test('the day to go back depends on the one to go', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, trip({ min: { question: 'leaves', plus: 1 } }), [])
  await page.goto(`/${slug}`)
  const [leaves, returns] = [page.getByLabel('¿Qué día sales?'), page.getByLabel('¿Qué día vuelves?')]
  await leaves.fill('2027-03-10')
  await returns.fill('2027-03-10')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByText('La primera fecha posible es el 11/03/2027.').first()).toBeVisible()
  await expectAccessible(page)
  // It is the other one that was wrong.
  await leaves.fill('2027-03-09')
  await leaves.blur()
  await expect(page.getByText('La primera fecha posible')).toHaveCount(0)
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).toHaveURL(/\/sent$/)

  await page.goto(`/manage/${slug}/share/paper`)
  await expect(page.getByText('Como pronto, 1 día después del día de la 1.')).toBeVisible()
})

const inDays = (days: number) => dayIn('Europe/Madrid', new Date(Date.now() + days * 86_400_000))

test('a day from the one when it is answered', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, trip({ min: { today: true, plus: 15 } }), [])
  await page.goto(`/${slug}`)
  await page.getByLabel('¿Qué día vuelves?').fill(inDays(13))
  await page.getByLabel('¿Cuántas noches?').focus()
  await expect(page.getByText('La primera fecha posible es el').first()).toBeVisible()
  await page.getByLabel('¿Qué día vuelves?').fill(inDays(16))
  await expect(page.getByText('La primera fecha posible es el')).toHaveCount(0)
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).toHaveURL(/\/sent$/)
  // What was sent, that is folded.
  await expect(page.getByText(formatDay(inDays(16)))).toBeAttached()

  await page.goto(`/manage/${slug}/share/paper`)
  await expect(
    page.getByText('Como pronto, 15 días después del día en que rellenas esta hoja.'),
  ).toBeVisible()
})

const properties = (page: Page) => page.getByRole('main').locator('#properties')
const pick = (page: Page, name: string) =>
  page
    .getByRole('region', { name: /^Página: / })
    .getByRole('button', { name })
    .click()

test.describe('in a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'It is edited in a computer')

  test('to compare an answer with another one', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, trip())
    await page.goto(`/manage/${slug}/edit`)
    const fields = properties(page)
    // Before it there is no other number.
    await pick(page, '¿Cuántas noches?. Número')
    await expect(fields.getByLabel('Mínimo')).toBeVisible()
    await expect(fields.getByRole('button', { name: 'No menor que otro número' })).toHaveCount(0)
    // With a day there is always the one when it is answered.
    await pick(page, '¿Qué día sales?. Fecha')
    await fields.getByRole('button', { name: 'No antes que otra fecha' }).click()
    const source = fields.getByLabel('Se compara con')
    await expect(source).toBeFocused()
    await expect(source.locator('option')).toHaveText(['El día en que se responde'])
    await fields.getByLabel('Margen').selectOption('Días después')
    await fields.getByLabel('Cuántos').fill('15')
    await expect(fields.getByText('Si se responde el 10/03/2027, vale desde el 25/03/2027.')).toBeVisible()
    await expectAccessible(page)

    await pick(page, '¿Qué día vuelves?. Fecha')
    await fields.getByRole('button', { name: 'No antes que otra fecha' }).click()
    const least = fields.getByRole('group', { name: 'No antes que otra fecha' })
    await expect(least.getByLabel('Se compara con')).toBeFocused()
    await expect(least.getByLabel('Se compara con').locator('option')).toHaveText([
      'El día en que se responde',
      '¿Qué día sales?',
    ])
    await expect(least.getByLabel('Se compara con')).toHaveValue('leaves')
    await expect(least).toContainText('Si allí se pone el 10/03/2027, aquí vale desde el 10/03/2027.')
    await expect(fields.getByLabel('Desde')).toHaveCount(0)
    await expect(fields.getByLabel('Hasta')).toBeVisible()

    await least.getByLabel('Margen').selectOption('Días después')
    await least.getByLabel('Cuántos').fill('2')
    await expect(least).toContainText('aquí vale desde el 12/03/2027.')
    await least.getByLabel('Margen').selectOption('Días antes')
    await expect(least).toContainText('aquí vale desde el 08/03/2027.')
    await expect(least.getByLabel('Cuántos')).toHaveValue('2')
    await fields.getByLabel('Mensaje propio').fill('No puedes volver antes de salir.')
    await expectAccessible(page)

    // From the other one, to what it limits.
    await pick(page, '¿Qué día sales?. Fecha')
    await expect(fields.getByText('Su respuesta es el límite de')).toBeVisible()
    await fields.getByRole('button', { name: '¿Qué día vuelves?' }).click()
    await expect(page.getByRole('button', { name: '¿Qué día vuelves?. Fecha' })).toBeFocused()

    await least.getByRole('button', { name: /^Quitar el límite/ }).click()
    await expect(fields.getByLabel('Desde')).toBeFocused()
    await expect(least).toHaveCount(0)
    await page.getByRole('button', { name: 'Deshacer' }).click()
    await expect(least).toBeVisible()
  })

  test('if the other one goes after, it is said in its place', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const form = trip({ max: { question: 'leaves' } })
    form.pages[0]!.blocks[0]!.questions.reverse()
    const slug = await createForm(page, form)
    await page.goto(`/manage/${slug}/publish`)
    await page.getByRole('link', { name: 'Depende de una pregunta que está después' }).click()
    const most = properties(page).getByRole('group', { name: 'No después que otra fecha' })
    await expect(most.getByLabel('Se compara con')).toBeFocused()
    await expect(most).toContainText('está después')
    await expectAccessible(page)
  })
})
