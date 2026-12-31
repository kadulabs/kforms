import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, newOption, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'

/** The policy of the server says it only there. */
const failIfRefused = (page: Page) =>
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy')) throw new Error(message.text())
  })

function aForm(changes: Partial<Form['pages'][0]['blocks'][0]['questions'][0]> = {}): Form {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    {
      ...newQuestion('choice'),
      label: '¿Cuánto es?',
      options: [newOption('Uno'), newOption('Dos')],
      ...changes,
    } as Form['pages'][0]['blocks'][0]['questions'][0],
  ]
  return form
}

const box = (page: Page) => page.getByRole('dialog', { name: 'Fórmula' })
const math = (page: Page) => box(page).getByLabel('Escríbela')
const aloud = (page: Page) => box(page).getByLabel('Cómo se lee en voz alta')
const tool = (page: Page, name: string) =>
  page.getByRole('toolbar').getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true })

async function edit(page: Page, form = aForm()): Promise<string> {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: /\. Una opción$/ }).click()
  return slug
}

test.describe('in the editor', () => {
  test.skip(({ isMobile }) => isMobile)
  test.beforeEach(({ page }) => {
    failIfRefused(page)
  })

  test('one is written with the buttons, and who answers sees it', async ({ page }) => {
    const slug = await edit(page)
    await field(page, 'Pregunta').click()
    await page.keyboard.press('End')
    await page.keyboard.type(' Mira: ')
    await tool(page, 'Fórmula').click()
    await expect(math(page)).toBeFocused()
    await expectAccessible(page)
    await box(page).getByRole('button', { name: 'Fracción' }).click()
    // The first gap is selected, and the tabulator goes to the next one.
    await page.keyboard.type('n + 1')
    await page.keyboard.press('Tab')
    await box(page).getByRole('tab', { name: 'Griegas' }).click()
    await box(page).getByRole('button', { name: 'Pi', exact: true }).click()
    await expect(math(page)).toHaveValue('\\frac{n + 1}{\\pi}')
    await expect(aloud(page)).toHaveValue('fracción de numerador n más 1 y denominador pi')
    // What a button writes is undone as anything else.
    await page.keyboard.press('Control+z')
    await expect(math(page)).toHaveValue('\\frac{n + 1}{□}')
    await page.keyboard.press('Control+y')
    await expect(math(page)).toHaveValue('\\frac{n + 1}{\\pi}')
    await box(page).getByText('En su propia línea').click()
    await box(page).getByRole('button', { name: 'Poner la fórmula' }).click()
    await expect(box(page)).toBeHidden()
    // It goes on being written after it.
    await page.keyboard.type(' ¿Es entero?')
    await expect(field(page, 'Pregunta')).toHaveText(
      /^¿Cuánto es\? Mira: .*fracción de numerador n más 1 y denominador pi ¿Es entero\?$/,
    )
    await expectAccessible(page)

    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
    await page.goto(`/manage/${slug}/publish`)
    await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
    await expect(page.getByText('Publicada la versión 1')).toBeVisible()
    await page.goto(`/${slug}`)
    const question = page.getByRole('group', {
      name: '¿Cuánto es? Mira: fracción de numerador n más 1 y denominador pi ¿Es entero?',
    })
    await expect(question.locator('math mfrac')).toBeVisible()
    await expectAccessible(page)
  })

  test('with the keyboard, the one that there is is chosen, changed and removed', async ({ page }) => {
    await edit(
      page,
      aForm({
        label: 'Con x al cuadrado, ¿cuánto es?',
        format: { label: [{ from: 4, to: 17, math: 'x^2' }] },
      }),
    )
    const question = field(page, 'Pregunta')
    await question.click({ position: { x: 5, y: 10 } })
    await page.keyboard.press('Home')
    for (let step = 0; step < 5; step += 1) await page.keyboard.press('ArrowRight')
    await expect(question.locator('.formula--chosen')).toBeVisible()
    await expect(tool(page, 'Negrita')).toBeDisabled()
    await page.keyboard.press('Enter')
    await expect(math(page)).toHaveValue('x^2')
    await expect(math(page)).toBeFocused()
    await page.keyboard.type(' + 1')
    // Nobody had changed how it is read, so it goes with it.
    await expect(aloud(page)).toHaveValue('x al cuadrado más 1')
    await aloud(page).fill('equis al cuadrado más uno')
    await math(page).fill('x^3')
    await expect(box(page).getByText(/^La fórmula ha cambiado/)).toBeVisible()
    await expect(aloud(page)).toHaveValue('equis al cuadrado más uno')
    await aloud(page).fill('')
    await expect(aloud(page)).toHaveValue('x al cubo')
    await math(page).press('Enter')
    await expect(question).toHaveText(/^Con .*x al cubo, ¿cuánto es\?$/)

    // Escape leaves it as it was.
    await question.locator('.formula').click()
    await expect(math(page)).toHaveValue('x^3')
    await page.keyboard.type('4')
    await page.keyboard.press('Escape')
    await expect(box(page)).toBeHidden()
    await expect(question).toBeFocused()
    await expect(question).toContainText('x al cubo')
    await page.keyboard.press('Delete')
    await expect(question).toHaveText('Con , ¿cuánto es?')
    await page.keyboard.press('Control+z')
    await expect(question).toContainText('x al cubo')
    await question.locator('.formula').click()
    await box(page).getByRole('button', { name: 'Quitar la fórmula' }).click()
    await expect(question).toHaveText('Con , ¿cuánto es?')
  })

  test('what is wrong is said when it is not being written any more', async ({ page }) => {
    await edit(page)
    await field(page, 'Pregunta').click()
    await tool(page, 'Fórmula').click()
    await box(page).getByRole('button', { name: 'Poner la fórmula' }).click()
    await expect(box(page).getByText('Escribe la fórmula.')).toBeVisible()
    await math(page).fill('2 + ')
    await expect(box(page).getByText('Escribe la fórmula.')).toBeHidden()
    await math(page).pressSequentially('\\raiz{3}')
    await expect(box(page).getByText('No existe «\\raiz». Prueba con «\\sqrt».')).toBeVisible()
    await expect(box(page).getByText('Así estaba antes del error.')).toBeVisible()
    await expect(math(page)).toHaveAttribute('aria-invalid', 'true')
    await expectAccessible(page)
    await box(page).getByRole('button', { name: 'Poner la fórmula' }).click()
    await expect(math(page)).toBeFocused()
    // What is still to be filled is selected.
    await math(page).fill('\\sqrt{□}')
    await box(page).getByRole('button', { name: 'Poner la fórmula' }).click()
    await expect(box(page).getByText(/^Error: Queda un hueco por rellenar/)).toBeVisible()
    await page.keyboard.type('3')
    await expect(math(page)).toHaveValue('\\sqrt{3}')
    await math(page).press('Enter')
    await expect(box(page)).toBeHidden()
  })

  test('in an option, and copied to another one', async ({ page }) => {
    await edit(page)
    const option = field(page, 'Opción 1')
    await option.fill('')
    await option.press('Alt+F10')
    await tool(page, 'Fórmula').click()
    await expect(box(page).getByText('Dónde va')).toBeHidden()
    await math(page).fill('\\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}')
    await math(page).press('Enter')
    await expect(option).toHaveText(/matriz de 2 filas: 1, 0; 0, 1$/)
    await expect(page.getByRole('radio', { name: 'matriz de 2 filas: 1, 0; 0, 1' })).toHaveCount(1)
    await option.press('Control+a')
    await option.press('Control+c')
    await field(page, 'Opción 2').fill('')
    await field(page, 'Opción 2').press('Control+v')
    await expect(field(page, 'Opción 2').locator('.formula')).toHaveText(/matriz de 2 filas: 1, 0; 0, 1$/)
  })
})

