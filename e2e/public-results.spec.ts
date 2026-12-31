import { expect, type Page, test } from '@playwright/test'
import { newForm, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { openInAnotherWeb } from './another-web.ts'
import { origin } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { answersOf, items, library, publish, send } from './survey.ts'

const people = (total: number, first = 0) =>
  Array.from({ length: total }, (_, index) => answersOf(index + first))
const part = (page: Page, name: string) => page.getByRole('article', { name, exact: true })
const published = (page: Page) => page.getByRole('region', { name: 'Resultados publicados' })
const publishAll = (page: Page, slug: string, questions: string[]) =>
  page.request.put(`/api/manage/forms/${slug}/public-results`, { data: { questions }, headers: origin(page) })

/** Somebody who only has the address. */
const anybody = async (page: Page) => (await page.context().browser()!.newContext()).newPage()

test('the results are published, only of the questions that are chosen', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const form = { ...library(), contact: 'biblioteca@example.org' }
  const slug = await publish(page, form, people(4))
  await page.goto(`/manage/${slug}/results`)
  const button = page.getByRole('button', { name: 'Publicar los resultados' })
  await expect(button).toBeDisabled()
  await expect(button).toHaveAccessibleDescription(/se pueden publicar con 5 respuestas o más/)
  await expectAccessible(page)

  await send(page, slug, people(20, 4))
  await page.reload()
  await page.getByRole('link', { name: 'Publicar los resultados' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Publicar los resultados' })).toBeVisible()
  const question = (name: string) => page.getByRole('checkbox', { name })
  await expect(question('¿Qué haces en la universidad?')).toBeChecked()
  await expect(page.getByText('Lo escrito en «Otro» no sale, sólo cuántos.')).toBeVisible()
  // They say more of each person.
  await expect(question('¿Cuántas horas pasas en ella a la semana?')).not.toBeChecked()
  await expect(question('¿Qué cambiarías?')).toBeDisabled()
  await expect(page.getByText('No se puede: lo que alguien escribe puede decir quién es.')).toHaveCount(2)
  await expectAccessible(page)

  // What is chosen is seen beside it, as anybody will see it.
  const preview = page.frameLocator('iframe')
  const seen = (name: string) => preview.getByRole('article', { name, exact: true })
  await expect(seen('¿Qué estudias?')).toBeVisible()
  await question('¿Qué estudias?').click()
  await expect(seen('¿Qué estudias?')).toHaveCount(0)
  await page.getByLabel('Texto del principio').fill('Gracias.\n\nAbriremos los domingos.')
  await expect(preview.getByText('Abriremos los domingos.')).toBeVisible()

  await page.getByRole('button', { name: 'Marcar todas' }).click()
  await page.getByRole('button', { name: 'Quitar todas' }).click()
  const submit = page.getByRole('main').getByRole('button', { name: 'Publicar los resultados' })
  await submit.click()
  await expect(page.getByRole('alert').filter({ hasText: 'Marca al menos una pregunta.' })).toBeVisible()
  await expect(question('¿Qué haces en la universidad?')).toBeFocused()
  await expectAccessible(page)
  await question('¿Qué haces en la universidad?').click()
  await question('¿Has reservado una sala?').click()
  await question('¿Cuántas horas pasas en ella a la semana?').click()
  await submit.click()

  await expect(page).toHaveURL(`/manage/${slug}/results`)
  await expect(
    page.getByText('Publicados. Ya los puede ver cualquiera que tenga la dirección.'),
  ).toBeVisible()
  await expect(published(page)).toContainText('con 24 respuestas.')
  await expectAccessible(page)
  const address = await published(page).getByLabel('Dirección de los resultados').inputValue()
  expect(new URL(address).pathname).toBe(`/${slug}/results`)

  const other = await anybody(page)
  await other.goto(address)
  await expect(other.getByRole('heading', { level: 1 })).toHaveText(form.title)
  await expect(other).toHaveTitle(`Resultados · ${form.title} · Universidad de Ejemplo`)
  await expect(other.getByRole('main').getByRole('heading', { level: 3 })).toHaveText([
    '¿Qué haces en la universidad?',
    '¿Cuántas horas pasas en ella a la semana?',
    '¿Has reservado una sala?',
  ])
  await expect(other.getByText('Abriremos los domingos.')).toBeVisible()
  await expect(part(other, '¿Qué haces en la universidad?').getByRole('row', { name: /Otro/ })).toContainText(
    '3',
  )
  // Neither what somebody has written nor what is of only one person.
  await expect(other.getByText('Otra cosa')).toHaveCount(0)
  await expect(other.getByText(/Mínimo|Máximo/)).toHaveCount(0)
  await expect(other.getByRole('link', { name: 'biblioteca@example.org' })).toBeVisible()
  await expectAccessible(other)
})

test('they can be inside another web, brought up to date and taken away', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const form = library()
  const slug = await publish(page, form, people(12))
  expect((await publishAll(page, slug, ['role', 'rating'])).status()).toBe(200)
  const results = `/manage/${slug}/results`
  await page.goto(results)
  await published(page).getByText('Ponerlos dentro de otra web').click()
  const code = await published(page)
    .getByLabel(/^Pega este código/)
    .inputValue()
  const { other, frame } = await openInAnotherWeb(page, code)
  await expect(frame.getByRole('heading', { level: 1 })).toHaveText(form.title)
  await expect(frame.getByRole('contentinfo')).toContainText(
    'Son de Universidad de Ejemplo, y no de la web en la que estás.',
  )
  await expect(frame.getByText('12 respuestas').first()).toBeVisible()
  await expect(frame.getByRole('link', { name: 'Abrir en otra pestaña' })).toHaveAttribute(
    'href',
    `/${slug}/results`,
  )

  // With fewer than three more, what each one has answered would be found out by comparing.
  await send(page, slug, people(2, 12))
  await page.reload()
  await expect(published(page)).toContainText('han llegado 2 más.')
  const update = published(page).getByRole('button', { name: 'Actualizar' })
  await expect(update).toBeDisabled()
  await expect(update).toHaveAccessibleDescription(/cuando lleguen 3/)
  await expectAccessible(page)
  await published(page).getByRole('link', { name: 'Cambiar qué se ve' }).click()
  await expect(page.getByText(/Saldrán con las 12 respuestas que había/)).toBeVisible()
  await expect(page.getByRole('checkbox', { name: '¿Cómo la valoras?' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: '¿Has reservado una sala?' })).not.toBeChecked()

  await send(page, slug, people(1, 14))
  await page.goto(results)
  await update.click()
  await expect(page.getByText('Actualizados. Ahora tienen 15 respuestas.')).toBeVisible()
  await expect(update).toHaveCount(0)
  await other.reload()
  await expect(frame.getByText('15 respuestas').first()).toBeVisible()

  await published(page).getByRole('button', { name: 'Retirar' }).click()
  const dialog = page.getByRole('alertdialog', { name: '¿Retirar los resultados?' })
  await expectAccessible(page)
  await dialog.getByRole('button', { name: 'Retirar' }).click()
  await expect(page.getByText('Has retirado los resultados.')).toBeVisible()
  await expect(published(page)).toHaveCount(0)
  await other.reload()
  await expect(frame.getByRole('heading', { name: 'Estos resultados ya no están publicados' })).toBeVisible()
  const away = await anybody(page)
  await away.goto(new URL(`/${slug}/results`, page.url()).href)
  await expect(away.getByRole('heading', { name: 'Estos resultados ya no están publicados' })).toBeVisible()
  await expectAccessible(away)

  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(published(page)).toBeVisible()
  await other.reload()
  await expect(frame.getByText('15 respuestas').first()).toBeVisible()
})

test('without its answers, they can still be taken away', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, library(), people(6))
  await publishAll(page, slug, ['role'])
  await page.goto(`/manage/${slug}/settings`)
  await page.getByRole('button', { name: 'Eliminar las 6 respuestas' }).click()
  await page.getByRole('alertdialog').getByLabel(/6/).fill('6')
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: /^Eliminar/ })
    .click()
  await page.getByText('Se han eliminado las 6 respuestas.').waitFor()
  await page.goto(`/manage/${slug}/results`)
  await expect(page.getByRole('heading', { name: 'Todavía no ha llegado ninguna respuesta' })).toBeVisible()
  await expect(published(page)).toContainText('con 6 respuestas.')
  await expectAccessible(page)
  await published(page).getByRole('button', { name: 'Retirar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Retirar' }).click()
  await expect(published(page)).toHaveCount(0)
})

