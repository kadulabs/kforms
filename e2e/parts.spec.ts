import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin, sendAsAnyone } from './new-form.ts'
import { openAs } from './sign-in.ts'

const faculties = ['Derecho', 'Ciencias', 'Educación', 'Medicina']
const choice = (label: string, id: string, labels: string[]) => ({
  ...newQuestion('choice'),
  id,
  label,
  options: labels.map((option, index) => ({ id: `${id}-${index}`, label: option })),
})

/** A request of Inés that asks the faculty, with one from each. */
async function receive(page: Page) {
  const form: Form = { ...newForm(aTitle()), request: true }
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('text'), id: 'who', label: 'Nombre' },
    choice('Facultad', 'faculty', faculties),
    choice('Turno', 'shift', ['Mañana', 'Tarde']),
  ]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const manage = `/api/manage/forms/${slug}`
  const headers = origin(page)
  const published = await page.request.post(`${manage}/versions`, { headers, data: { revision: 1 } })
  expect(published.status()).toBe(201)
  const numbers: string[] = []
  for (const [index, faculty] of faculties.entries()) {
    const answers = {
      who: `De ${faculty}`,
      faculty: { option: `faculty-${index}` },
      shift: { option: `shift-${index % 2}` },
    }
    // oxlint-disable-next-line no-await-in-loop -- One after another: their order is what is seen.
    numbers.push((await sendAsAnyone(page, slug, answers)).number)
  }
  return { slug, title: form.title, numbers }
}

const people = (page: Page) => page.getByRole('list', { name: /^Quién puede entrar/ }).getByRole('listitem')
const said = (page: Page, text: string | RegExp) => page.getByRole('group', { name: text })
const dialog = (page: Page) => page.getByRole('dialog')
const rows = (page: Page) => page.getByRole('table').getByRole('row')

