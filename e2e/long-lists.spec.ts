// To choose from a list that nobody would read whole.
import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, newQuestion, type Option, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const subjects: Option[] = [
  ...['Álgebra', 'Análisis', 'Estadística', 'Física', 'Geometría', 'Lógica', 'Química', 'Topología'].flatMap(
    (name) =>
      ['I', 'II', 'III'].map((number) => ({
        id: `${name}-${number}`
          .normalize('NFKD')
          .replace(/[^\w-]/g, '')
          .toLowerCase(),
        label: `${name} ${number}`,
        description: number === 'I' ? 'Primer curso' : 'Segundo curso',
      })),
  ),
  { id: 'other', label: 'Otra', asksWhich: true },
]
const one = {
  ...newQuestion('choice'),
  id: 'main',
  label: '¿Cuál das este año?',
  options: subjects,
  dropdown: true,
} as Question
const several = {
  ...newQuestion('choices'),
  id: 'more',
  label: '¿Cuáles podrías dar?',
  options: subjects,
  dropdown: true,
  required: true,
} as Question

function teaching(...questions: Question[]): Form {
  const form = newForm(aTitle())
  const [page] = form.pages
  page!.title = 'Las asignaturas'
  page!.blocks[0]!.questions = questions
  return form
}
const field = (page: Page, name: string) => page.getByRole('combobox', { name })
const option = (page: Page, name: string) => page.getByRole('option', { name })

test('to look for one, and for several, with the mouse or a finger', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, teaching(one, several), [])
  await page.goto(`/${slug}`)
  const main = field(page, '¿Cuál das este año?')
  await main.click()
  await expect(page.getByRole('option')).toHaveCount(25)
  await expectAccessible(page)
  await main.fill('analisis segundo')
  await expect(page.getByRole('option')).toHaveCount(3)
  await expectAccessible(page)
  await option(page, 'Análisis III').click()
  await expect(main).toHaveValue('Análisis III')
  await expect(page.getByRole('listbox')).toHaveCount(0)

  // What is chosen is always in sight, and can be taken away.
  const more = field(page, '¿Cuáles podrías dar?')
  await more.fill('fis')
  await option(page, 'Física I Primer curso').click()
  await option(page, 'Física II Segundo curso').click()
  await more.fill('logica')
  await option(page, 'Lógica I Primer curso').click()
  const chosen = page.getByRole('list', { name: '3 elegidas' })
  await expect(chosen.getByRole('listitem')).toHaveText(['Física I', 'Física II', 'Lógica I'])
  await expect(option(page, 'Lógica I Primer curso')).toHaveAttribute('aria-selected', 'true')
  await more.blur()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await page.getByRole('button', { name: 'Quitar Física II' }).click()
  await expect(page.getByRole('button', { name: 'Quitar Lógica I' })).toBeFocused()
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).toHaveURL(/\/sent$/)
  await expect(page.getByText('Análisis III')).toBeAttached()
  await expect(page.getByText('Física I', { exact: true })).toBeAttached()
  await expect(page.getByText('Física II', { exact: true })).toHaveCount(0)
})

test('with the keyboard', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, teaching(one, several), [])
  await page.goto(`/${slug}`)
  const main = field(page, '¿Cuál das este año?')
  await main.focus()
  // It is not open until something is done.
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await page.keyboard.type('quim')
  await expect(option(page, 'Química I Primer curso')).toHaveClass(/finder__one--active/)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(main).toHaveValue('Química II')
  // Escape leaves it as it was.
  await page.keyboard.type('zoo')
  await expect(page.getByText('No hay ninguna con eso').first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(main).toHaveValue('Química II')
  // The only one that it can be is chosen also if nobody presses it. Blank, there is none.
  await main.fill('topologia iii')
  await page.keyboard.press('Tab')
  await expect(main).toHaveValue('Topología III')
  await main.fill('')
  await page.keyboard.press('Tab')
  await expect(main).toHaveValue('')

  const more = field(page, '¿Cuáles podrías dar?')
  await more.focus()
  await page.keyboard.type('otr')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await page.getByLabel('Otra: escribe cuál').fill('Zoología')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/sent$/)
  await expect(page.getByText('Otra: Zoología')).toBeAttached()
})

test('what is not answered is said in its field', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, teaching(several), [])
  await page.goto(`/${slug}`)
  await page.getByRole('button', { name: 'Enviar' }).click()
  const more = field(page, '¿Cuáles podrías dar?')
  await expect(more).toHaveAttribute('aria-invalid', 'true')
  await page.getByRole('link', { name: '¿Cuáles podrías dar?' }).click()
  await expect(more).toBeFocused()
  await expectAccessible(page)
})

test.describe('in a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'It is edited in a computer')

  test('a long list that is pasted can be closed', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, teaching({ ...several, dropdown: undefined } as unknown as Question))
    await page.goto(`/manage/${slug}/edit`)
    await page
      .getByRole('region', { name: /^Página: / })
      .getByRole('button', { name: '¿Cuáles podrías dar?. Varias opciones' })
      .click()
    const fields = page.getByRole('main').locator('#properties')
    await expect(fields.getByText('Son muchas', { exact: false })).toBeVisible()
    await fields.getByText('Al desplegar', { exact: true }).click()
    await expect(page.locator('.slot--chosen').getByRole('combobox')).toBeAttached()
    await expect(fields.getByText('Son muchas', { exact: false })).toHaveCount(0)
  })
})
