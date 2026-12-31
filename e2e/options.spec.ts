import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { heading, send } from './settings.ts'
import { openAs } from './sign-in.ts'

const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const none = 'Ninguna de las anteriores'
const namesIn = (page: Page) => page.locator('main .option__name').allTextContents()

test('«none of the above» stays at the end, and goes alone', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'It is edited in a computer')
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    {
      ...newQuestion('choices'),
      type: 'choices',
      label: '¿Qué días puedes?',
      options: days.map((label, index) => ({ id: `day-${index}`, label })),
    },
  ]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: /^¿Qué días puedes\?/ }).click()
  await page.getByRole('checkbox', { name: /^Añadir «Ninguna de las anteriores»/ }).check()
  // «Other» goes before it, although it is added later.
  await page.getByRole('checkbox', { name: /^Añadir «Otro»/ }).check()
  await page.getByRole('checkbox', { name: /^Opciones en orden aleatorio/ }).check()
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
  // In the editor, as they are written.
  const inCanvas = page.getByRole('main').locator('.question .option__name')
  await expect(inCanvas).toHaveText([...days, 'Otro', none])
  await expectAccessible(page)
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByText('Publicada la versión 1')).toBeVisible()

  const orders = new Set<string>()
  for (let people = 0; people < 4; people += 1) {
    const other = await (await page.context().browser()!.newContext()).newPage()
    await other.goto(`/${slug}`)
    const option = (name: string) => other.getByRole('checkbox', { name: new RegExp(`^${name}`) })
    await expect(option(none)).toBeVisible()
    const names = await namesIn(other)
    expect(names.slice(-2)).toEqual(['Otro', none])
    expect(names.toSorted()).toEqual([...days, 'Otro', none].toSorted())
    orders.add(names.join(' '))
    if (people > 0) continue

    await option('Lunes').check()
    await option('Martes').check()
    await option(none).check()
    await expect(other.getByRole('checkbox', { checked: true })).toHaveCount(1)
    await option('Viernes').check()
    await option('Lunes').check()
    await expect(option(none)).not.toBeChecked()
    await expectAccessible(other)
    await other.reload()
    expect(await namesIn(other)).toEqual(names)
    await expect(other.getByRole('checkbox', { checked: true })).toHaveCount(2)
    await send(other)
    await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')
  }
  expect(orders.size).toBeGreaterThan(1)
  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('row').nth(1)).toContainText(/Lunes.*Viernes/)
})
