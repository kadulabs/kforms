// A text that has to be accepted: it can be read whole, and nobody accepts another one without knowing it.
import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const lines = Array.from({ length: 12 }, (_, index) => `- La regla número ${index + 1}.`)
const rules = (text: string): Question => ({
  id: 'rules',
  type: 'consent',
  label: 'He leído las bases y las acepto',
  help: text,
  required: true,
})
const photos: Question = { id: 'photos', type: 'consent', label: 'Podéis publicar fotos en las que salgo' }
const formWith = (title: string, text: string): Form => ({
  ...newForm(title),
  pages: [
    {
      id: 'p1',
      title: 'La solicitud',
      blocks: [
        {
          id: 'b1',
          questions: [{ id: 'name', type: 'text', label: 'Nombre' }, rules(text), photos],
        },
      ],
    },
  ],
})

async function publishAgain(page: Page, slug: string, form: Form) {
  const address = `/api/manage/forms/${slug}`
  const headers = origin(page)
  const saved = await page.request.put(`${address}/draft`, { data: { form, revision: 1 }, headers })
  const { revision } = (await saved.json()) as { revision: number }
  const published = await page.request.post(`${address}/versions`, { data: { revision }, headers })
  expect(published.status()).toBe(201)
}

test('the rules of a call are read and accepted, and again if they change', async ({ page }) => {
  const title = aTitle()
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, formWith(title, ['Las bases:', ...lines].join('\n')), [])
  await page.goto(`/${slug}#rules=true&name=Ana`)
  // Not even a link accepts something for another person.
  const box = page.getByRole('checkbox', { name: 'He leído las bases y las acepto' })
  await expect(page.getByLabel('Nombre')).toHaveValue('Ana')
  await expect(box).not.toBeChecked()
  await expect(box).toHaveAccessibleDescription('Leer el texto entero')
  await expectAccessible(page)
  const last = page.getByText('La regla número 12.')
  await expect(last).not.toBeInViewport()
  await page.getByRole('button', { name: 'Leer el texto entero' }).click()
  await last.scrollIntoViewIfNeeded()
  await expect(last).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Plegar el texto' })).toHaveAttribute('aria-expanded', 'true')

  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByText('Para enviar el formulario, marca esta casilla.').first()).toBeVisible()
  await expectAccessible(page)
  await box.check()
  await page.reload()
  await expect(box).toBeChecked()

  // They are others while it is being answered.
  await publishAgain(page, slug, formWith(title, 'Ahora sólo hay una regla.'))
  await page.reload()
  await expect(page.getByLabel('Nombre')).toHaveValue('Ana')
  await expect(box).not.toBeChecked()
  await expect(box).toHaveAccessibleDescription('Ahora sólo hay una regla.')
  await box.check()
  await page.getByRole('button', { name: 'Enviar' }).click()
  const number = await page.locator('.receipt__number').textContent()

  await page.goto(`/manage/${slug}/submissions/${number}`)
  const answer = page.locator('.answer').filter({ hasText: 'He leído las bases' })
  await expect(answer).toContainText('Aceptado')
  await expect(answer).toContainText('Ahora sólo hay una regla.')
  await expect(page.locator('.answer').filter({ hasText: 'Podéis publicar' })).toContainText('Sin responder')
  await expectAccessible(page)
  await page.goto(`/manage/${slug}/results`)
  await expect(page.getByText('Lo ha aceptado 1 persona.')).toBeVisible()
})

test('it is added with its text, and it has to be accepted unless it is said', async ({ page, isMobile }) => {
  test.skip(isMobile, 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, formWith(aTitle(), 'Una regla.'), [])
  await page.goto(`/manage/${slug}/edit`)
  const canvas = page.getByRole('region', { name: /^Página: / })
  await canvas.getByText('Añadir pregunta al final').click()
  await canvas.getByRole('button', { name: /^Aceptar un texto / }).click()
  await page.getByLabel('Junto a la casilla', { exact: true }).fill('Me comprometo a devolverlo')
  await page.getByLabel('Texto que se acepta', { exact: true }).fill('En el plazo que se diga.')
  await expect(canvas.getByText('En el plazo que se diga.')).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /^Obligatoria(?! sólo)/ })).toBeChecked()
  await expectAccessible(page)
})
