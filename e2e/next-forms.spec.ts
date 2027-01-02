import { expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, openAsMarcos } from './settings.ts'
import { openAs } from './sign-in.ts'

const options = ['Derecho', 'Bellas Artes'].map((label, index) => ({ id: `o${index}`, label }))
const centre: Question = { id: 'centre', type: 'choice', label: 'Facultad', options }

/** To ask for the aid of a trip, and to say then what has been spent. */
const aid = (): Form => {
  const form: Form = { ...newForm(`Ayuda ${aTitle()}`), request: true }
  form.pages[0]!.blocks[0]!.questions = [
    { id: 'name', type: 'text', label: 'Nombre y apellidos' },
    centre,
    { id: 'amount', type: 'number', label: 'Importe', unit: '€' },
  ]
  return form
}
const spent = (): Form => {
  const form = newForm(`Gastos ${aTitle()}`)
  form.pages[0]!.blocks[0]!.questions = [
    { id: 'who', type: 'text', label: 'Nombre y apellidos' },
    { id: 'faculty', type: 'choice', label: 'Facultad', options: options.toReversed() },
    { id: 'aid', type: 'text', label: 'Número de la ayuda' },
    { id: 'total', type: 'number', label: 'Cuánto has gastado', unit: '€' },
    { id: 'tickets', type: 'yes-no', label: '¿Guardas las facturas?' },
  ]
  return form
}
const answers = { name: 'Marcos Vidal', centre: { option: 'o1' }, amount: 300 }

async function publish(page: Page, form: Form) {
  await page.goto('/manage')
  const slug = await createForm(page, form)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  return { slug, title: form.title }
}
async function askAccountIn(page: Page, slug: string) {
  await page.goto(`/manage/${slug}/settings`)
  await askForAccount(page)
}
const after = (page: Page) => page.getByRole('region', { name: 'Otro formulario después' })
const offered = (page: Page) => page.getByRole('region', { name: 'Ahora puedes rellenar' })

/** Both forms of Inés, the second one after the first one, as soon as it is sent. */
async function chain(page: Page, first: Form, brought: Record<string, string>) {
  await openAs(page, 'ines', '/manage')
  const [one, other] = [await publish(page, first), await publish(page, spent())]
  const chosen = await page.request.put(`/api/manage/forms/${one.slug}/next/${other.slug}`, {
    headers: origin(page),
    data: { brought },
  })
  expect(chosen.status()).toBe(200)
  return [one, other] as const
}
const withoutRequest = () => {
  const { request: _request, ...form } = aid()
  return form
}

