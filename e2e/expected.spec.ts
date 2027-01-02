// What has arrived and what is missing, when one submission is awaited for each option of a question.
import { randomUUID } from 'node:crypto'
import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion, type Question, type QuestionTypeName } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const ask = (type: QuestionTypeName, id: string, label: string, more: object = {}) =>
  ({ ...newQuestion(type), id, label, ...more }) as Question
const degrees = { art: 'Historia del Arte', law: 'Derecho' }
const groups = {
  'art-1': 'Arte, primer curso',
  'art-2': 'Arte, segundo curso',
  'law-1': 'Derecho, primer curso',
  'law-2': 'Derecho, segundo curso',
  'law-3': 'Derecho, tercer curso',
}
type Group = keyof typeof groups

/** Who represents each group: one submission is awaited of each of them. */
function delegates(expected: 'any' | 'once' = 'any') {
  const form = newForm(aTitle())
  const [page] = form.pages
  page!.title = 'Quién representa al grupo'
  page!.blocks[0]!.questions = [
    ask('choice', 'degree', '¿De qué grado?', {
      required: true,
      options: Object.entries(degrees).map(([id, label]) => ({ id, label })),
    }),
    ask('choice', 'group', '¿De qué grupo?', {
      required: true,
      expected,
      optionsBy: 'degree',
      options: [
        ...Object.entries(groups).map(([id, label]) => ({ id, label, onlyWith: [id.split('-')[0]] })),
        { id: 'other', label: 'Otro', asksWhich: true },
      ],
    }),
    ask('text', 'name', '¿Cómo te llamas?'),
  ]
  return form
}
async function send(page: Page, slug: string, group: Group | 'other', text?: string) {
  const [degree] = group === 'other' ? ['law'] : group.split('-')
  const response = await page.request.post(`/api/forms/${slug}/submissions`, {
    data: {
      version: 1,
      key: randomUUID(),
      answers: { degree: { option: degree }, group: { option: group, ...(text && { text }) } },
      isAnonymous: false,
    },
    headers: { ...origin(page), 'x-forwarded-for': '198.51.100.109' },
  })
  expect(response.status()).toBe(201)
  return ((await response.json()) as { number: string }).number
}
const row = (page: Page, name: string) => page.getByRole('row', { name })
const counts = (page: Page) => page.getByRole('navigation', { name: 'Qué se ve de la lista' })

test('what is missing, and what is not needed', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, delegates(), [])
  const number = await send(page, slug, 'art-1')
  await send(page, slug, 'law-1')
  await send(page, slug, 'law-1')
  await send(page, slug, 'other', 'Erasmus')

  await page.goto(`/manage/${slug}`)
  await page.getByRole('link', { name: 'Qué falta' }).click()
  await expect(page.getByRole('heading', { name: 'Qué falta' })).toBeVisible()
  await expect(counts(page)).toHaveText(/3\s*Faltan\s*2 40.%\s*Han llegado\s*5\s*En la lista/)
  await expect(
    page.getByText('Hay 1 respuesta que dice algo que no está en la lista: Otro: Erasmus.'),
  ).toBeVisible()
  await expect(row(page, 'Derecho 1 de 3')).toBeVisible()
  await expect(row(page, 'Derecho, primer curso')).toHaveCount(0)
  await expectAccessible(page)

  // Its line presses it.
  await row(page, 'Derecho, tercer curso').click()
  const chosen = page.getByRole('group', { name: 'Con los elegidos' })
  await expect(chosen).toContainText('1 elegida')
  await chosen.getByRole('button', { name: 'No hace falta' }).click()
  const why = page.getByRole('dialog', { name: '¿«Derecho, tercer curso» no hace falta?' })
  await why.getByRole('button', { name: 'No hace falta' }).click()
  await expect(why.getByText('Escribe por qué no hace falta')).toBeVisible()
  await expectAccessible(page)
  await why.getByLabel('Por qué').fill('Este año no hay')
  await why.getByRole('button', { name: 'No hace falta' }).click()
  await expect(why).toBeHidden()
  await expect(page.getByText('«Derecho, tercer curso» ya no hace falta.')).toBeVisible()
  await expect(counts(page)).toHaveText(/2\s*Faltan\s*2 50.%\s*Han llegado\s*1\s*No hace falta\s*5/)

  await counts(page).getByRole('link', { name: 'En la lista' }).click()
  await expect(row(page, 'Derecho, tercer curso')).toContainText('Este año no hay Inés Robledo')
  await expect(row(page, 'Derecho 1 de 2')).toBeVisible()
  await expect(row(page, 'Derecho, primer curso').getByRole('link')).toHaveCount(2)
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByText('«Derecho, tercer curso» vuelve a hacer falta.')).toBeVisible()
  await expect(row(page, 'Derecho, tercer curso')).toContainText('Falta')

  await page.getByRole('searchbox', { name: 'Buscar en la lista' }).fill(number)
  await expect(row(page, 'Arte, primer curso')).toBeVisible()
  await expect(row(page, 'Derecho, primer curso')).toHaveCount(0)
  await row(page, 'Arte, primer curso').getByRole('link', { name: number }).click()
  await expect(page.getByRole('heading', { name: number })).toBeVisible()
})

test('what has arrived once cannot be chosen again', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, delegates('once'), [])
  await send(page, slug, 'law-2')
  await page.goto(`/${slug}`)
  await page.getByRole('radio', { name: 'Derecho' }).check()
  await expect(page.getByRole('radio', { name: 'Derecho, segundo curso Ya hay respuesta' })).toBeDisabled()
  await expect(page.getByRole('radio', { name: 'Derecho, primer curso' })).toBeEnabled()
  await expect(page.getByText(/Queda/)).toHaveCount(0)
  await expectAccessible(page)
})

test('who writes the form says that one is awaited of each', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The editor needs a wide window.')
  await openAs(page, 'ines', '/manage')
  const form = delegates()
  const [, question] = form.pages[0]!.blocks[0]!.questions
  const { expected: _expected, ...usual } = question as Question & { expected?: string }
  form.pages[0]!.blocks[0]!.questions[1] = usual as Question
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page
    .getByRole('region', { name: /^Página: / })
    .getByRole('button', { name: '¿De qué grupo?. Una opción' })
    .click()
  const properties = page.getByRole('main').locator('#properties')
  await properties.getByLabel('Esperar una respuesta de cada opción').check()
  await expect(properties.getByLabel('Limitar las plazas')).toBeVisible()
  await properties.getByLabel('Sólo una de cada').check()
  await expect(properties.getByLabel('Limitar las plazas')).toHaveCount(0)
  await expectAccessible(page)
  await expect(page.getByText(/^Guardado/)).toBeVisible()
})
