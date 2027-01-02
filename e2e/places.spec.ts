// The options that only some people can choose: who answers sees how many are left, and who writes the form says it.
import { randomUUID } from 'node:crypto'
import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion, type Question, type QuestionTypeName } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const ask = (type: QuestionTypeName, id: string, label: string, more: object = {}) =>
  ({ ...newQuestion(type), id, label, ...more }) as Question
const workshops = { clay: 'Cerámica', photo: 'Fotografía', bread: 'Hacer pan' }
type Workshop = keyof typeof workshops

/** The workshops of an open day, with the places of each one. */
function openDay(places: Partial<Record<Workshop, number>>, workshop: object = {}) {
  const form = newForm(aTitle())
  const [page] = form.pages
  page!.title = 'Los talleres'
  page!.blocks[0]!.questions = [
    ask('choice', 'workshop', '¿A qué taller vienes?', {
      required: true,
      options: Object.entries(workshops).map(([id, label]) => ({
        id,
        label,
        ...(places[id as Workshop] !== undefined && { places: places[id as Workshop] }),
      })),
      ...workshop,
    }),
    ask('text', 'name', '¿Cómo te llamas?'),
  ]
  return form
}
/** Somebody else takes one. */
async function take(page: Page, slug: string, workshop: Workshop) {
  const response = await page.request.post(`/api/forms/${slug}/submissions`, {
    data: { version: 1, key: randomUUID(), answers: { workshop: { option: workshop } }, isAnonymous: false },
    headers: { ...origin(page), 'x-forwarded-for': '198.51.100.108' },
  })
  expect(response.status()).toBe(201)
}
const option = (page: Page, name: string) => page.getByRole('radio', { name })

test('what is full cannot be chosen, and who had chosen it chooses another one', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, openDay({ clay: 2, photo: 1 }), [])
  await page.goto(`/${slug}`)
  await expect(option(page, 'Cerámica Quedan 2 plazas')).toBeEnabled()
  await option(page, 'Fotografía Queda 1 plaza').check()
  await page.getByLabel('¿Cómo te llamas?').fill('Alba')
  await take(page, slug, 'photo')
  await take(page, slug, 'clay')

  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByRole('alert')).toContainText('Ya no quedan plazas en lo que habías elegido')
  await expect(
    page.getByText('Ya no quedan plazas en lo que habías elegido. Elige otra opción.'),
  ).toBeVisible()
  await expect(page.getByLabel('¿Cómo te llamas?')).toHaveValue('Alba')
  // It is still there, to know which one it was.
  await expect(option(page, 'Fotografía Completo')).toBeChecked()
  await expectAccessible(page)
  await option(page, 'Cerámica Queda 1 plaza').check()
  await expect(page.getByRole('alert')).toBeEmpty()
  await expect(option(page, 'Fotografía Completo')).toBeDisabled()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).toHaveURL(/\/sent$/)

  await page.goto(`/${slug}`)
  await expect(option(page, 'Cerámica Completo')).toBeDisabled()
  await expect(option(page, 'Hacer pan')).toBeEnabled()
})

test('in a list that is closed', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, openDay({ clay: 1, photo: 3 }, { dropdown: true }), [])
  await take(page, slug, 'clay')
  await page.goto(`/${slug}`)
  const list = page.getByLabel('¿A qué taller vienes?')
  await expect(list.getByRole('option', { name: 'Cerámica (Completo)' })).toBeDisabled()
  await list.selectOption('Fotografía (Quedan 3 plazas)')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page).toHaveURL(/\/sent$/)
})

test('in a long list', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const form = openDay({ clay: 1, photo: 3 }, { dropdown: true })
  const [first] = form.pages[0]!.blocks[0]!.questions as [Extract<Question, { type: 'choice' }>]
  first.options.push(
    ...Array.from({ length: 12 }, (_, index) => ({ id: `w${index}`, label: `Taller ${index + 1}` })),
  )
  const slug = await publish(page, form, [])
  await take(page, slug, 'clay')
  await page.goto(`/${slug}`)
  const field = page.getByRole('combobox', { name: '¿A qué taller vienes?' })
  await field.fill('cerámica')
  const ceramics = page.getByRole('option', { name: 'Cerámica Completo' })
  await expect(ceramics).toBeDisabled()
  await expectAccessible(page)
  await ceramics.click({ force: true })
  await field.press('Enter')
  await field.press('Tab')
  await expect(field).toHaveValue('')
  await field.fill('foto')
  await page.getByRole('option', { name: 'Fotografía Quedan 3 plazas' }).click()
  await expect(field).toHaveValue('Fotografía')
})

test('when nothing is left, it says so', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, openDay({ clay: 1, photo: 1, bread: 1 }), [])
  await page.goto(`/${slug}`)
  await option(page, 'Hacer pan').check()
  for (const each of ['clay', 'photo', 'bread'] as const) await take(page, slug, each)
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByRole('heading', { name: 'Ya no quedan plazas' })).toBeVisible()
  await expectAccessible(page)
})

test('who sees what has arrived knows how many are left', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, openDay({ clay: 20, photo: 1 }), [])
  await take(page, slug, 'clay')
  await take(page, slug, 'photo')
  await page.goto(`/manage/${slug}/results`)
  const row = (name: string) => page.getByRole('row', { name })
  await expect(row('Cerámica')).toContainText('Quedan 19 de 20')
  await expect(row('Fotografía')).toContainText('Completo: 1 de 1')
  await expect(row('Hacer pan')).not.toContainText('Quedan')
  await expectAccessible(page)
})

test.describe('in a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'It is edited in a computer')

  test('to say how many people can choose each option', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, openDay({}))
    await page.goto(`/manage/${slug}/edit`)
    const form = page.getByRole('region', { name: /^Página: / })
    await form.getByRole('button', { name: '¿A qué taller vienes?. Una opción' }).click()
    const properties = page.getByRole('main').locator('#properties')
    await properties.getByRole('checkbox', { name: 'Limitar las plazas' }).check()
    await expect(form.getByText('Quedan 20 plazas')).toHaveCount(3)
    await properties.getByLabel('En cada opción').fill('12')
    await expect(form.getByText('Quedan 12 plazas')).toHaveCount(3)
    const places = properties.getByRole('group', { name: 'Limitar las plazas' })
    await places.getByLabel('Fotografía').fill('8')
    await expect(properties.getByLabel('En cada opción')).toHaveValue('')
    await places.getByLabel('Hacer pan').fill('')
    await expect(places.getByLabel('Hacer pan')).toHaveAttribute('placeholder', 'Sin límite')
    await expect(form.getByText('Quedan 12 plazas')).toHaveCount(1)
    await places.getByLabel('Cerámica').fill('0')
    await expect(places.getByText('Tiene que estar entre 1 y 100.000.')).toBeVisible()
    await expectAccessible(page)
    await places.getByLabel('Cerámica').fill('12')
    await expect(page.getByText('Guardado', { exact: true }).first()).toBeVisible()

    await page.reload()
    await form.getByRole('button', { name: '¿A qué taller vienes?. Una opción' }).click()
    await expect(places.getByLabel('Cerámica')).toHaveValue('12')
    await expect(places.getByLabel('Fotografía')).toHaveValue('8')
    await properties.getByRole('checkbox', { name: 'Limitar las plazas' }).uncheck()
    await expect(form.getByText(/^Quedan/)).toHaveCount(0)
  })
})
