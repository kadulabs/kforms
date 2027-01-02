import { type Browser, expect, type Page, test } from '@playwright/test'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { writeTo } from './inbox.ts'
import { emailTo } from './mailbox.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, openAsMarcos } from './settings.ts'
import { openAs } from './sign-in.ts'

// Who reviews a request and who has sent it write to each other.

/** A request of Inés, that is published. */
async function aRequest(page: Page) {
  const form: Form = {
    ...newForm(aTitle()),
    request: true,
    responsible: 'Servicio de Ayudas',
    contact: 'ayudas@example.org',
  }
  form.pages[0]!.blocks[0]!.questions = [
    { id: 'what', type: 'text', label: 'Qué necesitas', required: true, multiline: true },
  ]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const url = `/api/manage/forms/${slug}/versions`
  const published = await page.request.post(url, { headers: origin(page), data: { revision: 1 } })
  expect(published.status()).toBe(201)
  return { slug, title: form.title }
}
/** Marcos has sent one with its account. */
async function receive(page: Page, browser: Browser) {
  const { slug, title } = await aRequest(page)
  await page.goto(`/manage/${slug}/settings`)
  await askForAccount(page)
  const other = await openAsMarcos(browser, slug)
  await other.getByLabel('Qué necesitas').fill('Una ayuda para la matrícula.')
  await other.getByRole('button', { name: 'Enviar' }).click()
  await expect(other.getByText(title).first()).toBeVisible()
  await expect(other.getByRole('button', { name: 'Enviar' })).toHaveCount(0)
  const { submissions } = (await (
    await page.request.get(`/api/manage/forms/${slug}/submissions`)
  ).json()) as { submissions: { number: string }[] }
  return { slug, title, other, number: submissions[0]!.number }
}
const conversation = (page: Page) => page.getByRole('region', { name: 'Mensajes' })
const write = async (page: Page, button: string, text: string) => {
  await conversation(page).getByRole('button', { name: button, exact: true }).click()
  const field = conversation(page).getByRole('textbox')
  await expect(field).toBeFocused()
  await field.fill(text)
  await conversation(page).getByRole('button', { name: 'Enviar' }).click()
}

test('who reviews a request and who has sent it write to each other', async ({ page, browser }) => {
  const { slug, title, other, number } = await receive(page, browser)
  await other.goto(`/sent/${number}`)
  await expect(other.getByRole('heading', { name: 'En qué está' })).toBeVisible()
  await expect(conversation(other)).toHaveCount(0)

  await page.goto(`/manage/${slug}/submissions/${number}`)
  await conversation(page).getByRole('button', { name: 'Escribir' }).click()
  await expect(conversation(page)).toContainText('tal como lo escribas, sin tu nombre')
  await conversation(page).getByRole('button', { name: 'Enviar' }).click()
  await expect(conversation(page).getByRole('alert')).toHaveText('Escribe el mensaje.')
  await expectAccessible(page)
  await conversation(page).getByRole('textbox').fill('Nos falta el justificante.\n¿Lo tienes?')
  await conversation(page).getByRole('button', { name: 'Enviar' }).click()
  await expect(conversation(page).getByRole('listitem')).toContainText('Nos falta el justificante.')
  await expect(conversation(page).getByRole('button', { name: 'Escribir' })).toBeFocused()
  const told = await emailTo('marcos@example.org', title)
  expect(told.Subject).toBe(`Te han escrito sobre tu solicitud: ${title}`)
  expect(told.Text).toContain('Nos falta el justificante.')

  // In the meantime, something else: what was being written is still there.
  await other.reload()
  await expect(conversation(other)).toContainText('Servicio de Ayudas')
  await expect(conversation(other)).not.toContainText('Inés')
  await conversation(other).getByRole('button', { name: 'Contestar' }).click()
  await conversation(other).getByRole('textbox').fill('Sí, lo llevo mañana.')
  await expectAccessible(other)
  await write(page, 'Escribir', 'Puedes traerlo en mano.')
  await expect(conversation(page).getByRole('listitem')).toHaveCount(2)
  await conversation(other).getByRole('button', { name: 'Enviar' }).click()
  await expect(conversation(other).getByRole('alert')).toContainText('ha llegado otro mensaje')
  await expect(conversation(other)).toContainText('Puedes traerlo en mano.')
  await expect(conversation(other).getByRole('textbox')).toHaveValue('Sí, lo llevo mañana.')
  await conversation(other).getByRole('button', { name: 'Enviar' }).click()
  await expect(conversation(other).getByRole('listitem').first()).toContainText('Sí, lo llevo mañana.')
  await expect(conversation(other).getByRole('listitem').first()).toContainText('Tú')

  await page.goto(`/to-review?form=${slug}`)
  const row = page.getByRole('row').nth(1)
  await expect(row).toContainText('ha escrito')
  await row.getByRole('link').click()
  await expect(conversation(page)).toContainText('Espera que le contestes.')
  await expectAccessible(page)
  await page.goto(`/manage/${slug}`)
  await expect(page.getByText('Con un mensaje sin contestar')).toHaveCount(1)
  await page.goto(`/manage/${slug}/submissions/${number}`)
  await conversation(page).getByRole('button', { name: 'No hace falta contestar' }).click()
  await expect(conversation(page)).not.toContainText('Espera que le contestes.')
  await expect(conversation(page).getByRole('button', { name: 'Escribir' })).toBeFocused()
})

