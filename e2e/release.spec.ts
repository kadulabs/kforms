import { type Browser, expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { expectAccessible } from './accessible.ts'
import { pointsOf, receive, scoreIn } from './corrected.ts'
import { origin } from './new-form.ts'
import { choose, openAsMarcos } from './settings.ts'

/** Not a number: the one of a submission can also have it. */
const kinds = ['fría', 'templada', 'corriente', 'limpia']
/** Marcos answers so many times to a questionnaire of Inés, whose scores are for later. */
async function answerAsMarcos(page: Page, browser: Browser, total: number) {
  const slug = await receive(page, [])
  await page.goto(`/manage/${slug}/settings`)
  await choose(page, 'Quien entre con su cuenta', 'radio')
  await choose(page, 'Cuando publiques las notas', 'radio')
  const other = await openAsMarcos(browser, slug)
  await expect(other.getByText('La tuya se publica más adelante.')).toBeVisible()
  const numbers: string[] = []
  for (let index = 0; index < total; index += 1) {
    // oxlint-disable-next-line no-await-in-loop -- One after another: their order is what is seen.
    const sent = await other.request.post(`/api/forms/${slug}/submissions`, {
      headers: { ...origin(other), 'x-forwarded-for': '198.51.127.2' },
      data: {
        version: 1,
        key: randomUUID(),
        answers: { first: { option: 'water' }, burn: `Pondría agua ${kinds[index]}` },
        isAnonymous: false,
      },
    })
    expect(sent.status()).toBe(201)
    // oxlint-disable-next-line no-await-in-loop -- The same.
    numbers.push((await sent.json()).number)
  }
  const correct = async (number: string, points: number, comment?: string) => {
    const marked = await page.request.patch(`/api/manage/forms/${slug}/submissions/${number}/marks/burn`, {
      headers: origin(page),
      data: { points, ...(comment && { comment }) },
    })
    expect(marked.status()).toBe(200)
  }
  return { slug, other, numbers, correct }
}

const dialog = (page: Page) => page.getByRole('alertdialog')
const pick = (page: Page, number: string) =>
  page.getByRole('checkbox', { name: `Elegir la respuesta ${number}` })

test('the score of a person is published, with what is said of it', async ({ page, browser }) => {
  const { slug, other, numbers } = await answerAsMarcos(page, browser, 1)
  const [number] = numbers as [string]
  await other.goto(`/sent/${number}`)
  await expect(other.getByText('Tu nota todavía no se ha publicado.')).toBeVisible()
  await expect(other.getByText('Acertada')).toHaveCount(0)

  await page.goto(`/manage/${slug}/submissions/${number}`)
  await expect(scoreIn(page).getByRole('button', { name: 'Publicar su nota' })).toHaveCount(0)
  await page.getByRole('radio', { name: '1', exact: true }).check()
  await page.getByRole('button', { name: 'Añadir comentario a «Alguien se quema»' }).click()
  await page.keyboard.type('Falta avisar.')
  await page.getByRole('textbox', { name: 'Comentario de todo el cuestionario' }).fill('Bastante bien.')
  await scoreIn(page).getByRole('button', { name: 'Publicar su nota' }).click()
  await expect(dialog(page)).toContainText('verá su nota y sus aciertos, y tus comentarios.')
  await expectAccessible(page)
  await dialog(page).getByRole('button', { name: 'Publicar su nota' }).click()
  await expect(scoreIn(page)).toContainText('Nota publicada.')
  await expect(page.getByText('Su nota está publicada: verá en el momento')).toBeVisible()
  await expectAccessible(page)

  await other.reload()
  await expect(other.getByRole('region', { name: 'Tu nota' })).toContainText('2 de 3')
  await expect(other.getByRole('region', { name: 'Tu nota' })).toContainText('Bastante bien.')
  await expect(other.getByText('Falta avisar.')).toBeVisible()
  await expectAccessible(other)

  // What is changed now is seen at once.
  await pointsOf(page, 'Alguien se quema').fill('2')
  await expect(scoreIn(page)).toContainText('Guardado')
  await other.reload()
  await expect(other.getByRole('region', { name: 'Tu nota' })).toContainText('3 de 3')

  await page.getByRole('button', { name: 'Ocultar su nota' }).click()
  await dialog(page).getByRole('button', { name: 'Ocultar su nota' }).click()
  await expect(scoreIn(page)).toContainText('Nota ocultada.')
  await other.reload()
  await expect(other.getByText('Tu nota todavía no se ha publicado.')).toBeVisible()
})

test('some of the scores are published, and then all the others', async ({ page, browser }) => {
  const { slug, other, numbers, correct } = await answerAsMarcos(page, browser, 4)
  for (const number of numbers.slice(0, 3))
    // oxlint-disable-next-line no-await-in-loop -- One after another.
    await correct(number, 1)
  await page.goto(`/manage/${slug}`)
  const piles = page.getByRole('navigation', { name: 'Qué respuestas se ven' })
  await expect(piles.getByRole('link')).toHaveText([
    '4Todas',
    '1Por corregir',
    '3Sin publicar',
    '0Publicadas',
  ])
  await expect(pick(page, numbers[3]!)).toBeDisabled()
  await pick(page, numbers[0]!).check()
  const picked = page.getByRole('group', { name: 'Con las elegidas' })
  await expect(picked).toContainText('1 elegida')
  await expect(page.getByRole('button', { name: 'Publicar las notas' })).toHaveCount(0)
  await expectAccessible(page)
  await picked.getByRole('button', { name: 'Elegir las 3 sin publicar' }).click()
  await expect(picked).toContainText('3 elegidas')
  await pick(page, numbers[2]!).uncheck()
  await picked.getByRole('button', { name: 'Publicar 2 notas' }).click()
  await dialog(page).getByRole('button', { name: 'Publicar 2 notas' }).click()
  await expect(page.getByText('2 notas publicadas.')).toBeVisible()
  await expect(picked).toHaveCount(0)
  await expect(page.getByRole('cell', { name: 'Publicada' })).toHaveCount(2)

  await page.getByRole('button', { name: 'Publicar las notas' }).click()
  await expect(dialog(page)).toContainText('La que falta por corregir no se publica.')
  await dialog(page).getByRole('button', { name: 'Publicar su nota' }).click()
  await expect(piles.getByRole('link')).toHaveText([
    '4Todas',
    '1Por corregir',
    '0Sin publicar',
    '3Publicadas',
  ])
  await other.goto('/sent')
  const own = (number: string) => other.getByRole('row').filter({ hasText: number })
  await expect(own(numbers[0]!)).toContainText('Ya está tu nota')
  await expect(own(numbers[3]!)).toContainText('Tu nota todavía no se ha publicado')

  await page.getByRole('button', { name: 'Ocultar las notas' }).click()
  await dialog(page).getByRole('button', { name: 'Ocultar 3 notas' }).click()
  await expect(page.getByText('3 notas ocultadas.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Publicar las notas' })).toBeVisible()
})

