// To ask for an address of the university, or for a number with its zeros.
import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, newQuestion, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const email = { ...newQuestion('email'), id: 'email', label: 'Correo de la universidad' } as Question
const card = { ...newQuestion('text'), id: 'card', label: 'Número del carné' } as Question

function asking(...questions: Question[]): Form {
  const form = newForm(aTitle())
  const [page] = form.pages
  page!.title = 'Tus datos'
  page!.blocks[0]!.questions = questions
  return form
}

const choose = (page: Page, name: string) =>
  page
    .getByRole('region', { name: /^Página: / })
    .getByRole('button', { name })
    .click()
const saved = (page: Page) => page.waitForResponse((r) => r.url().endsWith('/draft') && r.ok())

test('what is not as it has to be is said, and the rest arrives', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(
    page,
    asking(
      { ...email, pattern: { rule: 'ends', texts: ['example.org'] } } as Question,
      { ...card, pattern: { rule: 'digits' }, minLength: 9, maxLength: 9 } as Question,
    ),
    [],
  )
  await page.goto(`/${slug}`)
  const [address, number] = [page.getByLabel('Correo de la universidad'), page.getByLabel('Número del carné')]
  await expect(number).toHaveAttribute('inputmode', 'numeric')
  await address.fill('ana@another-example.org')
  await number.fill('A123')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByText('Tiene que acabar en «example.org».').first()).toBeVisible()
  await expect(page.getByText('Escribe sólo cifras.').first()).toBeVisible()
  await expectAccessible(page)

  await address.fill('ana@students.example.org')
  await number.fill('001 234 567')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).toHaveURL(/\/sent$/)
  await expect(page.getByText('001234567')).toBeAttached()
})

test.describe('in a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'It is edited in a computer')

  test('it is chosen from a list, and said with its own texts', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, asking(email, card))
    await page.goto(`/manage/${slug}/edit`)
    const fields = page.getByRole('main').locator('#properties')
    const rule = fields.getByLabel('Qué se admite')

    await choose(page, 'Número del carné. Texto')
    await expect(fields.getByLabel('Mensaje propio')).toHaveCount(0)
    await rule.selectOption('Lo que empiece por…')
    const first = fields.getByRole('textbox', { name: 'Texto 1' })
    await first.fill('TFG-')
    await first.press('Enter')
    await expect(fields.getByRole('textbox', { name: 'Texto 2' })).toBeFocused()
    await page.keyboard.type('TFM-')
    await expectAccessible(page)
    await fields.getByLabel('Mensaje propio').fill('Mira tu carné.')
    // What was written is not lost by looking at another one.
    await rule.selectOption('Sólo cifras')
    await expect(first).toHaveCount(0)
    await rule.selectOption('Lo que no lleve…')
    await expect(fields.getByRole('textbox', { name: 'Texto 2' })).toHaveValue('TFM-')
    await fields.getByRole('button', { name: 'Quitar «TFG-»' }).click()
    await expect(first).toBeFocused()
    await expect(first).toHaveValue('TFM-')

    // Of an address, only how it ends. Without saying it, it cannot be published.
    await choose(page, 'Correo de la universidad. Correo')
    await expect(rule.getByRole('option')).toHaveText(['Cualquier correo', 'Lo que acabe en…'])
    const draft = saved(page)
    await rule.selectOption('Lo que acabe en…')
    await draft
    await page.goto(`/manage/${slug}/publish`)
    await page.getByRole('link', { name: 'Falta escribir qué textos se admiten, o cuáles no' }).click()
    await expect(first).toBeFocused()
    const again = saved(page)
    await first.fill('@example.org')
    await again
    const { form } = await (await page.request.get(`/api/manage/forms/${slug}/draft`)).json()
    expect(form.pages[0].blocks[0].questions).toMatchObject([
      { pattern: { rule: 'ends', texts: ['@example.org'] } },
      { pattern: { rule: 'lacks', texts: ['TFM-'] }, message: 'Mira tu carné.' },
    ])
  })
})
