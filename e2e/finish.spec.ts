import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { emailTo } from './mailbox.ts'
import { askForAccount, choose, openAsMarcos, openSettings, send } from './settings.ts'

const number = (page: Page) => page.locator('.receipt__number')
const received = (page: Page) =>
  expect(page.getByRole('heading', { name: 'Hemos recibido tu respuesta' })).toBeVisible()
const group = (page: Page) => page.getByRole('region', { name: 'Al terminar' })
const message = 'Te contestaremos en dos días.\nRecoge el material con tu carné.'

/** Who has no account, and arrives with the address. */
async function openAsAnyone(page: Page, slug: string) {
  const other = await (await page.context().browser()!.newContext()).newPage()
  await other.goto(`/${slug}`)
  return other
}

test('who answers reads the message of its owner, and can send another one', async ({ page }) => {
  const { slug } = await openSettings(page)
  await page.getByLabel('Mensaje al terminar').fill(message)
  await choose(page, 'Ofrecer enviar otra respuesta')
  await expect(group(page).getByText('Guardado')).toBeVisible()
  await expectAccessible(page)

  const other = await openAsAnyone(page, slug)
  await other.getByLabel('Aula').fill('3.1')
  await send(other)
  await received(other)
  await expect(other.getByText('Recoge el material con tu carné.')).toBeVisible()
  const first = await number(other).textContent()
  await expectAccessible(other)
  await other.getByRole('link', { name: 'Enviar otra respuesta' }).click()
  await expect(other.getByLabel('Aula')).toHaveValue('')
  await other.getByLabel('Aula').fill('3.2')
  await send(other)
  await received(other)
  await expect(number(other)).not.toHaveText(first!)

  await page.goto(`/manage/${slug}/preview/form`)
  await page.getByLabel('Aula').fill('Una prueba')
  await send(page)
  await expect(page.getByText('Te contestaremos en dos días.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Enviar otra respuesta' })).toBeVisible()
})

test('what has been answered is printed, and nobody can read it after leaving the page', async ({ page }) => {
  const { slug } = await openSettings(page)
  const other = await openAsAnyone(page, slug)
  const answer = other.getByText('Un secreto')
  await other.getByLabel('Aula').fill('Un secreto')
  await send(other)
  await received(other)
  await expect(answer).toBeHidden()
  await other.emulateMedia({ media: 'print' })
  await expect(answer).toBeVisible()
  await expect(number(other)).toBeVisible()
  await expect(other.getByRole('button', { name: 'Imprimir' })).toBeHidden()
  await other.emulateMedia({ media: 'screen' })

  await other.getByRole('link', { name: 'Ir al inicio' }).click()
  await expect(other).toHaveURL('/')
  await other.goBack()
  await received(other)
  await expect(answer).toHaveCount(0)
  await expect(other.getByText('Te hará falta si preguntas por tu respuesta.')).toBeVisible()
})

test('who answers with its account receives a copy', async ({ page, browser }) => {
  const { slug, title } = await openSettings(page)
  const copy = page.getByRole('checkbox', { name: 'Enviar una copia por correo' })
  await expect(copy).toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByText('Sólo si se responde con la cuenta')).toBeVisible()
  // It is the browser that marks it before asking the page.
  await copy.click({ force: true })
  await expect(copy).not.toBeChecked()
  await askForAccount(page)
  await choose(page, 'Enviar una copia por correo')
  await choose(page, 'Una respuesta por persona')
  await expect(page.getByText('Con una respuesta por persona no se puede')).toBeVisible()
  await expectAccessible(page)

  const other = await openAsMarcos(browser, slug)
  await other.getByLabel('Aula').fill('La del fondo')
  await send(other)
  await expect(other.getByText('Te enviamos una copia a marcos@example.org.')).toBeVisible()
  await expectAccessible(other)
  const { Subject, Text } = await emailTo('marcos@example.org', title)
  expect(Subject).toBe(`Tu respuesta a «${title}»`)
  expect(Text).toContain('La del fondo')
  expect(Text).toContain((await number(other).textContent())!)

  await choose(page, 'Respuestas anónimas')
  await expect(copy).not.toBeChecked()
  await expect(page.getByText('Con respuestas anónimas no se puede', { exact: true })).toBeVisible()
  await page.getByRole('checkbox', { name: /^Respuestas anónimas/ }).click()
  await expect(copy).toBeChecked()
})