test('what is answered to an email goes back to its request', async ({ page }) => {
  const { slug, title } = await aRequest(page)
  const headers = origin(page)
  await page.request.put(`/api/manage/forms/${slug}/by-email`, { headers, data: { isOn: true } })
  const vega = `vega-${crypto.randomUUID()}@example.org`
  await writeTo(slug, { from: `Vega Ruiz <${vega}>`, subject: 'Una ayuda', text: 'No puedo pagar.' })
  const told = await emailTo(vega, title)
  const address = told.ReplyTo[0]!.Address
  const code = /\+(re\.[^@]+)@/.exec(address)![1]!
  await writeTo(code, {
    from: 'Vega <otra@example.org>',
    subject: `Re: ${told.Subject}`,
    text: 'Se me olvidaba el papel.\n\nEl 2 de enero, la Universidad escribió:\n> Ha llegado tu solicitud.',
    files: [{ name: 'papel.txt', content: 'Un papel.' }],
  })
  await page.goto(`/manage/${slug}`)
  await expect(async () => {
    await page.reload()
    await expect(page.getByText('Con un mensaje sin contestar')).toHaveCount(1, { timeout: 1000 })
  }).toPass({ timeout: 20_000 })
  await expect(page.getByRole('main').getByRole('row')).toHaveCount(2)
  await page.getByRole('main').getByRole('row').nth(1).getByRole('link').first().click()
  const message = conversation(page).getByRole('listitem').first()
  await expect(message).toContainText('Vega Ruiz')
  await expect(message).toContainText('desde otra dirección, otra@example.org')
  await expect(message).toContainText('Se me olvidaba el papel.')
  await expect(message).not.toContainText('Ha llegado tu solicitud')
  await expect(conversation(page).getByRole('link', { name: 'Descargar «papel.txt»' })).toBeVisible()
  await expectAccessible(page)
  await write(page, 'Contestar', 'Gracias, ya lo tenemos.')
  await expect(conversation(page)).not.toContainText('Espera que le contestes.')
  const answered = await emailTo(vega, title, told.ID)
  expect(answered.Text).toContain('Gracias, ya lo tenemos.')
  const link = /https?:\S+\/reply\/\S+/.exec(answered.Text)![0]
  await page.goto(new URL(link).pathname)
  await expect(conversation(page)).toContainText('Con papel.txt.')
  await expect(conversation(page)).toContainText('desde otra@example.org')
  await expectAccessible(page)
})
