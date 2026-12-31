import { expect, type Locator, type Page, test } from '@playwright/test'
import { type Form, newForm, type Told } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { choose, heading, send } from './settings.ts'
import { openAs } from './sign-in.ts'

const said = 'El hierro se funde a 1538 grados'
const why = 'Viene del latín'
const metals = (): Form => ({
  ...newForm(aTitle()),
  quiz: true,
  pages: [
    {
      id: 'page',
      title: 'Los metales',
      blocks: [
        {
          id: 'block',
          questions: [
            {
              id: 'liquid',
              type: 'choice',
              label: '¿Cuál es líquido en una habitación?',
              options: [
                { id: 'iron', label: 'El hierro' },
                { id: 'mercury', label: 'El mercurio' },
              ],
              points: 1,
              answerKey: { right: ['mercury'], messages: { iron: said } },
            },
            {
              id: 'conduct',
              type: 'choices',
              label: '¿Cuáles conducen la electricidad?',
              options: [
                { id: 'copper', label: 'El cobre' },
                { id: 'silver', label: 'La plata' },
                { id: 'glass', label: 'El vidrio' },
              ],
              points: 2,
              answerKey: { right: ['copper', 'silver'] },
            },
            {
              id: 'symbol',
              type: 'text',
              label: '¿Cómo se escribe el oro?',
              points: 0.5,
              answerKey: { right: ['Au'], explanation: why },
            },
            { id: 'group', type: 'text', label: 'Tu grupo' },
          ],
        },
      ],
    },
  ],
})

/** A questionnaire of Inés that receives submissions. */
async function publishQuiz(page: Page, form: Form, settings: { told?: Told; needsAccount?: boolean }) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const address = `/api/manage/forms/${slug}`
  const headers = origin(page)
  const published = await page.request.post(`${address}/versions`, { headers, data: { revision: 1 } })
  expect(published.status()).toBe(201)
  expect((await page.request.patch(address, { headers, data: settings })).status()).toBe(200)
  return slug
}

/** One wrong, one in part and one right: 1.5 points of 3.5. */
async function answer(page: Page) {
  await page.getByRole('radio', { name: 'El hierro' }).check()
  await page.getByRole('checkbox', { name: 'El cobre' }).check()
  await page.getByRole('textbox', { name: /^¿Cómo se escribe el oro/ }).fill('au')
  await page.getByRole('textbox', { name: 'Tu grupo' }).fill('B')
}
const answerTo = (page: Page, label: string): Locator => page.locator('.answer', { hasText: label })
const score = (page: Page) => page.locator('.score')

test('who sends a questionnaire sees its score, with what was right', async ({ page }) => {
  const slug = await publishQuiz(page, metals(), { told: 'everything' })
  await page.goto(`/${slug}`)
  await expect(page.getByRole('banner')).toContainText('3,5 puntos en total. Al enviar ves la tuya.')
  await answer(page)
  await send(page)

  await expect(heading(page).first()).toHaveText('Hemos recibido tu respuesta')
  await expect(score(page)).toContainText('1,5 de 3,5')
  await expect(score(page)).toContainText('1 acertada, 1 en parte y 1 no acertada.')
  const liquid = answerTo(page, '¿Cuál es líquido')
  await expect(liquid).toContainText('No acertada')
  await expect(liquid).toContainText('0 de 1 punto')
  await expect(liquid).toContainText(said)
  await expect(liquid).toContainText('Correcta: El mercurio')
  const conduct = answerTo(page, '¿Cuáles conducen')
  await expect(conduct).toContainText('En parte')
  await expect(conduct).toContainText('1 de 2 puntos')
  await expect(conduct).toContainText('Correctas: El cobre y La plata')
  const symbol = answerTo(page, '¿Cómo se escribe el oro')
  await expect(symbol).toContainText('Acertada')
  await expect(symbol).toContainText(why)
  await expect(answerTo(page, 'Tu grupo')).not.toContainText('punto')
  await expectAccessible(page)

  // Without an account, it is only there while the page is not left.
  await expect(page.getByText('cuando salgas no la podrás volver a ver')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Hemos recibido tu respuesta' })).toBeVisible()
  await expect(score(page)).toHaveCount(0)
  await expect(page.getByText(said)).toHaveCount(0)
})

test('who created it says what is known, also of what was already sent', async ({ page }) => {
  const slug = await publishQuiz(page, metals(), { needsAccount: true })
  await page.goto(`/${slug}`)
  await answer(page)
  await send(page)
  await expect(answerTo(page, '¿Cuál es líquido')).toContainText('No acertada')
  await expect(answerTo(page, '¿Cuál es líquido')).toContainText(said)
  await expect(page.getByText('Correcta:')).toHaveCount(0)
  await expect(page.getByText(why)).toHaveCount(0)

  await page.getByRole('main').getByRole('link', { name: 'Mis envíos' }).click()
  await expect(page.getByRole('region', { name: 'Tu nota' })).toContainText('1,5 de 3,5')
  await expect(page.getByText('Correcta:')).toHaveCount(0)
  await expectAccessible(page)
  const own = page.url()

  await page.goto(`/manage/${slug}/settings`)
  const told = page.getByRole('region', { name: 'Cuestionario' })
  const changes = page.getByRole('checkbox', { name: /^Se puede cambiar lo enviado/ })
  await expect(told.getByRole('radio', { name: /^Su nota y sus aciertos/ })).toBeChecked()
  // If not, it would be enough to try until all of them are right.
  await expect(changes).toBeDisabled()
  await expectAccessible(page)
  await choose(page, 'Todo', 'radio')
  await expect(told).toContainText('Guardado')
  await page.goto(own)
  await expect(answerTo(page, '¿Cuál es líquido')).toContainText('Correcta: El mercurio')

  await page.goto(`/manage/${slug}/settings`)
  await choose(page, 'Nada', 'radio')
  await expect(told).toContainText('Sí ve cuántos puntos vale cada pregunta.')
  await expect(changes).toBeEnabled()
  await page.goto(own)
  await expect(answerTo(page, '¿Cuál es líquido')).toContainText('El hierro')
  await expect(page.getByRole('region', { name: 'Tu nota' })).toHaveCount(0)
  await expect(page.getByText('No acertada')).toHaveCount(0)
})

test('the preview also has a score, of what is written in it', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, metals())
  await page.goto(`/manage/${slug}/preview/form`)
  await answer(page)
  await send(page)
  await expect(score(page)).toContainText('1,5 de 3,5')
  await expect(answerTo(page, '¿Cuáles conducen')).toContainText('1 de 2 puntos')
  await expect(page.getByText('Correcta:')).toHaveCount(0)
})
