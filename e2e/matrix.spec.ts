import { readFile } from 'node:fs/promises'
import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { heading, send } from './settings.ts'
import { openAs } from './sign-in.ts'

const example = '/practicas-laboratorio'
const row = (page: Page, name: string) => page.getByRole('radiogroup', { name })
const next = (page: Page) => page.getByRole('button', { name: 'Siguiente' }).click()

test('a scale by rows: what is missing is said, and it is read row by row', async ({ page, isMobile }) => {
  await page.goto(example)
  await page.getByRole('radio', { name: '4 de 5' }).focus()
  await page.keyboard.press('Space')
  const scale = page.getByRole('group', { name: '¿Qué te parece cada cosa?' })
  await expect(scale.getByRole('radiogroup')).toHaveCount(4)
  // In a wide window the options are the titles of the columns; in a narrow one, each one is beside its mark.
  await expect(scale.locator('.matrix__head')).toBeVisible({ visible: !isMobile })
  if (isMobile) await expect(row(page, 'Da tiempo').getByText('De acuerdo', { exact: true })).toBeVisible()

  await next(page)
  await expect(scale).toContainText('Falta responder esta pregunta.')
  await page.getByRole('link', { name: '¿Qué te parece cada cosa?' }).click()
  await expect(row(page, 'El guion').getByRole('radio', { name: 'Muy en desacuerdo' })).toBeFocused()
  // With the keyboard, each row is a group: the arrows choose in it, and the tabulator goes to the next one.
  await page.keyboard.press('ArrowRight')
  await expect(row(page, 'El guion').getByRole('radio', { name: 'En desacuerdo', exact: true })).toBeChecked()
  await page.keyboard.press('Tab')
  await expect(row(page, 'Hay material').getByRole('radio').first()).toBeFocused()
  await row(page, 'Da tiempo').getByRole('radio', { name: 'De acuerdo', exact: true }).check()

  await expect(scale).toContainText('Falta responder alguna fila.')
  await expect(scale.getByText('Sin responder')).toHaveCount(2)
  await expect(row(page, 'Hay material')).toContainText('Sin responder')
  await expectAccessible(page)
  await page.getByRole('link', { name: '¿Qué te parece cada cosa?' }).click()
  await expect(row(page, 'Hay material').getByRole('radio').first()).toBeFocused()
  await row(page, 'Hay material').getByRole('radio', { name: 'Muy de acuerdo' }).check()
  await row(page, 'Quien da').getByRole('radio', { name: 'Muy de acuerdo' }).check()
  await expect(scale.getByText('Sin responder')).toHaveCount(0)
  await next(page)
  await expect(heading(page)).toHaveText('Para terminar')
  await next(page)

  const answer = page.locator('.answer').filter({ hasText: '¿Qué te parece cada cosa?' })
  await expect(answer.locator('.answer__rows > div').nth(2)).toHaveText('Da tiempo a terminarDe acuerdo')
  await expectAccessible(page)
})

