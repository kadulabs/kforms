// As many rows as somebody needs, with the same columns in all of them.
import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const costs = {
  id: 'costs',
  type: 'table',
  label: '¿En qué se ha gastado?',
  required: true,
  rowName: 'gasto',
  maxRows: 3,
  columns: [
    { id: 'what', type: 'text', label: 'Concepto', required: true },
    { id: 'day', type: 'date', label: 'Fecha', max: '2026-12-31' },
    { id: 'amount', type: 'number', label: 'Importe', decimals: 2, unit: '€', min: 0, required: true },
    {
      id: 'kind',
      type: 'choice',
      label: 'Tipo',
      options: [
        { id: 'train', label: 'Transporte' },
        { id: 'hotel', label: 'Alojamiento' },
      ],
    },
  ],
} as Question
const more: Question = { id: 'more', type: 'text', label: '¿Algo más?' }

/** With a page to read all of it before sending it. */
function expenses(): Form {
  const form = newForm(aTitle())
  const [page] = form.pages
  page!.title = 'Los gastos'
  page!.blocks[0]!.questions = [costs]
  return {
    ...form,
    pages: [page!, { id: 'end', title: 'Y además', blocks: [{ id: 'last', questions: [more] }] }],
  }
}
const row = (page: Page, number: number) => page.getByRole('group', { name: `Gasto ${number}`, exact: true })
const field = (page: Page, number: number, name: string) => row(page, number).getByLabel(name)
const add = (page: Page) => page.getByRole('button', { name: 'Añadir gasto' })

test('to fill it in, with what is wrong said in its place', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, expenses(), [])
  await page.goto(`/${slug}`)
  await expect(row(page, 1)).toBeVisible()
  await expect(row(page, 1).getByRole('button')).toHaveCount(0)
  await expectAccessible(page)

  await field(page, 1, 'Concepto').fill('Tren de ida')
  await field(page, 1, 'Importe').fill('45,5')
  await field(page, 1, 'Tipo').selectOption('Transporte')
  await add(page).click()
  await expect(field(page, 2, 'Concepto')).toBeFocused()
  await field(page, 2, 'Fecha').fill('2027-01-15')
  await expect(page.getByText('2 de 3')).toBeVisible()

  // What is missing is only said when somebody wants to go on. And what is blank is as if it was not there.
  await add(page).click()
  await expect(add(page)).toHaveCount(0)
  await expect(page.getByText('No caben más de 3.')).toBeVisible()
  const next = page.getByRole('button', { name: 'Siguiente' })
  await next.focus()
  const late = row(page, 2).getByText('La última fecha posible es el 31/12/2026.')
  await expect(late).toBeVisible()
  await expect(row(page, 2).getByText('Falta rellenarlo.')).toHaveCount(0)
  await next.click()
  await expect(row(page, 2).getByText('Falta rellenarlo.')).toHaveCount(2)
  await expect(page.getByText('Hay 3 casillas por corregir.').first()).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: '¿En qué se ha gastado?' }).click()
  await expect(field(page, 2, 'Concepto')).toBeFocused()
  await field(page, 2, 'Concepto').fill('Hotel')
  await field(page, 2, 'Fecha').fill('2026-11-20')
  await expect(late).toHaveCount(0)
  await field(page, 2, 'Importe').fill('120')
  await next.click()

  await page.getByLabel('¿Algo más?').fill('Nada')
  await next.click()
  const last = page.getByRole('heading', { name: /^Revisa/ })
  await expect(last).toBeVisible()
  await expect(page.getByText('120\u00a0€')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).toHaveURL(/\/sent$/)

  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('main')).toContainText('Concepto: Tren de ida · Importe: 45,50\u00a0€')
  await page.getByRole('link', { name: /^[0-9A-Z]{4}-[0-9A-Z]{4}$/ }).click()
  await expect(page.getByText('20/11/2026')).toBeVisible()
  await expect(page.getByText('120\u00a0€')).toBeVisible()
  await expect(page.getByRole('main')).not.toContainText('Gasto 3')
  await expectAccessible(page)
})

