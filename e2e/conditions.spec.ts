// What appears with an amount, with a day or with several things at once.
import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion, type Question, type QuestionTypeName } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const ask = (type: QuestionTypeName, id: string, label: string, more: object = {}) =>
  ({ ...newQuestion(type), id, label, ...more }) as Question
const how = ask('choice', 'how', '¿Cómo vas?', {
  options: [
    { id: 'train', label: 'En tren' },
    { id: 'plane', label: 'En avión' },
  ],
})

function trip(showIf?: Question['showIf']) {
  const form = newForm(aTitle())
  const [page] = form.pages
  page!.title = 'El viaje'
  page!.blocks[0]!.questions = [
    ask('number', 'cost', '¿Cuánto cuesta?', { unit: '€', decimals: 2 }),
    ask('date', 'day', '¿Qué día sales?'),
    how,
    ask('text', 'why', '¿Por qué no hay otro más barato?', showIf && { showIf }),
  ]
  return form
}

test('it appears with an amount, if the other thing is also so', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const showIf = {
    all: [
      { question: 'cost', min: 300 },
      { question: 'how', answers: ['plane'] },
    ],
  }
  const slug = await publish(page, trip(showIf), [])
  await page.goto(`/${slug}`)
  const why = page.getByRole('textbox', { name: '¿Por qué no hay otro más barato?' })
  await page.getByLabel('¿Cuánto cuesta?').fill('299,99')
  await page.getByRole('radio', { name: 'En avión' }).check()
  await expect(why).toHaveCount(0)
  await page.getByLabel('¿Cuánto cuesta?').fill('300')
  await expect(why).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('radio', { name: 'En tren' }).check()
  await expect(why).toHaveCount(0)

  await page.goto(`/manage/${slug}/share/paper`)
  await expect(
    page.getByText('Responde sólo si en la 1 has puesto 300 € o más y en la 3 has marcado «En avión».'),
  ).toBeVisible()
})

const properties = (page: Page) => page.getByRole('main').locator('#properties')
const pick = (page: Page, name: string) =>
  page
    .getByRole('region', { name: /^Página: / })
    .getByRole('button', { name })
    .click()

test.describe('in a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'It is edited in a computer')

  test('to ask several things of what has been answered', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, trip())
    await page.goto(`/manage/${slug}/edit`)
    await pick(page, '¿Por qué no hay otro más barato?. Texto')
    const fields = properties(page)
    await fields.getByRole('checkbox', { name: 'Aparece sólo si…' }).check()
    await expect(fields.getByLabel('La pregunta')).toHaveValue('how')
    await fields.getByLabel('La pregunta').selectOption('¿Cuánto cuesta?')
    await expect(fields.getByLabel('Cuándo')).toHaveValue('limits')
    await fields.getByLabel('Mínimo').last().fill('300')
    const when = page.locator('.slot--when .when')
    await expect(when).toHaveText('Sólo si ¿Cuánto cuesta? es 300 € o más')

    await fields.getByRole('button', { name: 'Añadir otra condición' }).click()
    const second = fields.getByRole('group', { name: 'Condición 2' })
    await expect(second.getByLabel('La pregunta')).toBeFocused()
    await expect(when).toHaveText('Falta decir con qué respuestas aparece')
    await second.getByRole('checkbox', { name: 'En avión' }).check()
    await expect(when).toHaveText('Sólo si ¿Cuánto cuesta? es 300 € o más y ¿Cómo vas? es En avión')
    await fields.getByRole('radio', { name: 'Basta una' }).check()
    await second.getByLabel('La pregunta').selectOption('¿Qué día sales?')
    await second.getByLabel('Cuándo').selectOption('Está sin responder')
    await expect(when).toHaveText(
      'Sólo si ¿Cuánto cuesta? es 300 € o más o ¿Qué día sales? está sin responder',
    )
    await expectAccessible(page)

    await fields.getByRole('button', { name: 'Quitar la condición 1' }).click()
    await expect(when).toHaveText('Sólo si ¿Qué día sales? está sin responder')
    await expect(fields.getByLabel('La pregunta')).toBeFocused()
    await expect(fields.getByRole('group', { name: /^Condición/ })).toHaveCount(0)

    // From the other one, to what depends on it.
    await pick(page, '¿Qué día sales?. Fecha')
    await expect(fields.getByText('De esta pregunta depende')).toBeVisible()
    await expectAccessible(page)
    await fields.getByRole('button', { name: '¿Por qué no hay otro más barato?' }).click()
    await expect(page.getByRole('button', { name: '¿Por qué no hay otro más barato?. Texto' })).toBeFocused()
  })

  test('a limit that nobody can reach is said in its place', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const form = trip({
      any: [
        { question: 'how', answers: ['plane'] },
        { question: 'cost', min: 500, max: 300 },
      ],
    })
    const slug = await createForm(page, form)
    await page.goto(`/manage/${slug}/publish`)
    await page.getByRole('link', { name: 'Nadie puede cumplir esa condición' }).click()
    const second = properties(page).getByRole('group', { name: 'Condición 2' })
    await expect(second.getByLabel('La pregunta')).toBeFocused()
    await expect(second).toContainText('Nadie puede cumplir esa condición')
    await second.getByLabel('Máximo').fill('900')
    await expect(page.locator('.slot--when .when')).toHaveText(
      'Sólo si ¿Cómo vas? es En avión o ¿Cuánto cuesta? es entre 500 € y 900 €',
    )
  })
})
