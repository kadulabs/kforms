import { type Browser, expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, choose, openAsMarcos } from './settings.ts'
import { openAs } from './sign-in.ts'

/** To ask for a room. */
function room(): Form {
  const form: Form = { ...newForm(aTitle()), request: true, contact: 'salas@example.org' }
  form.pages[0]!.blocks[0]!.questions = [{ id: 'why', type: 'text', label: 'Para qué', required: true }]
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
async function send(other: Page, slug: string) {
  const sent = await other.request.post(`/api/forms/${slug}/submissions`, {
    headers: { ...origin(other), 'x-forwarded-for': '198.51.183.2' },
    data: { version: 1, key: randomUUID(), answers: { why: 'Una reunión' }, isAnonymous: false },
  })
  expect(sent.status()).toBe(201)
  return (await sent.json()) as { number: string; code?: string }
}
/** A request of Inés, to which Marcos has sent something with its account. */
async function receive(page: Page, browser: Browser) {
  const slug = await publish(page, room())
  await page.goto(`/manage/${slug}/settings`)
  await askForAccount(page)
  const other = await openAsMarcos(browser, slug)
  await expect(other.getByLabel('Para qué')).toBeVisible()
  const { number } = await send(other, slug)
  return { slug, other, number }
}

const standing = (page: Page) => page.getByRole('region', { name: 'En qué está' })
const button = (page: Page) => page.getByRole('button', { name: 'Retirar la solicitud' })

test('who has sent a request withdraws it, and who reviews it knows why', async ({ page, browser }) => {
  const { slug, other, number } = await receive(page, browser)
  await other.goto(`/sent/${number}`)
  await button(other).click()
  const dialog = other.getByRole('dialog', { name: '¿Retirar la solicitud?' })
  const why = dialog.getByLabel('Por qué la retiras, si lo quieres decir')
  await expect(why).toBeFocused()
  await expect(dialog).toContainText('quien la recibió lo sigue viendo')
  await expectAccessible(other)

  // Nothing is done until it is said so.
  await dialog.getByRole('button', { name: 'No retirarla' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(button(other)).toBeFocused()
  await expect(standing(other)).toContainText('Recibida')

  await button(other).click()
  await why.fill('Hemos cambiado la reunión de día.')
  await dialog.getByRole('button', { name: 'Retirar la solicitud' }).click()
  await expect(other.getByText('Has retirado la solicitud.')).toBeFocused()
  await expect(standing(other).getByRole('listitem').first()).toContainText('Retirada')
  await expect(standing(other)).toContainText('ya no la va a revisar nadie')
  await expect(standing(other)).toContainText('Lo que explicaste')
  await expect(button(other)).toHaveCount(0)
  await expectAccessible(other)
  await other.goto('/sent')
  await expect(other.getByRole('row', { name: number })).toContainText('Retirada')

  await page.goto(`/manage/${slug}`)
  await page
    .getByRole('navigation', { name: 'Qué respuestas' })
    .getByRole('link', { name: '1 Retirada' })
    .click()
  await page.getByRole('link', { name: number }).click()
  const done = page.getByRole('region', { name: 'Qué se ha hecho' })
  await expect(done.getByRole('listitem').first()).toContainText(
    /Retirada.*Quien la envió.*Lo que explica.*Hemos cambiado la reunión de día\./,
  )
  await expect(page.getByText('No queda ninguna por revisar.')).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Volver a revisarla' }).click()
  const again = page.getByRole('dialog')
  await expect(again).toContainText('vuelve a revisarla sólo si te lo ha pedido')
  await again.getByRole('button', { name: 'Volver a revisarla' }).click()
  await expect(done.getByRole('listitem').first()).toContainText('En revisión')
  await other.goto(`/sent/${number}`)
  await expect(button(other)).toBeVisible()
  await other.context().close()
})

test('with its link, and not when it has just been decided', async ({ page, browser }) => {
  const slug = await publish(page, room())
  const anyone = await (await browser.newContext()).newPage()
  await anyone.goto(`/${slug}`)
  const { number, code } = await send(anyone, slug)
  await anyone.goto(`/reply/${code}`)
  await button(anyone).click()
  const moved = await page.request.put(`/api/manage/forms/${slug}/submissions/${number}/state`, {
    headers: origin(page),
    data: { from: 'received', state: 'accepted' },
  })
  expect(moved.status()).toBe(200)
  const dialog = anyone.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Retirar la solicitud' }).click()
  await expect(anyone.getByText('Ya no se puede retirar.')).toBeFocused()
  await expect(standing(anyone).getByRole('listitem').first()).toContainText('Aceptada')
  await expect(button(anyone)).toHaveCount(0)

  const another = await send(anyone, slug)
  await anyone.goto(`/reply/${another.code}`)
  await button(anyone).click()
  await dialog.getByRole('button', { name: 'Retirar la solicitud' }).click()
  await expect(anyone.getByText('Has retirado la solicitud.')).toBeFocused()
  await expectAccessible(anyone)
  await anyone.context().close()
})

test('whether it can be withdrawn is chosen in the settings', async ({ page, browser }) => {
  const { slug, other, number } = await receive(page, browser)
  await page.goto(`/manage/${slug}/settings`)
  const group = page.getByRole('region', { name: 'Solicitud', exact: true })
  await expect(group.getByRole('checkbox', { name: 'Se puede retirar' })).toBeChecked()
  await expect(group).not.toContainText('Después puede enviar otra')
  await choose(page, 'Una respuesta por persona', 'checkbox')
  await expect(group).toContainText('Después puede enviar otra')
  await expectAccessible(page)
  const withdrawal = group.getByRole('checkbox', { name: 'Se puede retirar' })
  await withdrawal.click()
  await expect(withdrawal).not.toBeChecked()
  await expect(group.getByRole('status')).toContainText('Guardado')
  await other.goto(`/sent/${number}`)
  await expect(standing(other)).toContainText('Recibida')
  await expect(button(other)).toHaveCount(0)
  await other.context().close()
})