test('the total comes out by itself, and can have a limit', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const form = expenses()
  const total = {
    id: 'total',
    type: 'number',
    label: 'En total',
    decimals: 2,
    unit: '€',
    max: 100,
    calculation: { formula: 'sum({costs:amount})' },
  } as Question
  form.pages = [{ ...form.pages[0]!, blocks: [{ id: 'costs-block', questions: [costs, total] }] }]
  const slug = await publish(page, form, [])
  await page.goto(`/${slug}`)
  const sum = page.getByLabel('En total')
  await field(page, 1, 'Concepto').fill('Tren')
  await field(page, 1, 'Importe').fill('45,10')
  await expect(sum).toHaveText('45,10\u00a0€')
  // Also while a row is half done.
  await add(page).click()
  await field(page, 2, 'Importe').fill('60,20')
  await expect(sum).toHaveText('105,30\u00a0€')
  await field(page, 2, 'Concepto').fill('Hotel')
  await expect(page.getByText('El máximo es 100\u00a0€.').first()).toBeVisible()
  await expectAccessible(page)
  await row(page, 2).getByRole('button', { name: 'Quitar gasto 2' }).click()
  await expect(sum).toHaveText('45,10\u00a0€')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).toHaveURL(/\/sent$/)
})

test('a row that is removed can be put back', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, expenses(), [])
  await page.goto(`/${slug}`)
  await field(page, 1, 'Concepto').fill('Tren')
  await field(page, 1, 'Importe').fill('10')
  await add(page).click()
  await field(page, 2, 'Concepto').fill('Hotel')
  await field(page, 2, 'Importe').fill('20')
  await row(page, 1).getByRole('button', { name: 'Quitar gasto 1' }).click()
  await expect(field(page, 1, 'Concepto')).toHaveValue('Hotel')
  await expect(row(page, 2)).toHaveCount(0)
  const undo = page.getByRole('button', { name: 'Deshacer' })
  await expect(undo).toBeFocused()
  await expectAccessible(page)
  await undo.click()
  await expect(field(page, 1, 'Concepto')).toHaveValue('Tren')
  await expect(field(page, 1, 'Concepto')).toBeFocused()
  await expect(field(page, 2, 'Concepto')).toHaveValue('Hotel')
  await expect(undo).toHaveCount(0)

  // The only one that is left is emptied, and there is always one to write in.
  await row(page, 2).getByRole('button', { name: 'Quitar gasto 2' }).click()
  await row(page, 1).getByRole('button', { name: 'Quitar gasto 1' }).click()
  await expect(field(page, 1, 'Concepto')).toHaveValue('')
  await undo.click()
  await expect(field(page, 1, 'Concepto')).toHaveValue('Tren')
  await expect(row(page, 2)).toHaveCount(0)

  // And what was written is still there when somebody comes back.
  await expect(page.getByText(/^Guardado/)).toBeVisible()
  await page.reload()
  await expect(field(page, 1, 'Concepto')).toHaveValue('Tren')
  await expect(field(page, 1, 'Importe')).toHaveValue('10')
})

