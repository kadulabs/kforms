import { expect, type Locator, type Page, test } from '@playwright/test'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { choose, heading, send } from './settings.ts'
import { openAs } from './sign-in.ts'

const said = 'El hierro se funde a 1538 grados'
const why = 'Es el único metal que es líquido a 20 grados'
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
              label: '¿Cuál es líquido?',
              options: [
                { id: 'iron', label: 'El hierro' },
                { id: 'mercury', label: 'El mercurio' },
                { id: 'copper', label: 'El cobre' },
              ],
              points: 1,
              answerKey: { right: ['mercury'], messages: { iron: said }, explanation: why },
            },
            {
              id: 'melts',
              type: 'number',
              label: '¿A cuántos grados se funde el plomo?',
              points: 1,
              answerKey: { right: 327, margin: 2 },
            },
            {
              id: 'uses',
              type: 'matrix',
              label: '¿Para qué sirve cada uno?',
              rows: [
                { id: 'copper', label: 'El cobre' },
                { id: 'gold', label: 'El oro' },
                { id: 'tin', label: 'El estaño' },
              ],
              options: [
                { id: 'wires', label: 'Cables' },
                { id: 'rings', label: 'Anillos' },
                { id: 'solder', label: 'Soldar' },
              ],
              points: 3,
              answerKey: { right: { copper: 'wires', gold: 'rings', tin: 'solder' } },
            },
            { id: 'story', type: 'text', label: '¿Qué has aprendido?', multiline: true, points: 1 },
            { id: 'group', type: 'text', label: 'Tu grupo' },
          ],
        },
      ],
    },
  ],
})

const questionOf = (page: Page, label: string): Locator => page.locator('.question', { hasText: label })
const checkIn = (question: Locator) => question.getByRole('button', { name: /^Comprobar/ })
const told = (question: Locator) => question.locator('.attempt__said')

/** A questionnaire of Inés, to practise. */
async function publishPractice(page: Page) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, metals())
  const headers = origin(page)
  const address = `/api/manage/forms/${slug}`
  const published = await page.request.post(`${address}/versions`, { headers, data: { revision: 1 } })
  expect(published.status()).toBe(201)
  await page.goto(`/manage/${slug}/settings`)
  const practice = page.getByRole('checkbox', { name: /^Modo práctica/ })
  // Each answer says which one was the right one: that has to be chosen before.
  await expect(practice).toBeDisabled()
  await choose(page, 'Todo', 'radio')
  await choose(page, 'Modo práctica')
  await expect(page.getByText('Sirve para aprender, no para examinar.')).toBeVisible()
  await expectAccessible(page)
  return slug
}

test('who practises knows whether each answer is right, and can change it', async ({ page }) => {
  const slug = await publishPractice(page)
  await page.goto(`/${slug}`)
  await expect(page.getByText('Es un cuestionario para practicar')).toBeVisible()
  await expect(page.getByRole('banner')).toContainText('Cuenta lo que envíes al final.')

  const liquid = questionOf(page, '¿Cuál es líquido?')
  await checkIn(liquid).click()
  await expect(told(liquid)).toHaveText('Responde primero, y luego la compruebas.')
  await page.getByRole('radio', { name: 'El hierro' }).check()
  await expect(told(liquid)).toHaveText('')
  await checkIn(liquid).click()
  await expect(told(liquid)).toContainText('No acertada')
  await expect(told(liquid)).toContainText(said)
  // The right one is only for who asks for it: maybe it wants to try again.
  await expect(told(liquid)).not.toContainText(why)
  await expect(checkIn(liquid)).toBeFocused()
  await expect(checkIn(liquid)).toBeDisabled()
  await expectAccessible(page)

  await page.getByRole('radio', { name: 'El cobre' }).check()
  await expect(told(liquid)).toHaveText('Has cambiado la respuesta.')
  await liquid.getByRole('button', { name: /^Comprobar otra vez/ }).click()
  await expect(told(liquid)).toContainText('No acertada')
  await liquid.getByRole('button', { name: 'Ver la correcta' }).click()
  await expect(told(liquid)).toContainText('Correcta: El mercurio')
  await expect(told(liquid)).toContainText(why)
  await expect(page.locator('#right-liquid')).toBeFocused()

  await page.getByRole('radio', { name: 'El mercurio' }).check()
  await checkIn(liquid).click()
  await expect(told(liquid)).toContainText('Acertada')
  await expect(told(liquid)).toContainText(why)

  // What cannot be sent is not right nor wrong.
  const melts = questionOf(page, '¿A cuántos grados')
  await melts.getByRole('textbox').fill('mucho')
  await checkIn(melts).click()
  await expect(melts.locator('.question__error')).toBeVisible()
  await expect(told(melts)).toHaveText('')
  await melts.getByRole('textbox').fill('326')
  await checkIn(melts).click()
  await expect(told(melts)).toHaveText('Acertada')

  const uses = questionOf(page, '¿Para qué sirve')
  const pick = (row: string, option: string) =>
    uses.getByRole('radiogroup', { name: row }).getByRole('radio', { name: option }).check()
  await pick('El cobre', 'Cables')
  await pick('El oro', 'Anillos')
  await pick('El estaño', 'Cables')
  await checkIn(uses).click()
  await expect(told(uses)).toContainText('En parte')
  await expect(told(uses)).toContainText('Tienes bien 2 de 3. Mira otra vez «El estaño».')

  const story = questionOf(page, '¿Qué has aprendido?')
  await expect(checkIn(story)).toHaveCount(0)
  await expect(story).toContainText('No se puede comprobar: la corrige una persona cuando lo envías.')
  await expect(checkIn(questionOf(page, 'Tu grupo'))).toHaveCount(0)

  await send(page)
  await expect(heading(page).first()).toHaveText('Hemos recibido tu respuesta')
  await expect(page.locator('.score')).toContainText('4 de 6')
})

test('if it cannot be checked now, what is written stays', async ({ page }) => {
  const slug = await publishPractice(page)
  await page.goto(`/${slug}`)
  await page.getByRole('radio', { name: 'El hierro' }).check()
  await page.route('**/checks', (route) => route.abort())
  const liquid = questionOf(page, '¿Cuál es líquido?')
  await checkIn(liquid).click()
  await expect(told(liquid)).toHaveText('No se ha podido comprobar. Prueba otra vez.')
  await page.unroute('**/checks')
  await checkIn(liquid).click()
  await expect(told(liquid)).toContainText('No acertada')
  await expect(page.getByRole('radio', { name: 'El hierro' })).toBeChecked()
})

test('the preview practises too, and with a time there is nothing to check', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'It is edited in a computer')
  const slug = await publishPractice(page)
  await page.goto(`/manage/${slug}/preview/form`)
  await page.getByRole('radio', { name: 'El hierro' }).check()
  const liquid = questionOf(page, '¿Cuál es líquido?')
  await checkIn(liquid).click()
  await expect(told(liquid)).toContainText(said)

  await page.goto(`/manage/${slug}/settings`)
  await page.getByRole('textbox', { name: 'Tiempo máximo para responder, en minutos' }).fill('20')
  await expect(page.getByText('Con tiempo máximo no se puede').first()).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /^Modo práctica/ })).not.toBeChecked()
  await page.goto(`/manage/${slug}/preview/form`)
  await page.getByRole('button', { name: 'Empezar' }).click()
  await expect(page.getByText('¿Cuál es líquido?')).toBeVisible()
  await expect(checkIn(page.getByRole('main'))).toHaveCount(0)
})
