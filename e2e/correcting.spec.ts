import { expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

const guide = 'Un punto por el agua y otro por avisar'
const burns = (): Form => ({
  ...newForm(aTitle()),
  quiz: true,
  pages: [
    {
      id: 'page',
      title: 'Las quemaduras',
      blocks: [
        {
          id: 'block',
          questions: [
            {
              id: 'first',
              type: 'choice',
              label: '¿Qué va primero?',
              options: [
                { id: 'water', label: 'El agua' },
                { id: 'cream', label: 'La crema' },
              ],
              points: 1,
              answerKey: { right: ['water'], messages: { cream: 'La crema guarda el calor' } },
            },
            {
              id: 'burn',
              type: 'text',
              label: 'Alguien se quema',
              multiline: true,
              points: 2,
              answerKey: { guide },
            },
          ],
        },
      ],
    },
  ],
})

/** With an answer for each text, the last one first. Only the ones that say «agua» have the first question right. */
async function receive(page: Page, texts: string[]) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, burns())
  const headers = origin(page)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers,
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  for (const burn of texts) {
    const first = { option: burn.includes('agua') ? 'water' : 'cream' }
    // oxlint-disable-next-line no-await-in-loop -- One after another: their order is what is seen.
    const sent = await page.request.post(`/api/forms/${slug}/submissions`, {
      headers: { ...headers, 'x-forwarded-for': '198.51.125.1' },
      data: { version: 1, key: randomUUID(), answers: { first, burn } },
    })
    expect(sent.status()).toBe(201)
  }
  await page.goto(`/manage/${slug}`)
  return slug
}

const pointsOf = (page: Page, question: string) =>
  page.getByRole('textbox', { name: `Puntos de «${question}»` })
const scoreIn = (page: Page) => page.getByRole('group', { name: 'La nota' })
/** In the order in which they are seen, that begins in 0. */
const open = async (page: Page, index: number) => {
  await page
    .getByRole('link', { name: /^\w{4}-\w{4}$/ })
    .nth(index)
    .click()
  await expect(scoreIn(page)).toBeVisible()
}

test('to correct what a person has to read, one submission after another', async ({ page, isMobile }) => {
  const slug = await receive(page, ['Pondría crema', 'Pondría agua', 'No lo sé'])
  const piles = page.getByRole('navigation', { name: 'Qué respuestas se ven' })
  await expect(piles.getByRole('link')).toHaveText(['3Todas', '3Por corregir', '0Corregidas'])
  await expect(page.getByRole('cell', { name: 'Falta 1' })).toHaveCount(3)
  await expectAccessible(page)

  await open(page, 0)
  await expect(scoreIn(page)).toContainText('0 de 3 por ahora')
  await expect(page.getByText(guide)).toBeVisible()
  await expect(page.getByText('La crema guarda el calor')).toHaveCount(0)
  await scoreIn(page).getByRole('button', { name: 'Falta 1 por corregir' }).click()
  await expect(pointsOf(page, 'Alguien se quema')).toBeFocused()
  await page.keyboard.type('0')
  await expect(scoreIn(page)).toContainText('0 de 3')
  await expect(scoreIn(page)).not.toContainText('por ahora')
  // With Enter, to the next submission. There, the points can already be written.
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: 'Siguiente por corregir' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Pondría agua')).toBeVisible()
  await expect(pointsOf(page, 'Alguien se quema')).toBeFocused()
  await page.keyboard.type('1,5')
  await expect(page.locator('.answer', { hasText: 'Alguien se quema' })).toContainText('En parte')
  await page.getByRole('button', { name: 'Añadir comentario a «Alguien se quema»' }).click()
  await page.keyboard.type('Falta avisar.')
  await page.getByRole('textbox', { name: 'Comentario de todo el cuestionario' }).fill('Bastante bien.')
  await expect(scoreIn(page)).toContainText('2,5 de 3')
  await expectAccessible(page)

  await scoreIn(page).getByRole('link', { name: 'Siguiente por corregir' }).click()
  await expect(page.getByText('Pondría crema')).toBeVisible()
  await page.getByRole('radio', { name: '2', exact: true }).check()
  await expect(pointsOf(page, 'Alguien se quema')).toHaveValue('2')
  await expect(scoreIn(page)).toContainText('No queda ninguna por corregir.')

  await page.getByRole('link', { name: 'Volver a las respuestas' }).click()
  await expect(piles.getByRole('link')).toHaveText(['3Todas', '0Por corregir', '3Corregidas'])
  await expect(page.locator('.table__score')).toHaveText(['0', '2,5', '2'])
  await piles.getByRole('link', { name: 'Por corregir' }).click()
  await expect(page.getByRole('heading', { name: 'No queda ninguna por corregir' })).toBeVisible()
  await page.getByRole('link', { name: 'Ver todas' }).click()
  if (isMobile) await page.getByLabel('Ordenar').selectOption({ label: 'Las notas más altas primero' })
  else await page.getByRole('button', { name: 'Nota de 3' }).click()
  await expect(page.locator('.table__score')).toHaveText(['2,5', '2', '0'])

  await page.goto(`/manage/${slug}`)
  await open(page, 1)
  await expect(page.getByRole('textbox', { name: 'Comentario a «Alguien se quema»' })).toHaveValue(
    'Falta avisar.',
  )
  await expect(page.getByRole('textbox', { name: 'Comentario de todo el cuestionario' })).toHaveValue(
    'Bastante bien.',
  )
})

test('the points that an answer has by itself can be changed, and go back', async ({ page }) => {
  await receive(page, ['Pondría crema'])
  await open(page, 0)
  const points = pointsOf(page, '¿Qué va primero?')
  await expect(points).toHaveValue('0')
  await points.fill('2')
  await expect(page.getByText('Tiene que estar entre 0 y 1.')).toBeVisible()
  await expect(scoreIn(page)).toContainText('0 de 3')
  await points.fill('0,')
  await expect(page.getByText('Tiene que estar')).toHaveCount(0)
  await points.fill('0,5')
  await expect(page.getByText('Lo has cambiado tú: antes, 0.')).toBeVisible()
  await expect(page.getByText('Correcta: El agua')).toBeVisible()
  await page.getByRole('button', { name: 'Volver a 0' }).click()
  await expect(points).toBeFocused()
  await expect(points).toHaveValue('0')
  // Blank while another one is written, and as it was if nobody writes it.
  await points.fill('')
  await expect(points).toHaveValue('')
  await points.blur()
  await expect(points).toHaveValue('0')
  await expect(page.getByText('Lo has cambiado tú')).toHaveCount(0)
})

test('what could not be kept is said, and can be tried again', async ({ page }) => {
  await receive(page, ['Pondría agua'])
  await open(page, 0)
  await page.route('**/marks/*', (route) => route.abort())
  await page.getByRole('radio', { name: '1', exact: true }).check()
  await expect(scoreIn(page).getByRole('alert')).toContainText('No se ha guardado.')
  await page.unroute('**/marks/*')
  await scoreIn(page).getByRole('button', { name: 'Probar otra vez' }).click()
  await expect(scoreIn(page).getByRole('status').last()).toHaveText('Guardado')
  await page.reload()
  await expect(pointsOf(page, 'Alguien se quema')).toHaveValue('1')
})