test('to make one in the editor', async ({ page, isMobile }) => {
  test.skip(isMobile, 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const form = newForm(aTitle())
  form.pages[0]!.title = 'Los autores'
  form.pages[0]!.blocks[0]!.questions = [more]
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  const canvas = page.getByRole('region', { name: /^Página: / })
  await page.getByText('Añadir pregunta al final').click()
  await page.getByRole('button', { name: /^Tabla/ }).click()
  const properties = page.getByRole('main').locator('#properties')
  await properties.getByRole('textbox', { name: 'Pregunta' }).fill('¿Quién firma?')
  await properties.getByRole('textbox', { name: 'Cada fila es' }).fill('autor')
  await properties.getByRole('textbox', { name: 'Columna 1' }).fill('Nombre')
  await properties.getByRole('textbox', { name: 'Columna 2' }).fill('Tipo')
  await properties.getByLabel('Qué se escribe en «Tipo»').selectOption('Una opción')
  await properties.getByRole('textbox', { name: 'Opción 1' }).fill('De aquí')
  await properties.getByRole('textbox', { name: 'Opción 2' }).fill('De fuera')
  await properties.getByRole('button', { name: 'Añadir columna' }).click()
  await properties.getByRole('textbox', { name: 'Columna 3' }).fill('Correo')
  await properties.getByLabel('Qué se escribe en «Correo»').selectOption('Correo')
  await properties.getByRole('checkbox', { name: 'Obligatoria «Correo»' }).check()
  await expectAccessible(page)
  await expect(canvas.getByRole('button', { name: 'Añadir autor' })).toBeAttached()
  await expect(canvas.getByText('Autor 1')).toBeAttached()

  // Without a name, a column cannot be published: it is said, and it takes there.
  const saved = page.waitForResponse((response) => response.url().endsWith('/draft') && response.ok())
  await properties.getByRole('textbox', { name: 'Columna 2' }).fill('')
  await saved
  await page.getByRole('link', { name: 'Publicar' }).click()
  await page.getByRole('link', { name: /Una de sus columnas no tiene nombre/ }).click()
  await expect(properties.getByRole('textbox', { name: 'Columna 2' })).toBeFocused()
})

test('to add up a column in the editor, and to try it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const form = expenses()
  const slug = await createForm(page, { ...form, pages: [form.pages[0]!] })
  await page.goto(`/manage/${slug}/edit`)
  await page.getByText('Añadir pregunta al final').click()
  await page.getByRole('button', { name: /^Cálculo / }).click()
  const properties = page.getByRole('main').locator('#properties')
  await properties.getByText('Añadir una función').click()
  await properties.getByRole('button', { name: /^SUMA\s*SUMA\(/ }).click()
  await properties.getByText('Añadir una pregunta').click()
  await properties.getByRole('button', { name: 'Añadir ¿En qué se ha gastado?: Importe' }).click()
  const formula = properties.getByLabel('Cómo se calcula')
  await expect(formula).toHaveValue('SUMA([¿En qué se ha gastado?: Importe])')
  await properties.getByText('Pruébalo').click()
  await properties.getByRole('textbox', { name: 'Importe' }).fill('12,5')
  await properties.getByRole('button', { name: 'Añadir gasto' }).click()
  await properties.getByRole('group', { name: 'Gasto 2' }).getByRole('textbox', { name: 'Importe' }).fill('7')
  await expect(properties.getByText('Sale: 19,5')).toBeVisible()
  await expectAccessible(page)
  await formula.fill('[¿En qué se ha gastado?: Importe] * 2')
  await formula.blur()
  await expect(properties.getByText('Ahí hay un número en cada fila.')).toBeVisible()
})

test('on paper there is room for some rows', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, expenses(), [])
  await page.goto(`/manage/${slug}/share/paper`)
  const table = page.getByRole('table')
  await expect(table.getByRole('columnheader', { name: 'Importe (€)' })).toBeVisible()
  await expect(table.getByRole('row')).toHaveCount(4)
  await expect(
    page.getByText('Rellena 3 filas como mucho. En «Tipo», escribe Transporte o Alojamiento.'),
  ).toBeVisible()
})

/** What is paid for each trip: in a car, by its kilometres. */
const trips = {
  id: 'trips',
  type: 'table',
  label: '¿Qué viajes has hecho?',
  rowName: 'viaje',
  columns: [
    { id: 'why', type: 'text', label: 'Motivo' },
    {
      id: 'transport',
      type: 'choice',
      label: 'Transporte',
      required: true,
      options: [
        { id: 'car', label: 'Coche' },
        { id: 'train', label: 'Tren' },
      ],
    },
    { id: 'distance', type: 'number', label: 'Kilómetros', min: 0 },
    { id: 'ticket', type: 'number', label: 'Billete', decimals: 2, unit: '€', min: 0 },
    {
      id: 'amount',
      type: 'number',
      label: 'Importe',
      decimals: 2,
      unit: '€',
      max: 200,
      calculation: { formula: 'if({transport:car}, {distance} * 0.26, {ticket})' },
    },
  ],
} as Question
const trip = (page: Page, number: number) => page.getByRole('group', { name: `Viaje ${number}`, exact: true })

