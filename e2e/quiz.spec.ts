import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

const secret = 'Se funde a 1535 grados'
const about = (title: string, changes: Partial<Form> = {}): Form => ({
  ...newForm(title),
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
                { id: 'copper', label: 'El cobre' },
              ],
            },
            { id: 'symbol', type: 'text', label: '¿Cómo se escribe el oro?' },
            { id: 'melts', type: 'number', label: '¿A cuántos grados se funde el plomo?' },
            { id: 'email', type: 'email', label: 'Tu correo' },
          ],
        },
      ],
    },
  ],
  ...changes,
})

const properties = (page: Page) => page.getByRole('region', { name: /^(Cuestionario|Pregunta de)/ })
const choose = (page: Page, label: RegExp) =>
  page.getByRole('main').getByRole('button', { name: label }).click()
const total = (page: Page) => page.getByRole('group', { name: 'Puntos' }).getByRole('status')
/** What is under a question in the editor. */
const keyOf = (page: Page, label: string) =>
  page.locator('.question', { hasText: label }).locator('.answer-key')

test('a form becomes a questionnaire, with its points and its right answers', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, about(aTitle()))
  await page.goto(`/manage/${slug}/edit`)
  const parts = page.getByRole('navigation', { name: 'Partes del formulario' })
  await parts.getByRole('button', { name: 'Cuestionario' }).click()
  await expect(properties(page)).toContainText('Las preguntas son las mismas.')
  await page.getByRole('checkbox', { name: /^Es un cuestionario/ }).check()
  await expect(total(page)).toHaveText('0 en total')
  // An address of email is not right or wrong.
  await expect(properties(page).locator('.points__row')).toHaveCount(3)
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Poner 1 punto a cada pregunta' }).click()
  await expect(total(page)).toHaveText('3 en total')
  await expect(parts.getByRole('button', { name: /^Cuestionario/ })).toContainText('3 puntos')
  const points = page.getByRole('textbox', { name: '¿Cuál es líquido en una habitación?' })
  await points.fill('2,555')
  await expect(properties(page)).toContainText('Con 2 decimales como mucho.')
  await points.fill('2,5')
  await expect(total(page)).toHaveText('4,5 en total')

  // From there, to the one that is still to be said.
  await expect(keyOf(page, '¿Cuál es líquido')).toHaveText('Falta marcar la correcta')
  await properties(page).getByRole('button', { name: 'Falta marcar la correcta' }).click()
  await expect(page.getByRole('checkbox', { name: 'Es correcta: «El hierro»' })).toBeFocused()
  await expect(properties(page)).toContainText('Si se queda así, la corrige una persona.')
  await page.getByRole('checkbox', { name: 'Es correcta: «El mercurio»' }).check()
  await expect(keyOf(page, '¿Cuál es líquido')).toHaveText('Correcta: El mercurio')
  await page.getByText('Mensajes y explicación').click()
  await page.getByRole('textbox', { name: 'No es correcta: El hierro' }).fill(secret)
  await expect(properties(page)).toContainText('1 mensaje')
  await expectAccessible(page)

  await choose(page, /^¿Cómo se escribe el oro\?/)
  await expect(keyOf(page, '¿Cómo se escribe el oro?')).toHaveText('La corrige una persona')
  await page.getByRole('radio', { name: /^Se corrige sola/ }).check()
  await expect(keyOf(page, '¿Cómo se escribe el oro?')).toHaveText('Falta escribir la correcta')
  await page.getByRole('textbox', { name: 'Respuesta correcta 1' }).fill('Au')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('textbox', { name: 'Respuesta correcta 2' })).toBeFocused()
  await page.keyboard.type('Aurum')
  await expect(keyOf(page, '¿Cómo se escribe el oro?')).toHaveText('Correcta: Au o Aurum')
  await page.getByRole('button', { name: 'Quitar «Au»' }).click()
  await expect(page.getByRole('textbox', { name: 'Respuesta correcta 1' })).toBeFocused()
  await expect(keyOf(page, '¿Cómo se escribe el oro?')).toHaveText('Correcta: Aurum')

  await choose(page, /^¿A cuántos grados/)
  await page.getByRole('textbox', { name: 'Respuesta correcta' }).fill('327,5')
  // If not, who answers could not write it.
  await expect(page.getByRole('textbox', { name: 'Decimales' })).toHaveValue('1')
  await page.getByRole('textbox', { name: 'Margen, si lo hay' }).fill('2')
  await expect(properties(page)).toContainText('Vale cualquier número de 325,5 a 329,5.')
  await page.getByRole('textbox', { name: 'Máximo' }).fill('300')
  await expect(properties(page)).toContainText('Nadie puede responderla')
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(properties(page)).toContainText('Vale cualquier número de 325,5 a 329,5.')

  await choose(page, /^¿Cuál es líquido/)
  await page.getByRole('checkbox', { name: 'Es correcta: «El mercurio»' }).uncheck()
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Publicar' }).click()
  const score = page.getByRole('region', { name: '1 cosa de la nota' })
  await expect(score).toContainText('Si se queda así, la corrige una persona.')
  await expect(page.getByRole('region', { name: 'Ajustes' })).toContainText(
    'Es un cuestionario de 4,5 puntos.',
  )
  await expectAccessible(page)
  await score.getByRole('link', { name: 'Falta marcar la correcta' }).click()
  await expect(page.getByRole('checkbox', { name: 'Es correcta: «El hierro»' })).toBeFocused()
})

test('without points it cannot be published', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, about(aTitle(), { quiz: true }))
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('link', { name: 'Es un cuestionario y ninguna pregunta tiene puntos' }).click()
  await expect(page.getByRole('checkbox', { name: /^Es un cuestionario/ })).toBeFocused()
})

test('who answers sees what each question is worth, and nothing of what is right', async ({ page }) => {
  const form = about(aTitle(), { quiz: true })
  const [liquid, symbol] = form.pages[0]!.blocks[0]!.questions
  Object.assign(liquid!, { points: 1, answerKey: { right: ['mercury'], messages: { iron: secret } } })
  Object.assign(symbol!, { points: 0.5, answerKey: { right: ['Au'], explanation: secret } })
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  const arrived = page.waitForResponse(`**/api/forms/${slug}`)
  await page.goto(`/${slug}`)
  const body = await (await arrived).text()
  expect(body).toContain('El mercurio')
  expect(body).not.toContain(secret)
  expect(body).not.toContain('answerKey')
  await expect(page.getByRole('group', { name: /^¿Cuál es líquido/ })).toContainText('1 punto')
  await expect(page.locator('.question', { hasText: '¿Cómo se escribe el oro?' })).toContainText('0,5 puntos')
  await expect(page.locator('.question', { hasText: 'Tu correo' })).not.toContainText('punto')
  await expectAccessible(page)
})
