// The same hours each week, from a day until another one. The dates come out by themselves.
import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const hours = {
  id: 'hours',
  type: 'schedule',
  label: '¿Cuándo la necesitas?',
  required: true,
  max: '2027-06-30',
  days: [1, 2, 3, 4, 5],
  earliest: '08:00',
  daysOff: [{ id: 'easter', label: 'Semana Santa', from: '2027-03-22', to: '2027-03-29' }],
} as Question

function aRoom(): Form {
  const form = newForm(aTitle())
  form.pages[0]!.title = 'El aula'
  form.pages[0]!.blocks[0]!.questions = [hours]
  return form
}
const slot = (page: Page, number: number) =>
  page.getByRole('group', { name: `Franja ${number}`, exact: true })
async function write(page: Page, number: number, [day, start, end]: [string, string, string]) {
  await slot(page, number).getByLabel('Día', { exact: true }).selectOption(day)
  await slot(page, number).getByLabel('Empieza').fill(start)
  await slot(page, number).getByLabel('Termina').fill(end)
}
const add = (page: Page) => page.getByRole('button', { name: 'Añadir franja' }).click()
const send = (page: Page) => page.getByRole('button', { name: 'Enviar' }).click()

test('the dates that come out are seen while it is filled in', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, aRoom(), [])
  await page.goto(`/${slug}`)
  const [first, last] = [page.getByLabel('Primer día'), page.getByLabel('Último día')]
  await expect(page.getByText('Aquí verás qué días salen')).toBeVisible()
  await expectAccessible(page)
  await send(page)
  await expect(page.getByText('Falta responder esta pregunta.')).toBeVisible()

  await first.fill('2027-03-01')
  await last.fill('2027-04-11')
  await write(page, 1, ['Lunes', '10:00', '12:00'])
  // Six Mondays, without the two that are in the holidays.
  const total = page.getByText('4 sesiones, 8\u00A0h', { exact: true })
  await expect(total).toBeVisible()
  await expect(page.getByText('Semana Santa: 22 mar, 29 mar')).toBeVisible()
  await page.getByText('Ver las fechas').click()
  const dates = page.getByRole('listitem').filter({ hasText: '10:00–12:00' })
  await expect(dates).toHaveText([
    'lunes 1 mar, 10:00–12:00',
    'lunes 8 mar, 10:00–12:00',
    'lunes 15 mar, 10:00–12:00',
    'lunes 5 abr, 10:00–12:00',
  ])

  // What is wrong is said in its place.
  await add(page)
  await expect(slot(page, 2).getByLabel('Día', { exact: true })).toBeFocused()
  await write(page, 2, ['Lunes', '11:00', '13:00'])
  await last.fill('2027-09-11')
  await send(page)
  await expect(slot(page, 2).getByText('Coincide con otras horas que has puesto ese día.')).toBeVisible()
  await expect(page.getByText('La última fecha posible es el 30/06/2027.')).toBeVisible()
  await expect(page.getByText('Hay 2 casillas por corregir.').first()).toBeVisible()
  await expectAccessible(page)
  await write(page, 2, ['Jueves', '07:30', '09:00'])
  await expect(slot(page, 2).getByText('08:00')).toBeVisible()
  await last.fill('2027-04-11')
  await slot(page, 2).getByLabel('Empieza').fill('08:30')
  await expect(page.getByText('9 sesiones, 10\u00A0h 30\u00A0min', { exact: true })).toBeVisible()

  // It is still there after coming back.
  await expect(page.getByText(/^Guardado/)).toBeVisible()
  await page.reload()
  await expect(slot(page, 2).getByLabel('Empieza')).toHaveValue('08:30')
  await expect(slot(page, 2).getByLabel('Día', { exact: true })).toHaveValue('4')
  await send(page)
  await expect(page).toHaveURL(/\/sent$/)

  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('main')).toContainText('01/03/2027 – 11/04/2027; Lunes, 10:00–12:00')
  await page.getByRole('link', { name: /^[0-9A-Z]{4}-[0-9A-Z]{4}$/ }).click()
  await expect(page.getByText('Jueves, 08:30–09:00')).toBeVisible()
  await expect(page.getByText('9 sesiones, 10\u00A0h 30\u00A0min', { exact: true })).toBeVisible()
  await page.getByText('Ver las fechas').click()
  await expect(dates).toHaveCount(4)
  await expectAccessible(page)
})

test('whoever makes the form says which days can be chosen, and when there is nothing', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'The editor needs more room.')
  await openAs(page, 'ines', '/manage')
  const form = aRoom()
  form.pages[0]!.blocks[0]!.questions = [{ id: 'name', type: 'text', label: 'Nombre' }]
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.getByText('Añadir pregunta al final').click()
  await page.getByRole('button', { name: /^Horario/ }).click()
  const properties = page.locator('#properties')
  await properties.getByLabel('Pregunta', { exact: true }).fill('Cuándo')
  await properties.getByLabel('Viernes').uncheck()
  await properties.getByLabel('Termina, como tarde').fill('21:00')
  await properties.getByRole('button', { name: 'Añadir días' }).click()
  const reason = properties.getByRole('textbox', { name: 'Motivo 1' })
  await expect(reason).toBeFocused()
  await reason.fill('Navidad')
  await expectAccessible(page)

  // Without its date it does not say anything to anybody.
  await page.getByRole('link', { name: 'Publicar' }).click()
  await page.getByRole('link', { name: 'Falta la fecha de «Navidad»' }).click()
  const from = properties.getByLabel('Primer día')
  await expect(from).toBeFocused()
  await from.fill('2026-12-23')
  await properties.getByLabel('Último día').fill('2027-01-07')
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
  await page.goto(`/manage/${slug}/preview`)
  const preview = page.frameLocator('iframe')
  const day = preview.getByLabel('Día', { exact: true })
  await expect(day.getByRole('option')).toHaveText([/./, 'Lunes', 'Martes', 'Miércoles', 'Jueves'])
  await preview.getByLabel('Primer día').fill('2026-12-21')
  await preview.getByLabel('Último día').fill('2027-01-17')
  await day.selectOption('Lunes')
  await preview.getByLabel('Empieza').fill('10:00')
  await preview.getByLabel('Termina').fill('11:00')
  await expect(preview.getByText('2 sesiones, 2\u00A0h', { exact: true })).toBeVisible()
  await expect(preview.getByText('Navidad: 28 dic 2026, 4 ene 2027')).toBeVisible()
})
