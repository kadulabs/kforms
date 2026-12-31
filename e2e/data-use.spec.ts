import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'

const foot = (page: Page) => page.getByRole('contentinfo')

test('who answers reads what the data is for before writing anything', async ({ page }) => {
  await page.goto('/material-audiovisual')
  await expect(page.getByText('Para qué son tus datos')).toBeVisible()
  await expect(page.getByText('Preparar el material y avisarte cuando lo puedas recoger.')).toBeVisible()
  await expect(page.getByText('Hasta que acabe el curso.')).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Tus derechos sobre ellos (en otra pestaña)' }),
  ).toHaveAttribute('href', 'https://www.example.org/datos')
  await expect(foot(page).getByRole('link', { name: 'Accesibilidad' })).toHaveAttribute(
    'href',
    'https://www.example.org/accesibilidad',
  )
  await expect(foot(page).getByRole('link', { name: 'Aviso legal' })).toBeVisible()
  await expectAccessible(page)

  await page.goto('/')
  await expect(foot(page).getByRole('link', { name: 'Protección de datos' })).toBeVisible()
  await expectAccessible(page)
})

test('in the language of who answers', async ({ page }) => {
  await page.goto('/ciencia-calle?lang=en')
  await expect(page.getByText('What your data is for')).toBeVisible()
  await expect(page.getByText('Until a month after the event.')).toBeVisible()
  await expect(foot(page).getByRole('link', { name: 'Data protection' })).toBeVisible()
})

test('on paper, with the address of the page of the university written', async ({ page }) => {
  await openAs(page, 'ines', '/manage/ciencia-calle/share/paper')
  const sheet = page.getByRole('main')
  await expect(sheet.getByText('Hasta un mes después de las jornadas.')).toBeVisible()
  const rights = sheet.getByRole('link', { name: 'Tus derechos sobre ellos' })
  await page.emulateMedia({ media: 'print' })
  expect(await rights.evaluate((link) => getComputedStyle(link, '::after').content)).toContain(
    'example.org/datos',
  )
})

test('to publish a form that asks for data without saying what for is told, and it can be said', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'The editor needs a wider window')
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('text'), label: 'Nombre y apellidos' },
    { ...newQuestion('email'), label: 'Tu correo' },
  ]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/publish`)
  const asked = page.getByRole('region', { name: '¿Para qué son los datos?' })
  await expect(asked).toContainText('«Nombre y apellidos» y «Tu correo»')
  await expectAccessible(page)

  await asked.getByRole('link').click()
  const purpose = page.getByLabel('Para qué son los datos')
  await expect(purpose).toBeFocused()
  await purpose.fill('Avisarte si cambia algo.')
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Publicar' }).click()
  await expect(asked).toContainText('cuánto tiempo se guardan')
  await expect(asked).not.toContainText('para qué son y')
  await asked.getByRole('link').click()
  await expect(page.getByLabel('Cuánto tiempo se guardan')).toBeFocused()
  await page.keyboard.type('Una semana.')
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Publicar' }).click()
  await expect(page.getByRole('heading', { name: 'Publicar' })).toBeVisible()
  await expect(asked).toBeHidden()
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByText('Publicada la versión 1')).toBeVisible()

  await page.goto(`/${slug}`)
  await expect(page.getByText('Avisarte si cambia algo.')).toBeVisible()
  await expect(page.getByText('Una semana.')).toBeVisible()
})
