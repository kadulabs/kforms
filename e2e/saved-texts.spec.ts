import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { writeTo } from './inbox.ts'
import { emailTo } from './mailbox.ts'
import { aTitle, createForm, origin, sendAsAnyone } from './new-form.ts'
import { openAs } from './sign-in.ts'

// To answer many requests in less time: what is always the same is kept, and the ones that are the same are joined.

const vegaOf = () => `vega-${crypto.randomUUID()}@example.org`

/** A request of Inés, that is published, and one that has arrived. */
async function receive(page: Page, email: string) {
  const form: Form = { ...newForm(aTitle()), request: true }
  form.pages[0]!.blocks[0]!.questions = [
    { id: 'email', type: 'email', label: 'Tu correo' },
    { id: 'what', type: 'text', label: 'Qué necesitas', multiline: true },
  ]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const manage = `/api/manage/forms/${slug}`
  const headers = origin(page)
  const published = await page.request.post(`${manage}/versions`, { headers, data: { revision: 1 } })
  expect(published.status()).toBe(201)
  await page.request.put(`${manage}/by-email`, { headers, data: { isOn: true } })
  await sendAsAnyone(page, slug, { email, what: 'Una ayuda.' })
  const { submissions } = await (await page.request.get(`${manage}/submissions`)).json()
  return { slug, title: form.title, number: submissions[0].number as string }
}

test('what is written again and again is kept, and used in any request', async ({ page }) => {
  const { slug, number } = await receive(page, vegaOf())
  await page.goto(`/manage/${slug}/submissions/${number}`)
  const box = page.getByRole('region', { name: 'Mensajes' })
  await box.getByRole('button', { name: 'Escribir' }).click()
  const saved = box.getByRole('button', { name: 'Textos guardados' })
  await saved.click()
  await expect(box).toContainText('Todavía no hay ninguno.')
  await box.getByRole('textbox').fill('Ven el martes.')
  const name = box.getByLabel('Guardar lo que has escrito, con el nombre')
  await box.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(box.getByRole('status')).toHaveText('Ponle un nombre, para encontrarlo después.')
  await expect(name).toBeFocused()
  await name.fill('Cita previa')
  // It keeps it, and the message is not sent.
  await name.press('Enter')
  await expect(box.getByRole('status')).toHaveText('Se ha guardado «Cita previa».')
  await expect(box.getByRole('button', { name: 'Enviar' })).toBeVisible()
  await name.fill('cita previa')
  await expect(box.getByRole('button', { name: 'Cambiar', exact: true })).toBeVisible()
  await expectAccessible(page)
  await box.getByRole('button', { name: 'Cancelar' }).click()

  await page.getByRole('button', { name: 'Denegar' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Por qué').fill('Falta un papel.')
  await dialog.getByRole('button', { name: 'Textos guardados' }).click()
  await dialog.getByRole('button', { name: /^Cita previa/ }).click()
  await expect(dialog.getByLabel('Por qué')).toBeFocused()
  await expect(dialog.getByLabel('Por qué')).toHaveValue('Falta un papel.\n\nVen el martes.')
  await dialog.getByRole('button', { name: 'Textos guardados' }).click()
  await dialog.getByRole('button', { name: 'Quitar «Cita previa»' }).click()
  await expect(dialog.getByRole('button', { name: 'Deshacer' })).toBeFocused()
  await expect(dialog.getByRole('button', { name: /^Cita previa/ })).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Deshacer' }).click()
  await expect(dialog.getByRole('button', { name: /^Cita previa/ })).toBeVisible()
  await expectAccessible(page)
})

test('an email about a request that was already there is joined with it', async ({ page }) => {
  const vega = vegaOf()
  const { slug, title, number } = await receive(page, vega)
  await writeTo(slug, { from: `Vega Ruiz <${vega}>`, subject: 'Me faltaba esto', text: 'El papel.' })
  const told = await emailTo(vega, title)
  const other = /[\dA-Z]{4}-[\dA-Z]{4}/.exec(told.Text)![0]
  await page.goto(`/manage/${slug}/submissions/${other}`)
  await expect(page.getByText('Otra solicitud de la misma persona:')).toContainText(number)
  await page.getByRole('button', { name: 'Juntarla con ella' }).click()
  const dialog = page.getByRole('dialog', { name: `¿Juntar la ${other} con otra?` })
  await dialog.getByText('Con otra', { exact: true }).click()
  await dialog.getByLabel('Su número').fill(other.toLowerCase())
  await dialog.getByRole('button', { name: 'Juntarlas' }).click()
  await expect(dialog).toContainText('Es el número de ésta.')
  await expectAccessible(page)
  await dialog.getByText(number).click()
  await dialog.getByRole('button', { name: 'Juntarlas' }).click()
  await expect(page).toHaveURL(`/manage/${slug}/submissions/${number}`)
  await expect(page.getByRole('group', { name: `La ${other} ya está aquí, en «Mensajes».` })).toBeFocused()
  await expect(page.getByRole('region', { name: 'Mensajes' }).getByRole('listitem')).toContainText(
    `llegó como ${other}`,
  )
  await expectAccessible(page)

  // Its old link says where it is.
  await page.goto(new URL(/https?:\S+\/reply\/\S+/.exec(told.Text)![0]).pathname)
  await expect(page.getByText('ahora son una sola')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: `Ver la ${number}` }).click()
  await expect(page.getByRole('region', { name: 'Mensajes' })).toContainText('El papel.')
})
