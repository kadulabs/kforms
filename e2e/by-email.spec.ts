import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { inbox, writeTo } from './inbox.ts'
import { emailTo } from './mailbox.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer<<>>\n%%EOF')

/** A request of Inés, with its questions. */
async function aRequest(page: Page) {
  const form: Form = { ...newForm(aTitle()), request: true, contact: 'ayudas@example.org' }
  form.pages[0]!.blocks[0]!.questions = [
    { id: 'name', type: 'text', label: 'Tu nombre', required: true },
    { id: 'email', type: 'email', label: 'Dónde te contestamos', required: true },
    { id: 'what', type: 'text', label: 'Qué necesitas', required: true, multiline: true },
    { id: 'papers', type: 'file', label: 'Documentos', kinds: ['pdf'], maxFiles: 2 },
  ]
  await openAs(page, 'ines', '/manage')
  return { slug: await createForm(page, form), title: form.title }
}
const publish = async (page: Page, slug: string) => {
  const url = `/api/manage/forms/${slug}/versions`
  const published = await page.request.post(url, { headers: origin(page), data: { revision: 1 } })
  expect(published.status()).toBe(201)
}
/** As it is done in its settings. */
const receive = async (page: Page, slug: string) => {
  const headers = origin(page)
  await page.request.put(`/api/manage/forms/${slug}/by-email`, { headers, data: { isOn: true } })
}
const settings = (page: Page) => page.getByRole('region', { name: 'Solicitudes por correo' })
const takes = (page: Page) => settings(page).getByRole('checkbox', { name: /^Recibir también/ })
const received = (page: Page) => page.getByRole('region', { name: 'Correo recibido' })
const answers = (page: Page) => page.getByRole('region', { name: 'Preguntas' })
/** In the table of its form, once it has arrived. */
const appears = (page: Page, text: string) =>
  expect(async () => {
    await page.reload()
    await expect(page.getByText(text).first()).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 20_000 })

test('a form also receives the requests that are sent to its address', async ({ page }) => {
  const { slug, title } = await aRequest(page)
  await page.goto(`/manage/${slug}/settings`)
  await expect(takes(page)).toBeDisabled()
  await expect(settings(page)).toContainText('Cuando lo publiques como solicitud')
  await publish(page, slug)
  await page.reload()
  await takes(page).click()
  await expect(takes(page)).toBeChecked()
  const address = settings(page).getByRole('textbox', { name: 'Dirección a la que hay que escribir' })
  await expect(address).toHaveValue(inbox.address.replace('@', `+${slug}@`))
  const goesTo = (part: string) => settings(page).getByRole('combobox', { name: part })
  await expect(goesTo('Lo que ha escrito')).toHaveValue('what')
  await expect(goesTo('Su dirección de correo')).toHaveValue('email')
  await expect(goesTo('Los ficheros')).toHaveValue('papers')
  await goesTo('El nombre de quien escribe').selectOption('Tu nombre')
  await expect(settings(page).getByRole('status').first()).toHaveText('Guardado')
  await expectAccessible(page)

  const vega = `vega-${crypto.randomUUID()}@example.org`
  await writeTo(slug, {
    from: `Vega Ruiz <${vega}>`,
    subject: 'Ayuda para la matrícula',
    text: 'No puedo pagar el segundo plazo.\n\nVega\n\nEl 20 de diciembre, Ayudas escribió:\n> Recuerda el plazo.',
    files: [
      { name: 'certificado.pdf', content: pdf },
      { name: 'notas.txt', content: 'Una nota.' },
      { name: 'abrir.exe', content: 'MZ' },
    ],
  })
  await page.goto(`/manage/${slug}`)
  await appears(page, vega)
  await page.getByRole('main').getByRole('row').nth(1).getByRole('link').first().click()
  await expect(page.getByText('por correo, sin comprobar quién es')).toBeVisible()
  const said = answers(page)
  await expect(said).toContainText('Vega Ruiz')
  await expect(said).toContainText('No puedo pagar el segundo plazo.')
  await expect(said).not.toContainText('Recuerda el plazo.')
  await expect(said).toContainText('certificado.pdf')
  await expect(received(page)).toContainText('notas.txt')
  await expect(received(page)).toContainText('«abrir.exe» es un programa: sólo está en el original.')
  await expect(received(page)).not.toContainText('certificado.pdf')
  const text = received(page).getByText('No puedo pagar el segundo plazo.')
  await expect(text).toBeHidden()
  await received(page).getByText('Ayuda para la matrícula').click()
  await expect(text).toBeVisible()
  await expectAccessible(page)
  const downloading = page.waitForEvent('download')
  await received(page).getByRole('link', { name: 'Descargar el original' }).click()
  expect((await downloading).suggestedFilename()).toMatch(/\.eml$/)

  // Who has written knows that it is here, and with which number.
  const number = page.url().split('/').at(-1)!
  const told = await emailTo(vega, title)
  expect(told.Subject).toBe(`Ha llegado tu solicitud: ${title}`)
  expect(told.Text).toContain(number)
})

test('what does not look like a request is apart, and it can become one', async ({ page }) => {
  const { slug } = await aRequest(page)
  await publish(page, slug)
  await receive(page, slug)
  await writeTo(slug, {
    from: 'Unai Costa <unai@example.org>',
    subject: 'Respuesta automática: Vacaciones',
    text: 'Vuelvo el 8 de enero.',
    headers: { 'auto-submitted': 'auto-replied' },
  })
  await page.goto(`/manage/${slug}`)
  await appears(page, 'Ha llegado 1 correo que no parecía una solicitud.')
  await page.getByRole('link', { name: 'Verlo' }).click()
  await expect(page.getByRole('heading', { name: 'Correos descartados' })).toBeVisible()
  const one = page.getByRole('main').getByRole('listitem')
  await expect(one).toHaveCount(1)
  await expect(one).toContainText('Lo ha escrito un programa')
  await one.getByText('Respuesta automática: Vacaciones').click()
  await expect(one).toContainText('Vuelvo el 8 de enero.')
  await expectAccessible(page)
  await one.getByRole('button', { name: /^Convertir en solicitud/ }).click()
  await expect(page.getByText('Ya es una solicitud.')).toBeVisible()
  await expect(answers(page)).toContainText('unai@example.org')
  await expect(answers(page)).toContainText('Vuelvo el 8 de enero.')
  await page.goto(`/manage/${slug}`)
  await expect(page.getByText('no parecía una solicitud')).toHaveCount(0)
  await page.goto(`/manage/${slug}/discarded-emails`)
  await expect(page.getByText('No hay ninguno')).toBeVisible()
  await expectAccessible(page)
})