test('when a request is accepted, its form is offered with what is already known, and both are linked', async ({
  page,
  browser,
}) => {
  test.slow()
  await openAs(page, 'ines', '/manage')
  const [one, other] = [await publish(page, aid()), await publish(page, spent())]
  await askAccountIn(page, other.slug)
  await askAccountIn(page, one.slug)

  await expect(after(page)).toContainText('Se le ofrece a quien ha enviado éste')
  await after(page).getByRole('link', { name: 'Añadir un formulario' }).click()
  await page.getByRole('searchbox', { name: 'Buscar un formulario' }).fill(other.title)
  await expectAccessible(page)
  await page.getByRole('link', { name: other.title }).click()

  // What is probably wanted is already chosen.
  await expect(page.getByRole('radio', { name: 'Cuando la solicitud esté' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Aceptada' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Denegada' })).not.toBeChecked()
  const begins = (name: string) => page.getByRole('combobox', { name })
  await expect(begins('Nombre y apellidos')).toHaveValue('name')
  await expect(begins('Facultad')).toHaveValue('centre')
  await expect(begins('Cuánto has gastado')).toHaveValue('')
  await begins('Número de la ayuda').selectOption('El número de lo que envió')
  await expect(page.getByText('La otra pregunta empieza en blanco')).toBeVisible()
  await expect(page.getByText('Quedan unidos')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Ofrecerlo' }).click()
  await expect(page.getByText(`Ya se ofrece «${other.title}» después de éste.`)).toBeVisible()
  await expect(after(page)).toContainText('Si la solicitud está en «Aceptada».')
  await expect(after(page)).toContainText('Empieza con 3 respuestas puestas.')
  await expectAccessible(page)

  const marcos = await openAsMarcos(browser, one.slug)
  await expect(marcos.getByLabel('Nombre y apellidos')).toBeVisible()
  const sent = await marcos.request.post(`/api/forms/${one.slug}/submissions`, {
    headers: { ...origin(marcos), 'x-forwarded-for': '198.51.222.2' },
    data: { version: 1, key: randomUUID(), answers, isAnonymous: false },
  })
  const { number } = (await sent.json()) as { number: string }
  await marcos.goto(`/sent/${number}`)
  await expect(marcos.getByText('En qué está')).toBeVisible()
  await expect(offered(marcos)).toHaveCount(0)
  await page.request.put(`/api/manage/forms/${one.slug}/submissions/${number}/state`, {
    headers: origin(page),
    data: { from: 'received', state: 'accepted' },
  })

  await marcos.reload()
  await expect(offered(marcos)).toContainText('Ya tiene 3 respuestas puestas.')
  await expectAccessible(marcos)
  await offered(marcos)
    .getByRole('button', { name: `Empezar: ${other.title}` })
    .click()
  await expect(marcos.getByLabel('Nombre y apellidos')).toHaveValue('Marcos Vidal')
  await expect(marcos.getByRole('radio', { name: 'Bellas Artes' })).toBeChecked()
  await expect(marcos.getByLabel('Número de la ayuda')).toHaveValue(number)
  await expect(marcos.getByText(`3 respuestas de esta página vienen de «${one.title}»`)).toBeVisible()
  await expect(marcos.getByText(`Se enviará unido a «${one.title}» (${number}).`)).toBeVisible()
  await expectAccessible(marcos)
  await marcos.getByLabel('Cuánto has gastado').fill('280')

  // It goes on where it was, also from there.
  await marcos.goto(`/sent/${number}`)
  await offered(marcos)
    .getByRole('button', { name: `Seguir: ${other.title}` })
    .click()
  await expect(marcos.getByLabel('Cuánto has gastado')).toHaveValue('280')
  await marcos.getByRole('button', { name: 'Enviar' }).click()
  await expect(marcos.getByRole('heading', { name: 'Hemos recibido tu respuesta' })).toBeVisible()
  const second = (await marcos.locator('.receipt__number').textContent())!
  await marcos.goto(`/sent/${second}`)
  await expect(marcos.getByText(`Viene de ${one.title} (${number})`)).toBeVisible()
  await expectAccessible(marcos)
  await marcos.getByRole('link', { name: one.title }).click()
  await expect(marcos.getByText(`Después enviaste ${other.title} (${second})`)).toBeVisible()

  await page.goto(`/manage/${other.slug}/submissions/${second}`)
  await page.getByRole('link', { name: one.title }).click()
  await expect(page.getByText(`Después envió ${other.title} (${second})`)).toBeVisible()
  await expectAccessible(page)
})

test('without an account it is offered when the first one has just been sent', async ({ page, browser }) => {
  const [one, other] = await chain(page, withoutRequest(), { who: 'name', faculty: 'centre' })
  const visitor = await (await browser.newContext()).newPage()
  // Somebody had begun it by itself.
  await visitor.goto(`/${other.slug}`)
  await visitor.getByLabel('Cuánto has gastado').fill('12')
  await expect(visitor.getByText('Guardado')).toBeVisible()

  await visitor.goto(`/${one.slug}`)
  await visitor.getByLabel('Nombre y apellidos').fill('Ana Gil')
  await visitor.getByRole('button', { name: 'Enviar' }).click()
  await expect(visitor.getByRole('heading', { name: 'Hemos recibido tu respuesta' })).toBeVisible()
  const number = (await visitor.locator('.receipt__number').textContent())!
  await expect(offered(visitor)).toContainText('Ya tiene una respuesta puesta.')
  await expectAccessible(visitor)
  await offered(visitor).getByRole('button').click()
  const dialog = visitor.getByRole('alertdialog')
  await expect(dialog).toContainText('que no has enviado')
  await expectAccessible(visitor)
  await dialog.getByRole('button', { name: 'Dejar la que tenía' }).click()
  await offered(visitor).getByRole('button').click()
  await dialog.getByRole('button', { name: 'Empezar otra vez' }).click()
  await expect(visitor.getByLabel('Nombre y apellidos')).toHaveValue('Ana Gil')
  await expect(visitor.getByLabel('Cuánto has gastado')).toHaveValue('')
  await expect(visitor.getByText(`Se enviará unido a «${one.title}» (${number}).`)).toBeVisible()

  // Without anything of the other one, it is only one more.
  visitor.on('dialog', (asked) => void asked.accept())
  await visitor.getByRole('button', { name: 'Borrar lo que he escrito' }).click()
  await expect(visitor.getByLabel('Nombre y apellidos')).toHaveValue('')
  await expect(visitor.getByText('Se enviará unido')).toHaveCount(0)
})

test('it is no longer offered, and it is offered again', async ({ page }) => {
  const [one, other] = await chain(page, withoutRequest(), { who: 'name' })
  await page.goto(`/manage/${one.slug}/settings`)
  await expect(after(page)).toContainText('En cuanto se envía éste. Empieza con una respuesta puesta.')
  await after(page)
    .getByRole('button', { name: `Quitar «${other.title}»` })
    .click()
  await expect(after(page).getByText(`Ya no se ofrece «${other.title}».`)).toBeVisible()
  await expect(after(page).getByRole('listitem')).toHaveCount(0)
  await after(page).getByRole('button', { name: 'Deshacer' }).click()
  await expect(after(page).getByRole('listitem')).toHaveCount(1)

  // What has changed and is not kept is asked for before leaving it.
  await askAccountIn(page, other.slug)
  await page.goto(`/manage/${one.slug}/settings/next/${other.slug}`)
  await expect(page.getByText('sólo uno de los dos formularios pide la cuenta')).toBeVisible()
  await page.getByRole('combobox', { name: 'Nombre y apellidos' }).selectOption('En blanco')
  await page.getByRole('link', { name: 'Cancelar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click()
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(after(page)).toContainText('Empieza en blanco.')
})
