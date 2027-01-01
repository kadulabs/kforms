// What comes out of other answers.
import { expect, type Page, test } from '@playwright/test'
import {
  type Form,
  newForm,
  newQuestion,
  type Question,
  type QuestionTypeName,
} from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const ask = (type: QuestionTypeName, id: string, label: string, more: object = {}) =>
  ({ ...newQuestion(type), id, label, ...more }) as Question
const nights = ask('number', 'nights', '¿Cuántas noches?')
const room = ask('choice', 'room', '¿Qué habitación?', {
  options: [
    { id: 'single', label: 'Individual' },
    { id: 'double', label: 'Doble' },
  ],
})
const total = (formula: string, more: object = {}) =>
  ask('number', 'total', 'Importe', { unit: '€', decimals: 2, max: 600, calculation: { formula, ...more } })
const why = ask('text', 'why', '¿Por qué tantas noches?', { showIf: { question: 'total', min: 300 } })

function trip(...questions: Question[]): Form {
  const form = newForm(aTitle())
  const [page] = form.pages
  page!.title = 'El viaje'
  page!.blocks[0]!.questions = questions
  return form
}

test('what is calculated is seen while somebody answers, and is what arrives', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(
    page,
    trip(nights, room, total('if({room:double}, 60.5, 40) * {nights}'), why),
    [],
  )
  await page.goto(`/${slug}`)
  const amount = page.getByLabel('Importe')
  await expect(amount).toHaveText('Se calcula con lo que respondas')
  await page.getByLabel('¿Cuántas noches?').fill('3')
  await expect(amount).toHaveText('Se calcula con lo que respondas')
  await page.getByRole('radio', { name: 'Doble' }).check()
  await expect(amount).toHaveText('181,50\u00a0€')
  await expectAccessible(page)

  // Other things depend on it: a question that appears, and a limit that is said at once.
  const reason = page.getByLabel('¿Por qué tantas noches?')
  await expect(reason).toHaveCount(0)
  await page.getByLabel('¿Cuántas noches?').fill('10')
  await expect(page.getByText('El máximo es 600\u00a0€').first()).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).not.toHaveURL(/\/sent$/)
  await page.getByLabel('¿Cuántas noches?').fill('5')
  await expect(amount).toHaveText('302,50\u00a0€')
  await reason.fill('El congreso dura cinco días')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).toHaveURL(/\/sent$/)
  await expect(page.getByText('302,50')).toBeAttached()

  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('table')).toContainText('302,50')
  await page.goto(`/manage/${slug}/share/paper`)
  await expect(page.getByText('Se calcula con lo demás: la puedes dejar en blanco.')).toBeVisible()
})

test('what is proposed can be changed, and who receives it sees both things', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const form = trip(nights, total('{nights} * 60.5', { canChange: true }), why)
  const slug = await publish(page, form, [])
  await page.goto(`/${slug}`)
  const amount = page.getByLabel('Importe')
  const note = page.locator('.proposed__note')
  await expect(amount).toHaveValue('')
  await expect(note).toHaveText('Se calcula solo, y puedes cambiarlo')
  await page.getByLabel('¿Cuántas noches?').fill('3')
  await expect(amount).toHaveValue('181,50')
  await expectAccessible(page)

  // Somebody writes another thing: it stays, and the other one is said.
  await amount.fill('310')
  await expect(note).toHaveText('Calculado: 181,50\u00a0€Usarlo')
  await expect(page.getByLabel('¿Por qué tantas noches?')).toBeVisible()
  await page.getByLabel('¿Cuántas noches?').fill('2')
  await expect(amount).toHaveValue('310')
  await expect(note).toHaveText('Calculado: 121\u00a0€Usarlo')
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Usarlo: 121\u00a0€' }).click()
  await expect(amount).toBeFocused()
  await expect(amount).toHaveValue('121')
  await expect(note).toHaveText('Se calcula solo, y puedes cambiarlo')

  // Erased, it is blank while it is being written, and then it is what comes out.
  await amount.fill('')
  await expect(amount).toHaveValue('')
  await amount.blur()
  await expect(amount).toHaveValue('121')
  // To write the same is not to change it.
  await amount.fill('121,00')
  await amount.blur()
  await page.getByLabel('¿Cuántas noches?').fill('4')
  await expect(amount).toHaveValue('242')

  await amount.fill('200')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).toHaveURL(/\/sent$/)
  await page.goto(`/manage/${slug}`)
  await page.getByRole('table').getByRole('link').first().click()
  await expect(page.getByText('Calculado: 242\u00a0€')).toBeVisible()
  await expectAccessible(page)
  await page.goto(`/manage/${slug}/share/paper`)
  await expect(page.getByText('Si la dejas en blanco, se calcula con lo demás.')).toBeVisible()
})

const properties = (page: Page) => page.getByRole('main').locator('#properties')
const pick = (page: Page, name: string) =>
  page
    .getByRole('region', { name: /^Página: / })
    .getByRole('button', { name })
    .click()

