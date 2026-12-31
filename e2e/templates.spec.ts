import { expect, test } from '@playwright/test'
import { templates } from '../packages/web/src/templates/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle } from './new-form.ts'
import { openAs } from './sign-in.ts'

test('a form that begins with a template', async ({ page }) => {
  const title = aTitle()
  await openAs(page, 'ines', '/manage/new')
  const all = page.getByRole('region', { name: 'Con una plantilla' })
  await expect(all.getByRole('link')).toHaveCount(templates.length)
  await expect(all.getByRole('list', { name: 'Investigación' }).getByRole('link')).toHaveText([
    'Cuestionario con consentimiento informado',
    'Escala de acuerdo',
  ])
  await expectAccessible(page)

  await all.getByRole('link', { name: 'Cuestionario con consentimiento informado' }).click()
  await expect(page).toHaveURL('/manage/new/research-consent')
  await expect(page.getByText('Plantilla de investigación. 11 preguntas, en 3 páginas.')).toBeVisible()
  await expectAccessible(page)

  const name = page.getByLabel('Título de tu formulario')
  await expect(name).toHaveValue('Cuestionario con consentimiento informado')
  await name.fill(' ')
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page.getByText('Escribe un título.')).toBeVisible()
  await name.fill(title)
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page).toHaveURL(/\/edit$/)

  // What is still between brackets is said before it is published, but it can be.
  await page.goto(page.url().replace('/edit', '/publish'))
  const toFill = page.getByRole('region', { name: 'Queda algo entre corchetes' })
  await expect(toFill.getByRole('link', { name: '[Primera frase] y 3 más' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByRole('heading', { name: 'Publicada la versión 1' })).toBeFocused()

  // What the list says of the template is not what the form says of itself.
  const slug = new URL(page.url()).pathname.split('/')[2]
  const { form } = await (await page.request.get(`/api/manage/forms/${slug}/draft`)).json()
  expect(form).toMatchObject({ title, summary: '' })
})

test('a template is tried as who answers would do it, and nothing is sent', async ({ page }) => {
  await openAs(page, 'ines', '/manage/new/activity')
  const sent: string[] = []
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(request.url())
  })
  const inside = page.frameLocator('iframe')
  await inside.getByRole('button', { name: 'Enviar' }).click()
  await expect(inside.getByLabel(/^Nombre y apellidos/)).toHaveAttribute('aria-invalid', 'true')
  await inside.getByLabel(/^Nombre y apellidos/).fill('Ana García')
  await inside.getByLabel(/^Correo/).fill('ana@example.org')
  await inside.getByRole('button', { name: 'Enviar' }).click()
  await expect(inside.getByText('K7QM-2VXD')).toBeVisible()
  await inside.getByRole('link').last().click()
  await expect(inside.getByLabel(/^Nombre y apellidos/)).toHaveValue('')
  expect(sent).toEqual([])
})

test('a template that does not exist leads to the ones that there are', async ({ page }) => {
  await openAs(page, 'ines', '/manage/new/another')
  await expect(page).toHaveURL('/manage/new')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Crear formulario')
})

test('who may not create forms does not see the templates', async ({ page }) => {
  await openAs(page, 'marcos', '/manage/new/activity')
  await expect(page.getByRole('heading', { name: 'No puedes crear formularios' })).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
})