test('to put in order: with the buttons, dragging, and saying that it is already right', async ({ page }) => {
  await page.goto(example)
  const question = page.getByRole('group', { name: '¿Qué mejorarías antes?' })
  const items = question.getByRole('listitem')
  const order = async () => (await question.locator('.rank__name').allTextContents()).join(', ')
  await expect(question).toContainText('Sin ordenar todavía')
  const before = await order()
  const [first, second, third, fourth] = before.split(', ') as [string, string, string, string]
  await expect(items.first()).toContainText('Sin puesto')

  // The button keeps the focus, to press it again.
  await question.getByRole('button', { name: `Bajar «${first}»` }).focus()
  await page.keyboard.press('Enter')
  await expect(question.getByRole('button', { name: `Bajar «${first}»` })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect.poll(order).toBe([second, third, first, fourth].join(', '))
  await expect(question).toContainText('Ordenada')
  await expect(items.nth(2).locator('.rank__place')).toHaveText('3')
  await expect(question.getByRole('status')).toHaveText(`«${first}», en el puesto 3 de 4`)
  await expectAccessible(page)

  // From the end to the beginning, also when it takes more lines than the others.
  const grip = items.last().locator('.rank__grip')
  await grip.scrollIntoViewIfNeeded()
  const from = (await grip.boundingBox())!
  const to = (await items.first().boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + 5, to.y + 5, { steps: 8 })
  await expect(question.locator('.rank__item--dragged .rank__place')).toHaveText('1')
  await page.mouse.up()
  await expect.poll(order).toBe([fourth, second, third, first].join(', '))
  await expect(question.locator('.rank__item--dragged')).toHaveCount(0)

  // What is kept in this browser is there later.
  await expect(page.getByText('Guardado').first()).toBeVisible()
  await page.reload()
  await expect(question).toContainText('Ordenada')
  await expect.poll(order).toBe([fourth, second, third, first].join(', '))

  await question.getByRole('button', { name: 'Quitar el orden' }).click()
  await expect(question).toContainText('Sin ordenar todavía')
  await expect.poll(order).toBe(before)
  await question.getByRole('button', { name: 'Me vale este orden' }).click()
  await expect(question).toContainText('Ordenada')
  await expect.poll(order).toBe(before)
})

test('from the editor to the table', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'It is edited in a computer')
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('matrix'), label: 'La charla' },
    { ...newQuestion('ranking'), label: '¿Qué prefieres?', required: true },
  ]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: /^La charla/ }).click()
  await expect(page.getByRole('main').getByText('Fila sin texto')).toHaveCount(2)
  await page.getByLabel('Fila 1', { exact: true }).fill('Se entendió')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Fila 2', { exact: true })).toBeFocused()
  await page.keyboard.type('Fue larga')
  // Seven fit, and there are already five.
  await page.getByRole('button', { name: 'Añadir opción' }).click()
  await page.keyboard.type('No lo sé')
  await page.getByRole('button', { name: 'Añadir opción' }).click()
  await expect(page.getByRole('button', { name: 'Añadir opción' })).toHaveAttribute('aria-disabled', 'true')
  await page.getByRole('button', { name: 'Eliminar «Opción 7»' }).click()
  await expectAccessible(page)

  await page.getByRole('button', { name: /^¿Qué prefieres\?/ }).click()
  for (const [index, label] of ['Mañana', 'Tarde', 'Noche'].entries())
    await page.getByLabel(`Opción ${index + 1}`, { exact: true }).fill(label)
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
  await expectAccessible(page)
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByText('Publicada la versión 1')).toBeVisible()

  await page.goto(`/${slug}`)
  await row(page, 'Fue larga').getByRole('radio', { name: 'No lo sé' }).check()
  await send(page)
  await expect(page.getByRole('group', { name: '¿Qué prefieres?' })).toContainText(
    'Ordena la lista, o di que te vale como está.',
  )
  await page.getByRole('link', { name: '¿Qué prefieres?' }).click()
  await expect(page.getByRole('button', { name: 'Me vale este orden' })).toBeFocused()
  await page.getByRole('button', { name: 'Subir «Tarde»' }).click()
  await send(page)
  await expect(heading(page)).toHaveText('Hemos recibido tu respuesta')

  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('columnheader', { name: 'Fue larga · La charla' })).toBeVisible()
  await expect(page.getByRole('row').nth(1)).toContainText('No lo sé')
  await expect(page.getByRole('row').nth(1)).toContainText('1. Tarde, 2. Mañana, 3. Noche')
  await page.getByText('Descargar').click()
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Texto separado por comas' }).click(),
  ])
  const [titles, first] = (await readFile(await file.path(), 'utf8')).split('\r\n')
  expect(titles).toContain('Se entendió · La charla,Fue larga · La charla,¿Qué prefieres?')
  expect(first).toContain(',,No lo sé,"1. Tarde, 2. Mañana, 3. Noche"')
  await page.getByRole('row').nth(1).getByRole('link').first().click()
  await expect(page.locator('.answer__rows > div').first()).toHaveText('Se entendióSin responder')
  await expectAccessible(page)
})