test('somebody only sees the submissions with some answers', async ({ page, browser }) => {
  const { slug, numbers } = await receive(page)
  await page.goto(`/manage/${slug}/members`)
  await page.getByLabel('Añadir a una persona o a un grupo').fill('marcos@example.org')
  const role = page.getByRole('combobox', { name: 'Qué podrá hacer' })
  await role.selectOption('Ver sólo algunas')
  await expect(dialog(page)).toHaveAccessibleName('¿Qué respuestas podrá ver?')
  await expectAccessible(page)
  await dialog(page).getByRole('button', { name: 'Cancelar' }).click()
  await expect(role).toHaveValue('viewer')

  await role.selectOption('Ver sólo algunas')
  await dialog(page).getByRole('button', { name: 'Elegir' }).click()
  await expect(dialog(page).getByText('Marca al menos una.')).toBeVisible()
  await dialog(page).getByRole('checkbox', { name: 'Derecho' }).click()
  await dialog(page).getByRole('checkbox', { name: 'Educación' }).click()
  await dialog(page).getByRole('button', { name: 'Elegir' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.getByText('Facultad: Derecho, Educación')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Añadir' }).click()
  await expect(said(page, /ver sólo algunas respuestas/)).toBeFocused()
  await expect(people(page).nth(1)).toContainText('Facultad: Derecho, Educación')
  await expectAccessible(page)

  const other = await (await browser.newContext()).newPage()
  await openAs(other, 'marcos', `/manage/${slug}`)
  await expect(
    other.getByText('Sólo ves las que tienen «Derecho» o «Educación» en «Facultad».'),
  ).toBeVisible()
  await expect(other.getByRole('heading', { name: '2 respuestas' })).toBeVisible()
  await expect(rows(other)).toHaveCount(3)
  await expectAccessible(other)
  await other.getByRole('link', { name: 'Resumen' }).click()
  await expect(other.getByRole('link', { name: 'Presentar' })).toHaveCount(0)
  await expect(other.getByRole('heading', { name: '2 respuestas' })).toBeVisible()
  await expect(other.getByText('De Ciencias')).toHaveCount(0)
  await expectAccessible(other)
  const notIts = await other.request.get(`/api/manage/forms/${slug}/submissions/${numbers[1]}`)
  expect(notIts.status()).toBe(404)
  await other.goto(`/to-review?form=${slug}`)
  await expect(rows(other)).toHaveCount(3)

  // Another question, and then all of them.
  await people(page)
    .nth(1)
    .getByRole('button', { name: /^Cambiar lo que ve/ })
    .click()
  await expect(dialog(page).getByRole('checkbox', { name: 'Derecho' })).toBeChecked()
  await dialog(page).getByLabel('Según lo que se responda en').selectOption('Turno')
  await dialog(page).getByRole('checkbox', { name: 'Tarde' }).click()
  await dialog(page).getByRole('button', { name: 'Guardar' }).click()
  await expect(people(page).nth(1)).toContainText('Turno: Tarde')
  await other.goto(`/manage/${slug}`)
  await expect(other.getByText('Sólo ves las que tienen «Tarde» en «Turno».')).toBeVisible()
  await expect(rows(other).filter({ hasText: numbers[1]! })).toHaveCount(1)
  await expect(rows(other).filter({ hasText: numbers[0]! })).toHaveCount(0)

  await page.getByRole('button', { name: /^Quitar/ }).click()
  await said(page, /ya no puede entrar/)
    .getByRole('button', { name: 'Deshacer' })
    .click()
  await expect(people(page).nth(1)).toContainText('Turno: Tarde')
  await people(page).nth(1).getByRole('combobox').selectOption('viewer')
  await expect(said(page, /ahora puede ver las respuestas/)).toBeFocused()
  await expect(people(page).nth(1)).not.toContainText('Turno')
  await other.reload()
  await expect(rows(other)).toHaveCount(5)
  await expect(other.getByText(/^Sólo ves/)).toHaveCount(0)
})

test('without a question with options there is nothing to choose', async ({ page }) => {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), label: 'Aula' }]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/members`)
  const role = page.getByRole('combobox', { name: 'Qué podrá hacer' })
  await expect(role.getByRole('option')).toHaveText([
    'Ver sólo el resumen',
    'Ver las respuestas',
    'Editar y ver las respuestas',
  ])
})

test('somebody only sees what they say together', async ({ page, browser }) => {
  const { slug, numbers } = await receive(page)
  await page.goto(`/manage/${slug}/members`)
  await page.getByLabel('Añadir a una persona o a un grupo').fill('marcos@example.org')
  await page.getByRole('combobox', { name: 'Qué podrá hacer' }).selectOption('Ver sólo el resumen')
  await page.getByRole('button', { name: 'Añadir' }).click()
  await expect(said(page, /ver sólo el resumen de las respuestas/)).toBeFocused()
  await expect(people(page).nth(1).getByRole('combobox')).toHaveValue('summary')
  await expectAccessible(page)

  const other = await (await browser.newContext()).newPage()
  await openAs(other, 'marcos', '/manage')
  await expect(other.getByText('Sólo ves el resumen').first()).toBeVisible()
  await other.goto(`/manage/${slug}`)
  await expect(other).toHaveURL(new RegExp(`/manage/${slug}/results$`))
  await expect(other.getByRole('heading', { name: '4 respuestas' })).toBeVisible()
  const tabs = other.getByRole('navigation', { name: 'Este formulario' })
  await expect(tabs.getByRole('link')).toHaveText(['Resumen', 'Personas'])
  await expect(tabs.getByRole('link', { name: 'Resumen' })).toHaveAttribute('aria-current', 'page')
  await expect(other.getByRole('navigation', { name: 'Cómo ver las respuestas' })).toHaveCount(0)
  for (const name of ['Presentar', /^Revisar/]) await expect(other.getByRole('link', { name })).toHaveCount(0) // oxlint-disable-line no-await-in-loop -- A few.
  await expect(other.getByText('De Ciencias')).toHaveCount(0)
  await expect(other.getByText(/^Lo que han escrito sólo lo lee/)).toBeVisible()
  await expectAccessible(other)

  // Of only one or two, it would be what they have answered.
  await other.getByRole('button', { name: /^Mañana/ }).click()
  await expect(other.getByText(/^Hay menos de tres respuestas/)).toBeVisible()
  await expect(other.getByRole('heading', { name: 'Facultad' })).toHaveCount(0)
  await expectAccessible(other)
  await other.getByRole('button', { name: 'Quitar filtros' }).first().click()
  await other.getByLabel('Comparar según').selectOption('Turno')
  await expect(other.getByText(/^No están 2 grupos/).first()).toBeVisible()
  await expectAccessible(other)

  await other.goto(`/manage/${slug}/submissions/${numbers[1]}`)
  await expect(other.getByRole('heading', { name: '4 respuestas' })).toHaveCount(0)
  await expect(other.getByText('De Ciencias')).toHaveCount(0)
})