test.describe('in a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'It is edited in a computer')

  test('to write a formula with the names of the questions, and to try it', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, trip(nights, room))
    await page.goto(`/manage/${slug}/edit`)
    await page.getByText('Añadir pregunta al final').click()
    await page.getByRole('button', { name: /^Cálculo / }).click()
    await expect(page.getByLabel('Pregunta', { exact: true })).toBeFocused()
    await page.keyboard.type('Importe')
    await expect(page.locator('.slot--chosen .when')).toHaveText('Falta decir cómo se calcula')

    const fields = properties(page)
    const formula = fields.getByLabel('Cómo se calcula')
    const add = fields.getByText('Añadir una pregunta', { exact: true })
    const addFunction = fields.getByText('Añadir una función', { exact: true })
    await expect(fields.getByRole('checkbox', { name: /^Obligatoria/ })).toBeDisabled()
    await addFunction.click()
    await expectAccessible(page)
    await fields.getByRole('button', { name: /^SI SI\(/ }).click()
    await expect(formula).toBeFocused()
    await expect(formula).toHaveValue('SI()')
    await addFunction.click()
    await add.click()
    await fields.getByRole('button', { name: 'Añadir ¿Qué habitación?: Doble' }).click()
    await page.keyboard.type('; 60,5; 40')
    await expect(formula).toHaveValue('SI([¿Qué habitación?: Doble]; 60,5; 40)')
    // By hand, without its signs or its accents.
    await formula.press('End')
    await page.keyboard.type(' * [cuantas noches]')
    await expect(page.locator('.slot--chosen .when')).toHaveText(
      'Se calcula con ¿Cuántas noches? y ¿Qué habitación?',
    )
    await add.click()

    await fields.getByText('Pruébalo').click()
    const result = fields.locator('.trial__result')
    await expect(result).toHaveText('Todavía no sale nada.')
    await fields.getByLabel('¿Cuántas noches?').fill('3')
    await fields.getByRole('radio', { name: 'Doble' }).check()
    await expect(result).toHaveText('Sale: 181,5')
    await expectAccessible(page)
    await expect(page.getByText('Guardado')).toBeVisible()
    const read = await page.request.get(`/api/manage/forms/${slug}/draft`, { headers: origin(page) })
    expect(JSON.stringify(await read.json())).toContain('if({room:double}, 60.5, 40) * {nights}')

    // What is wrong is said once it is not being written.
    await formula.press('End')
    await page.keyboard.type(' +')
    await formula.blur()
    await expect(fields.getByText('Está sin terminar.', { exact: false })).toBeVisible()
    await expectAccessible(page)
    await formula.press('End')
    for (let index = 0; index < 2; index++) await page.keyboard.press('Backspace')
    await expect(fields.getByText('Está sin terminar.', { exact: false })).toHaveCount(0)

    // From the one that it uses, it is seen what is calculated with it, and another name is another name there too.
    await pick(page, '¿Cuántas noches?. Número')
    await expect(fields.getByText('Con esta pregunta se calcula')).toBeVisible()
    await page.getByLabel('Pregunta', { exact: true }).fill('Noches')
    await fields.getByRole('button', { name: 'Importe' }).click()
    await expect(formula).toHaveValue('SI([¿Qué habitación?: Doble]; 60,5; 40) * [Noches]')
    // A piece that is added is undone without what there was before it.
    await add.click()
    await fields.getByRole('button', { name: 'Noches un número' }).click()
    await expect(formula).toHaveValue(/Noches\]\[Noches\]$/)
    await page.getByRole('button', { name: 'Deshacer' }).click()
    await expect(formula).toHaveValue(/40\) \* \[Noches\]$/)

    // If it is only a proposal, somebody can be asked for it.
    await fields.getByRole('checkbox', { name: 'Se puede cambiar' }).check()
    await expect(page.locator('.slot--chosen .when')).toHaveText(
      'Se calcula con Noches y ¿Qué habitación?, y se puede cambiar',
    )
    await fields.getByRole('checkbox', { name: /^Obligatoria(?! sólo)/ }).check()
    await formula.press('End')
    await page.keyboard.type(' + 1')
    await expectAccessible(page)
    await expect(fields.getByRole('checkbox', { name: 'Se puede cambiar' })).toBeChecked()
    await fields.getByRole('checkbox', { name: 'Se puede cambiar' }).uncheck()
    await expect(fields.getByRole('checkbox', { name: /^Obligatoria/ })).not.toBeChecked()
  })

  test('what cannot be calculated is not published, and there is a way to it', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, trip(nights, total('{nights} + "dos"')))
    await page.goto(`/manage/${slug}/publish`)
    await page.getByRole('link', { name: /hace falta/ }).click()
    await expect(page.getByLabel('Cómo se calcula')).toBeFocused()
    await expect(page.getByLabel('Cómo se calcula')).toHaveValue('[¿Cuántas noches?] + "dos"')
  })
})