test('the ones that do not fit move sideways, and the page does not', async ({ page, isMobile }) => {
  failIfRefused(page)
  await page.goto('/prueba-nivel')
  const long = page.getByRole('textbox', { name: /^La suma de los primeros cuadrados es suma desde k/ })
  await expect(long).toBeVisible()
  await expect(page.locator('math')).toHaveCount(13)
  await expect(page.getByRole('radio', { name: '2 x entre x' })).toHaveCount(1)
  await expectAccessible(page)
  const width = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(width).toBeLessThanOrEqual(0)
  const formula = page.getByRole('group', { name: /^suma desde k igual a 1/ })
  await expect(formula).toHaveCount(isMobile ? 1 : 0)
  if (!isMobile) return
  await formula.focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => formula.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
})

test('in the editor, what is written before it can be drawn also waits', async ({ page, isMobile }) => {
  test.skip(isMobile)
  await page.route(/\/assets\/draw-.*\.js$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500))
    await route.continue()
  })
  await edit(page)
  await field(page, 'Pregunta').click()
  await page.keyboard.press('Control+a')
  await tool(page, 'Fórmula').click()
  await math(page).fill('\\frac{1}{2}')
  await math(page).press('Enter')
  await expect(box(page)).toBeHidden()
  await expect(field(page, 'Pregunta')).toHaveText(/1 entre 2$/)
})

test('without what draws them, how they are read is what is seen', async ({ page }) => {
  await page.route(/\/assets\/draw-.*\.js$/, (route) => route.abort())
  await page.goto('/prueba-nivel')
  await expect(
    page.getByText('¿Cuántas soluciones reales tiene x al cuadrado menos 4 x más 5 igual a 0?'),
  ).toBeVisible()
})
