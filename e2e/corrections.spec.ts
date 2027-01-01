import { type Browser, expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { emailTo } from './mailbox.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, openAsMarcos } from './settings.ts'
import { openAs } from './sign-in.ts'

/** To ask for some money to travel, in two pages. */
function trip(): Form {
  const form: Form = { ...newForm(aTitle()), request: true, contact: 'ayudas@example.org' }
  form.pages = [
    {
      id: 'trip',
      title: 'El viaje',
      blocks: [
        {
          id: 'where',
          questions: [
            { id: 'why', type: 'text', label: 'Para qué', required: true },
            { id: 'nights', type: 'number', label: 'Noches', required: true },
          ],
        },
      ],
    },
    {
      id: 'costs',
      title: 'Los gastos',
      blocks: [
        {
          id: 'papers',
          questions: [
            { id: 'invoice', type: 'file', label: 'Factura del alojamiento' },
            { id: 'email', type: 'email', label: 'Tu correo' },
          ],
        },
      ],
    },
  ]
  return form
}

async function publish(page: Page, form: Form) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  return slug
}
async function send(other: Page, slug: string, answers: object = {}) {
  const sent = await other.request.post(`/api/forms/${slug}/submissions`, {
    headers: { ...origin(other), 'x-forwarded-for': '198.51.181.2' },
    data: {
      version: 1,
      key: randomUUID(),
      answers: { why: 'Un congreso', nights: 2, ...answers },
      isAnonymous: false,
    },
  })
  expect(sent.status()).toBe(201)
  return (await sent.json()) as { number: string; code?: string }
}
/** A request of Inés, to which Marcos has sent something with its account. */
async function receive(page: Page, browser: Browser) {
  const form = trip()
  const slug = await publish(page, form)
  await page.goto(`/manage/${slug}/settings`)
  await askForAccount(page)
  const other = await openAsMarcos(browser, slug)
  await expect(other.getByLabel('Para qué')).toBeVisible()
  const { number } = await send(other, slug)
  await page.goto(`/manage/${slug}/submissions/${number}`)
  return { slug, other, number, title: form.title }
}

const bar = (page: Page) => page.getByRole('group', { name: 'En qué está' })
const asking = (page: Page) => page.getByRole('group', { name: 'Qué hay que corregir' })
const dialog = (page: Page) => page.getByRole('dialog')
const done = (page: Page) => page.getByRole('region', { name: 'Qué se ha hecho' })
const standing = (page: Page) => page.getByRole('region', { name: 'En qué está' })
const mark = (page: Page, question: string) =>
  page.getByRole('button', { name: `Pedir que la corrija «${question}»` })
const why = (page: Page, question: string) => page.getByLabel(`Qué hay que corregir «${question}»`)

test('who reviews a request asks to correct it, and its person corrects it', async ({ page, browser }) => {
  const { other, number, title } = await receive(page, browser)
  await bar(page).getByRole('button', { name: 'Pedir que la corrija' }).click()
  await expect(asking(page)).toContainText('Ninguna respuesta marcada')
  await mark(page, 'Noches').click()
  await expect(why(page, 'Noches')).toBeFocused()
  await expectAccessible(page)

  // It is said what is missing.
  await asking(page).getByRole('button', { name: 'Seguir' }).click()
  await expect(page.getByText('Escribe qué hay que corregir.')).toBeVisible()
  await expect(why(page, 'Noches')).toBeFocused()
  await why(page, 'Noches').fill('El congreso sólo dura una noche.')
  await mark(page, 'Factura del alojamiento').click()
  await page.getByRole('button', { name: 'Hace falta responderla.' }).click()
  await expect(why(page, 'Factura del alojamiento')).toHaveValue('Hace falta responderla.')
  await mark(page, 'Para qué').click()
  await page.getByRole('button', { name: 'Quitar «Para qué»' }).click()
  await expect(mark(page, 'Para qué')).toBeFocused()
  await expect(asking(page)).toContainText('2 respuestas por corregir')

  await asking(page).getByRole('button', { name: 'Seguir' }).click()
  await expect(dialog(page)).toContainText('Pedir a Marcos Vidal que corrija la solicitud')
  await expect(dialog(page)).toContainText('El congreso sólo dura una noche.')
  await expectAccessible(page)
  await dialog(page).getByLabel('Hasta qué día', { exact: true }).fill('2020-01-01')
  await dialog(page).getByRole('button', { name: 'Pedírselo' }).click()
  await expect(dialog(page).getByText('Pon un día que no haya pasado').first()).toBeVisible()
  const day = new Date(Date.now() + 5 * 86_400_000)
  await dialog(page).getByLabel('Hasta qué día', { exact: true }).fill(day.toISOString().slice(0, 10))
  await dialog(page).getByLabel('Algo más que le quieras decir').fill('Con eso podemos seguir.')
  await dialog(page).getByRole('button', { name: 'Pedírselo' }).click()
  await expect(bar(page).getByRole('status')).toBeFocused()
  await expect(bar(page)).toContainText('Por corregir')
  await expect(done(page)).toContainText('El congreso sólo dura una noche.')
  await expect(asking(page)).toHaveCount(0)
  await expectAccessible(page)

  const message = await emailTo('marcos@example.org', `Tienes que corregir tu solicitud: ${title}`)
  expect(message.Text).not.toContain('noche')
  expect(message.Text).toContain('ese día incluido')

  await other.goto('/sent')
  const row = other.getByRole('row').filter({ hasText: number })
  await expect(row).toContainText(/Por corregir hasta el/)
  await row.getByRole('link', { name: 'Ver' }).click()
  await expect(standing(other)).toContainText('Tienes hasta el')
  await expect(standing(other)).toContainText('El congreso sólo dura una noche.')
  await expectAccessible(other)
  await standing(other).getByRole('link', { name: 'Corregir' }).click()

  const wanted = other.getByRole('region', { name: 'Qué hay que corregir' })
  await expect(wanted).toContainText('Con eso podemos seguir.')
  await expect(other.getByLabel('Noches')).toHaveValue('2')
  await expect(other.getByLabel('Noches')).toHaveAccessibleDescription(/El congreso sólo dura una noche\./)
  await expectAccessible(other)
  await wanted.getByRole('link', { name: 'Noches' }).click()
  await expect(other.getByLabel('Noches')).toBeFocused()
  await other.getByLabel('Noches').fill('1')
  await expect(wanted).toContainText('ya la has cambiado')
  await wanted.getByRole('link', { name: 'Factura del alojamiento' }).click()
  await expect(other.getByRole('heading', { name: 'Los gastos' })).toBeVisible()
  await other.getByRole('button', { name: 'Siguiente' }).click()
  await expect(wanted.getByRole('link', { name: 'Noches' })).toBeVisible()
  await other.getByLabel('Si quieres explicar algo').fill('La factura no me la han dado.')
  await expectAccessible(other)
  await other.getByRole('button', { name: 'Enviar' }).click()
  await expect(other.getByText('Hemos recibido lo que has corregido.')).toBeFocused()
  await expect(standing(other)).toContainText('La corregiste tú')
  await expect(standing(other).getByRole('link', { name: 'Corregir' })).toHaveCount(0)

  await page.reload()
  await expect(bar(page)).toContainText('En revisión')
  await expect(done(page)).toContainText('Quien la envió')
  await expect(done(page)).toContainText('La factura no me la han dado.')
  await expect(page.getByText('Ha cambiado: Noches')).toBeVisible()
  const nights = page.getByRole('region', { name: 'El viaje' })
  await expect(nights).toContainText('1Antes2')
  await page.getByText('Ha cambiado: Noches').click()
  await expect(done(page)).toContainText('Ahora1')
  await expectAccessible(page)
})

