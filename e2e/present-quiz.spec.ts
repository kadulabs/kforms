import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { receive, receiveSheets } from './corrected.ts'

test.skip(({ isMobile }) => isMobile, 'It is for the wall of a room')

const stage = (page: Page) => page.getByRole('main')
const right = (page: Page) => stage(page).getByText(/^Correcta/)
const control = (page: Page, name: string) => page.getByRole('contentinfo').getByRole('button', { name })

test('the right answer is only seen when who presents asks for it', async ({ page }) => {
  const slug = await receive(
    page,
    Array.from({ length: 6 }, () => 'Pondría agua'),
  )
  await page.goto(`/manage/${slug}/present?question=1`)
  // The room thinks about it before.
  await expect(page.getByText('Los resultados están ocultos')).toBeVisible()
  await expect(right(page)).toHaveCount(0)
  await page.keyboard.press('c')
  await expect(stage(page).getByRole('listitem').filter({ hasText: 'El agua' })).toContainText('Correcta')
  await expect(right(page)).toHaveCount(1)
  await expect(page.getByRole('status').filter({ hasText: 'Correcta: El agua.' })).toHaveCount(1)
  await expectAccessible(page)
  await page.keyboard.press('r')
  await expect(page.getByRole('row', { name: /El agua/ })).toContainText('Correcta')
  await expectAccessible(page)
  await control(page, 'Ocultar la correcta').click()
  await expect(right(page)).toHaveCount(0)

  // A person corrects the next one: there is nothing to show.
  await control(page, 'Enseñar la correcta').click()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Alguien se quema')
  await expect(control(page, 'Enseñar la correcta')).toHaveCount(0)
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('row', { name: /El agua/ })).toBeVisible()
  await expect(right(page)).toHaveCount(0)

  await page.keyboard.press('?')
  await expect(page.getByRole('dialog', { name: 'Teclas' })).toContainText('Enseñar u ocultar la correcta')
})

test('the one of a question that is answered with a text goes under it', async ({ page }) => {
  const slug = await receiveSheets(page, ['La hoja'])
  await page.goto(`/manage/${slug}/present?question=1`)
  await expect(page.getByText('Las respuestas las leerá toda la sala')).toBeVisible()
  await page.keyboard.press('c')
  await expect(right(page)).toHaveText('Correcta: Ficha')
  // Nobody has asked for what people have written.
  await expect(page.getByText('La hoja')).toHaveCount(0)
  await expectAccessible(page)
})