test('they are in the language in which the form was written', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const form = { ...newForm('Our library'), language: 'en' }
  form.pages[0]!.blocks[0]!.questions = [
    { id: 'where', type: 'choice', label: 'Where?', options: items('North', 'South') },
    { id: 'room', type: 'yes-no', label: 'Have you booked a room?' },
  ] as Question[]
  const answers = Array.from({ length: 8 }, (_, index) => ({ where: { option: 'o1' }, room: index < 5 }))
  const slug = await publish(page, form, answers)
  await publishAll(page, slug, ['where', 'room'])
  const other = await anybody(page)
  await other.goto(new URL(`/${slug}/results`, page.url()).href)
  await expect(other.locator('html')).toHaveAttribute('lang', 'en')
  await expect(other).toHaveTitle('Results · Our library · Universidad de Ejemplo')
  const room = part(other, 'Have you booked a room?')
  await expect(room.getByRole('row', { name: /Yes/ })).toContainText('5')
  await expect(part(other, 'Where?').getByRole('row', { name: /North/ })).toContainText('not shown')
  await expect(part(other, 'Where?').getByRole('row', { name: /South/ })).toContainText('fewer than 3')
  await expectAccessible(other)
  await other.goto(new URL('/nothing-here/results', page.url()).href)
  await expect(other.getByRole('heading', { level: 1 })).toHaveText('Esta página no existe')
})
