import { expect, type Page, test } from '@playwright/test'
import { newForm, newPage, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { choose, heading } from './settings.ts'
import { openAs } from './sign-in.ts'

const labels = (page: Page) => page.locator('.questions .question__label')
/** Two pages: one with two questions, and another with only one. */
async function openEditor(page: Page) {
  const form = newForm(aTitle())
  const [first] = form.pages
  first!.title = 'Tu asignatura'
  first!.blocks[0]!.questions = [
    { ...newQuestion('text'), label: 'Asignatura', required: true },
    { ...newQuestion('text'), label: 'Grupo' },
  ]
  const second = { ...newPage(), title: 'Tu opinión' }
  second.blocks = [{ id: 'opinion', questions: [{ ...newQuestion('text'), label: 'Qué cambiarías' }] }]
  form.pages.push(second)
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  return slug
}

test('with numbers, and without the steps', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'It is edited in a computer')
  const slug = await openEditor(page)
  await choose(page, 'Preguntas numeradas')
  await expect(labels(page)).toHaveText([/^1\. Asignatura/, '2. Grupo'])
  await page.getByRole('button', { name: 'Grupo. Texto' }).click()
  await page.getByRole('button', { name: 'Subir', exact: true }).click()
  await expect(labels(page)).toHaveText(['1. Grupo', /^2\. Asignatura/])
  await page.getByRole('button', { name: 'Datos del formulario' }).click()
  await choose(page, 'Ocultar los pasos')
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
  await expectAccessible(page)

  await page.goto(`/manage/${slug}/preview/form`)
  await expect(heading(page)).toHaveText('Tu asignatura')
  await expect(page.getByRole('navigation', { name: 'Pasos del formulario' })).toHaveCount(0)
  await expect(page.getByText('3 preguntas')).toBeVisible()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await expect(page.getByRole('link', { name: '2. Asignatura' })).toBeVisible()
  await page.getByRole('textbox', { name: '2. Asignatura' }).fill('Física')
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await expect(heading(page)).toHaveText('Tu opinión')
  await expect(labels(page)).toHaveText(['3. Qué cambiarías'])
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await expect(heading(page)).toHaveText('Revisar y enviar')
  await expect(page.getByText('2. Asignatura')).toBeVisible()
})

test('with only one page there are no steps to hide', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, newForm(aTitle()))
  await page.goto(`/manage/${slug}/edit`)
  const hide = page.getByRole('checkbox', { name: /^Ocultar los pasos/ })
  await expect(hide).toHaveAccessibleName(/Con una sola página no hay pasos/)
  await hide.press('Space')
  await expect(hide).not.toBeChecked()
})