test('without an account, it is corrected with the link of the request', async ({ page, browser }) => {
  const slug = await publish(page, trip())
  const other = await (await browser.newContext()).newPage()
  await other.goto(`/${slug}`)
  const { number, code } = await send(other, slug)
  await page.goto(`/manage/${slug}/submissions/${number}`)
  const ask = async (name: string, message: string) => {
    await bar(page).getByRole('button', { name }).click()
    await asking(page).getByRole('button', { name: 'Seguir' }).click()
    await dialog(page).getByLabel('Qué hay que corregir').fill(message)
    await dialog(page).getByRole('button', { name: 'Pedírselo' }).click()
    await expect(bar(page)).toContainText('Por corregir')
    await expect(done(page)).toContainText(message)
  }
  await ask('Pedir que la corrija', 'Falta la factura.')
  await ask('Cambiar lo que se pide', 'Falta la factura del hotel.')

  await other.goto(`/reply/${code}`)
  await expect(standing(other)).toContainText('Falta la factura del hotel.')
  await standing(other).getByRole('link', { name: 'Corregir' }).click()
  await expect(other).toHaveURL(`/reply/${code}/change`)
  await other.getByRole('button', { name: 'Siguiente' }).click()
  await other.locator('input[type=file]').setInputFiles({
    name: 'hotel.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 una factura'),
  })
  await expect(other.getByText('hotel.pdf').first()).toBeVisible()
  await other.getByRole('button', { name: 'Siguiente' }).click()
  await other.getByRole('button', { name: 'Enviar' }).click()
  await expect(other).toHaveURL(`/reply/${code}`)
  await expect(other.getByText('Hemos recibido lo que has corregido.')).toBeVisible()
  await expect(other.getByText('hotel.pdf')).toBeVisible()

  await page.reload()
  await expect(page.getByText('Ha cambiado: Factura del alojamiento')).toBeVisible()
  // It can no longer be opened.
  await other.goto(`/reply/${code}/change`)
  await expect(other).toHaveURL(`/reply/${code}`)
})

test('who cannot correct it says why, and nobody has to wait for who does not', async ({ page, browser }) => {
  const { other, number } = await receive(page, browser)
  const ask = (name: string) => bar(page).getByRole('button', { name }).click()
  await ask('Pedir que la corrija')
  await mark(page, 'Noches').click()
  await page.getByRole('button', { name: 'No es correcto.' }).click()
  await asking(page).getByRole('button', { name: 'Seguir' }).click()
  await dialog(page).getByRole('button', { name: 'Pedírselo' }).click()
  await expect(bar(page)).toContainText('Por corregir')

  await other.goto(`/sent/${number}/change?step=3`)
  await other.getByRole('button', { name: 'Enviar' }).click()
  await expect(other.getByRole('alert').getByText('No has cambiado nada')).toBeVisible()

  await ask('Dejar de pedirlo')
  await expect(dialog(page)).toContainText('Dejar de pedir que corrija la solicitud de Marcos Vidal')
  await dialog(page).getByRole('button', { name: 'Dejar de pedirlo' }).click()
  await expect(bar(page)).toContainText('En revisión')
  await other.goto(`/sent/${number}/change`)
  await expect(other).toHaveURL(`/sent/${number}`)
})
