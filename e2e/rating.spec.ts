import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { heading, send } from './settings.ts'
import { openAs } from './sign-in.ts'

const group = (page: Page, name: string) => page.getByRole('group', { name })

test('a rating and a recommendation, from the editor to the table', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'It is edited in a computer')
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('rating'), label: '¿Se entiende?', required: true },
    { ...newQuestion('nps'), label: '¿Lo recomendarías?' },
  ]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: /^¿Se entiende\?/ }).click()
  await page.getByLabel('Niveles').selectOption('4')
  await page.getByRole('radio', { name: 'Corazones' }).check()
  await page.getByLabel('El 1 es').fill('Nada claro')
  await page.getByLabel('El 4 es').fill('Muy claro')
  await expect(page.locator('.levels--heart .level')).toHaveCount(4)
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
  await expectAccessible(page)
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByText('Publicada la versión 1')).toBeVisible()

  await page.goto(`/${slug}`)
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(group(page, '¿Se entiende?')).toContainText('Falta responder esta pregunta.')
  await expectAccessible(page)
  // With the keyboard, as any group of options.
  await page.getByRole('radio', { name: '1 de 4, Nada claro' }).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: '3 de 4' })).toBeChecked()
  await expect(group(page, '¿Se entiende?').locator('.scale__chosen')).toHaveText('3 de 4')

  const recommend = group(page, '¿Lo recomendarías?')
  await recommend.getByText('9', { exact: true }).click()
  await recommend.getByRole('button', { name: 'Desmarcar' }).click()
  await expect(recommend.getByRole('radio', { checked: true })).toHaveCount(0)
  await recommend.locator('.level').first().click()
  await expect(recommend.getByRole('radio', { name: '0, Nada probable' })).toBeChecked()
  await page.reload()
  await expect(recommend.getByRole('radio', { name: '0, Nada probable' })).toBeChecked()
  await expectAccessible(page)
  await send(page)
  await expect(heading(page)).toHaveText('Hemos recibido tu respuesta')

  await page.goto(`/manage/${slug}`)
  const row = page.getByRole('row').nth(1)
  await expect(row).toContainText('3 de 4')
  await expect(row).toContainText('0 de 10')
  await row.getByRole('link').first().click()
  await expect(page.getByText('1 es «Nada claro» y 4, «Muy claro»')).toBeVisible()
  await expectAccessible(page)
})

test('in a phone, the eleven levels fit and are pressed with a finger', async ({ page }) => {
  test.skip(test.info().project.name === 'computer', 'It is the narrow window what is tested')
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/encuesta-comedor')
  const recommend = group(page, '¿Se lo recomendarías a alguien que empieza este curso?')
  await expect(recommend.locator('.level')).toHaveCount(11)
  for (const level of await recommend.locator('.level').all()) {
    const { width, height } = (await level.boundingBox())!
    expect(width).toBeGreaterThanOrEqual(24)
    expect(height).toBeGreaterThanOrEqual(24)
  }
  await recommend.locator('.level').last().click()
  await expect(recommend.getByRole('radio', { name: '10, Muy probable' })).toBeChecked()
  await expectAccessible(page)
})
