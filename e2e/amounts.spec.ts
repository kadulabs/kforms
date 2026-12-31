// What a number is of, and the time of the day.
import { expect, test } from '@playwright/test'
import { newForm, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle } from './new-form.ts'
import { heading, send } from './settings.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const cost: Question = {
  id: 'cost',
  type: 'number',
  label: '¿Cuánto cuesta el viaje?',
  decimals: 2,
  max: 3000,
  unit: '€',
}
const hour: Question = { id: 'hour', type: 'time', label: '¿A qué hora llegas?', min: '09:00', max: '18:30' }
const theForm = () => ({
  ...newForm(aTitle()),
  pages: [
    { id: 'p1', title: 'El viaje', blocks: [{ id: 'b1', questions: [cost, hour] }] },
    {
      id: 'p2',
      title: 'Lo demás',
      blocks: [{ id: 'b2', questions: [{ id: 'more', type: 'text', label: '¿Algo más?' } as const] }],
    },
  ],
})

test('an amount in euros, and at what time', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, theForm(), [{ cost: 40, hour: '10:00' }])
  await page.goto(`/${slug}`)
  const amount = page.getByLabel('¿Cuánto cuesta el viaje?')
  await expect(amount).toHaveAccessibleDescription('€')
  await expectAccessible(page)
  await amount.fill('3.500')
  await page.getByLabel('¿A qué hora llegas?').fill('19:00')
  const next = () => page.getByRole('button', { name: 'Siguiente' }).click()
  await next()
  await expect(page.getByText('El máximo es 3000 €.').first()).toBeVisible()
  await expect(page.getByText('La hora máxima es 18:30.').first()).toBeVisible()
  await expectAccessible(page)

  // The unit is already there, and some people write it.
  await amount.fill('1.200,5 €')
  await page.getByLabel('¿A qué hora llegas?').fill('09:30')
  await next()
  await expect(heading(page)).toHaveText('Lo demás')
  await next()
  await expect(page.getByText('1200,50 €', { exact: true })).toBeVisible()
  await expect(page.getByText('09:30', { exact: true })).toBeVisible()
  await send(page)
  await expect(page.locator('.receipt__number')).toBeVisible()

  await page.goto(`/manage/${slug}/results`)
  await expect(page.getByText('620,25 €').first()).toBeVisible()
  await expect(page.getByRole('row', { name: /^09:30/ })).toBeVisible()
  await expectAccessible(page)
})

test('its unit is chosen by who makes the form', async ({ page, isMobile }) => {
  test.skip(isMobile, 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, theForm(), [])
  await page.goto(`/manage/${slug}/edit`)
  const canvas = page.getByRole('region', { name: /^Página: / })
  await canvas.getByRole('button', { name: '¿Cuánto cuesta el viaje?. Número' }).click()
  await expect(page.getByLabel('Unidad')).toHaveValue('€')
  await page.getByLabel('Unidad').fill('euros en total')
  await expect(canvas.getByText('euros en total')).toBeVisible()
  await expectAccessible(page)
  await canvas.getByRole('button', { name: '¿A qué hora llegas?. Hora' }).click()
  await expect(page.getByLabel('Desde')).toHaveValue('09:00')
  await expectAccessible(page)
})