test('only the ones that have been found are published', async ({ page, browser }) => {
  const { slug, numbers, correct } = await answerAsMarcos(page, browser, 2)
  await correct(numbers[0]!, 1)
  await correct(numbers[1]!, 2)
  await page.goto(`/manage/${slug}?search=agua+templada`)
  await page.getByRole('button', { name: 'Publicar las notas' }).click()
  await expect(dialog(page)).toContainText('Es la que contiene «agua templada».')
  await dialog(page).getByRole('button', { name: 'Publicar su nota' }).click()
  await expect(page.getByText('Nota publicada.')).toBeVisible()
  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('row').filter({ hasText: numbers[0]! })).toContainText('Sin publicar')
  await expect(page.getByRole('row').filter({ hasText: numbers[1]! })).toContainText('Publicada')
})

test('who can only see the answers corrects them, and does not publish the scores', async ({
  page,
  browser,
}) => {
  const slug = await receive(page, ['Pondría agua'])
  await page.goto(`/manage/${slug}/settings`)
  await choose(page, 'Quien entre con su cuenta', 'radio')
  const added = await page.request.post(`/api/manage/forms/${slug}/members`, {
    headers: origin(page),
    data: { role: 'viewer', email: 'marcos@example.org' },
  })
  expect(added.ok()).toBe(true)
  const other = await openAsMarcos(browser, slug)
  await other.goto(`/manage/${slug}`)
  await other
    .getByRole('link', { name: /^\w{4}-\w{4}$/ })
    .first()
    .click()
  await other.getByRole('radio', { name: '2', exact: true }).check()
  await expect(scoreIn(other)).toContainText('3 de 3')
  await expect(other.getByRole('button', { name: 'Publicar su nota' })).toHaveCount(0)
  await other.getByRole('link', { name: 'Volver a las respuestas' }).click()
  await expect(other.getByRole('cell', { name: 'Sin publicar' })).toBeVisible()
  await expect(other.getByRole('checkbox')).toHaveCount(0)
  await expect(other.getByRole('button', { name: 'Publicar las notas' })).toHaveCount(0)
})