test('a column can be calculated with the others of its row', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    trips,
    {
      id: 'total',
      type: 'number',
      label: 'En total',
      decimals: 2,
      unit: '€',
      calculation: { formula: 'sum({trips:amount})' },
    },
  ]
  const slug = await publish(page, form, [])
  await page.goto(`/${slug}`)
  const amount = (number: number) => trip(page, number).getByLabel('Importe')
  await expect(amount(1)).toHaveText('Se calcula')
  await expectAccessible(page)
  await trip(page, 1).getByLabel('Motivo').fill('Un tribunal')
  await trip(page, 1).getByLabel('Transporte').selectOption('Coche')
  await expect(amount(1)).toHaveText('Se calcula')
  await trip(page, 1).getByLabel('Kilómetros').fill('1000')
  await expect(amount(1)).toHaveText('260\u00a0€')

  // Nobody can write in it, but it says what is wrong.
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(trip(page, 1).getByText('El máximo es 200\u00a0€.')).toBeVisible()
  await expect(page.getByRole('link', { name: '¿Qué viajes has hecho?' })).toBeVisible()
  await expectAccessible(page)
  await trip(page, 1).getByLabel('Kilómetros').fill('100')
  await expect(trip(page, 1).getByText('El máximo es 200\u00a0€.')).toHaveCount(0)
  await page.getByRole('button', { name: 'Añadir viaje' }).click()
  await expect(trip(page, 2).getByLabel('Motivo')).toBeFocused()
  await trip(page, 2).getByLabel('Transporte').selectOption('Tren')
  await trip(page, 2).getByLabel('Billete').fill('45,50')
  await expect(amount(2)).toHaveText('45,50\u00a0€')
  await expect(page.getByLabel('En total')).toHaveText('71,50\u00a0€')

  // Another row with nothing in it does not count, and the one that is removed comes back as it was.
  await page.getByRole('button', { name: 'Añadir viaje' }).click()
  await page.getByRole('button', { name: 'Quitar viaje 1' }).click()
  await expect(page.getByLabel('En total')).toHaveText('45,50\u00a0€')
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(amount(1)).toHaveText('26\u00a0€')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).toHaveURL(/\/sent$/)

  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('main')).toContainText(
    'Transporte: Tren · Billete: 45,50\u00a0€ · Importe: 45,50\u00a0€',
  )
  await expect(page.getByRole('main')).toContainText('71,50\u00a0€')
  await page.goto(`/manage/${slug}/share/paper`)
  await expect(page.getByText('lo puedes dejar en blanco: «Importe».')).toBeVisible()
})

test('to write how a column is calculated, and to try it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const form = newForm(aTitle())
  const rate: Question = { id: 'rate', type: 'number', label: 'Precio por kilómetro', decimals: 2 }
  const plain = { ...trips, columns: (trips as typeof trips & { columns: object[] }).columns.slice(0, 3) }
  form.pages[0]!.blocks[0]!.questions = [rate, plain as Question]
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: '¿Qué viajes has hecho?. Tabla' }).click()
  const properties = page.getByRole('main').locator('#properties')
  await properties.getByRole('button', { name: 'Añadir columna' }).click()
  await page.keyboard.type('Importe')
  await properties.getByLabel('Qué se escribe en «Importe»').selectOption('Número')
  await expect(properties.getByLabel('Se calcula «Transporte»')).toHaveCount(0)
  await properties.getByLabel('Se calcula «Importe»').check()
  await expect(properties.getByLabel('Obligatoria «Importe»')).toHaveCount(0)

  const formula = properties.getByLabel('Cómo se calcula')
  await expect(formula).toBeVisible()
  await properties.getByText('Añadir una columna o una pregunta').click()
  await expectAccessible(page)
  await properties.getByRole('button', { name: /^Kilómetros/ }).click()
  await page.keyboard.type(' * ')
  await properties.getByRole('button', { name: /^Precio por kilómetro/ }).click()
  await expect(formula).toHaveValue('[Kilómetros] * [Precio por kilómetro]')

  await properties.getByText('Pruébalo').click()
  await properties.getByRole('textbox', { name: 'Kilómetros' }).fill('10')
  await properties.getByRole('textbox', { name: 'Precio por kilómetro' }).fill('0,5')
  await expect(properties.getByText('Sale: 5')).toBeVisible()
  await expectAccessible(page)

  await formula.fill('[Kilómetros] * [Precio')
  await properties.getByLabel('Cada fila es').focus()
  await expect(
    properties.getByText('No hay ninguna columna ni ninguna pregunta que se llame «Precio»').first(),
  ).toBeVisible()
  await formula.fill('SI([transporte: coche]; [kilometros] * 0,26; 0)')
  await expect(properties.getByText('No hay ninguna columna ni ninguna pregunta')).toHaveCount(0)
  await properties.getByRole('button', { name: 'Subir «Importe»' }).click()
  await expect(properties.getByText('Usa una columna o una pregunta que está después').first()).toBeVisible()
  await page.getByRole('link', { name: 'Publicar' }).click()
  await expect(page).toHaveURL(/\/publish$/)
  await expect(
    page.getByText('Columna «Importe». Usa una columna o una pregunta que está después'),
  ).toBeVisible()
})
