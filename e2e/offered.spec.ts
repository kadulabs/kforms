// The options of a question that depend on the answer to another one.
import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion, type Question, type QuestionTypeName } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const ask = (type: QuestionTypeName, id: string, label: string, more: object = {}) =>
  ({ ...newQuestion(type), id, label, ...more }) as Question
const buildings = [
  ['online', 'Por videoconferencia'],
  ['library', 'Biblioteca', 'north'],
  ['lab', 'Laboratorios', 'north'],
  ['hall', 'Aulario', 'south'],
] as const

function booking(isOffered = true) {
  const form = newForm(aTitle())
  const [page] = form.pages
  page!.title = 'La sala'
  page!.blocks[0]!.questions = [
    ask('choice', 'campus', '¿En qué campus?', {
      options: [
        { id: 'north', label: 'Campus norte' },
        { id: 'south', label: 'Campus sur' },
      ],
    }),
    ask('choice', 'building', '¿En qué edificio?', {
      required: true,
      ...(isOffered && { optionsBy: 'campus' }),
      options: buildings.map(([id, label, campus]) => ({
        id,
        label,
        ...(isOffered && campus && { onlyWith: [campus] }),
      })),
    }),
  ]
  return form
}

test('only the buildings of the campus can be chosen', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, booking(), [])
  await page.goto(`/${slug}`)
  const building = page.getByRole('group', { name: '¿En qué edificio?' })
  const offered = building.getByRole('radio')
  await expect(offered).toHaveCount(1)
  await page.getByRole('radio', { name: 'Campus norte' }).check()
  await expect(offered).toHaveCount(3)
  await page.getByRole('radio', { name: 'Laboratorios' }).check()
  await expectAccessible(page)

  // It is not of the other campus: it has to be chosen again.
  await page.getByRole('radio', { name: 'Campus sur' }).check()
  await expect(offered).toHaveCount(2)
  await expect(building.getByRole('radio', { checked: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByText('Falta responder esta pregunta').first()).toBeVisible()
  // What was chosen is there on coming back.
  await page.getByRole('radio', { name: 'Campus norte' }).check()
  await expect(page.getByRole('radio', { name: 'Laboratorios' })).toBeChecked()
  await page.getByRole('radio', { name: 'Campus sur' }).check()
  await page.getByRole('radio', { name: 'Aulario' }).check()
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).toHaveURL(/\/sent$/)
  await expect(page.getByText('Aulario')).toBeAttached()

  await page.goto(`/manage/${slug}/share/paper`)
  await expect(page.getByText('Si en la 1 has marcado «Campus norte»:')).toBeVisible()
  await expect(page.getByText('Si en la 1 has marcado «Campus sur»:')).toBeVisible()
  await expectAccessible(page)
})

const properties = (page: Page) => page.getByRole('main').locator('#properties')
const pick = (page: Page, name: string) =>
  page
    .getByRole('region', { name: /^Página: / })
    .getByRole('button', { name })
    .click()

test.describe('in a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'It is edited in a computer')

  test('to say which ones are offered with each answer', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const form = booking(false)
    const slug = await createForm(page, form)
    await page.goto(`/manage/${slug}/edit`)
    await pick(page, '¿En qué campus?. Una opción')
    const fields = properties(page)
    await expect(fields.getByRole('checkbox', { name: 'No siempre las mismas' })).toBeDisabled()
    await pick(page, '¿En qué edificio?. Una opción')
    await fields.getByRole('checkbox', { name: 'No siempre las mismas' }).check()
    const by = fields.getByRole('group', { name: 'No siempre las mismas' })
    await expect(by.getByLabel('Según qué pregunta')).toHaveValue('campus')
    await expect(page.locator('.slot--when .when')).toHaveText('Opciones según ¿En qué campus?')

    await by.getByText('Con «Campus norte»').click()
    for (const name of ['Biblioteca', 'Laboratorios'])
      await by.getByRole('checkbox', { name }).first().check()
    await by.getByText('Con «Campus sur»').click()
    await by.getByRole('checkbox', { name: 'Aulario' }).last().check()
    await expect(by.getByText('3 opciones')).toBeVisible()
    await expect(by.getByText('2 opciones')).toBeVisible()
    await expectAccessible(page)

    await expect(page.getByText('Guardado')).toBeVisible()
    const read = await page.request.get(`/api/manage/forms/${slug}/draft`, { headers: origin(page) })
    expect(JSON.stringify(await read.json())).toContain('"onlyWith":["north"]')

    // From the one that decides, it is seen what it decides.
    await pick(page, '¿En qué campus?. Una opción')
    await expect(fields.getByText('De esta pregunta dependen las opciones de')).toBeVisible()
    await fields.getByRole('button', { name: '¿En qué edificio?' }).click()
    await expect(by.getByLabel('Según qué pregunta')).toBeVisible()
  })
})
