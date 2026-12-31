import { expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { expectAccessible } from './accessible.ts'
import { receive, scoreIn } from './corrected.ts'
import { emailTo } from './mailbox.ts'
import { origin } from './new-form.ts'
import { choose, openAsMarcos } from './settings.ts'

/** Nobody else receives anything there. */
const anAddress = () => `ana-${randomUUID().slice(0, 8)}@example.org`

/** Somebody answers without its account, and Inés corrects it. */
async function correctOneOf(page: Page, slug: string, email?: string) {
  const sent = await page.request.post(`/api/forms/${slug}/submissions`, {
    headers: { ...origin(page), 'x-forwarded-for': '198.51.128.2' },
    data: {
      version: 1,
      key: randomUUID(),
      answers: { first: { option: 'water' }, burn: 'Pondría agua', ...(email && { email }) },
    },
  })
  expect(sent.status()).toBe(201)
  const { number } = (await sent.json()) as { number: string }
  const marked = await page.request.patch(`/api/manage/forms/${slug}/submissions/${number}/marks/burn`, {
    headers: origin(page),
    data: { points: 1, comment: 'Falta avisar.' },
  })
  expect(marked.status()).toBe(200)
  return number
}

const dialog = (page: Page) => page.getByRole('alertdialog')
const linkIn = (html: string) => new URL(/href="([^"]*\/score\/[^"]*)"/.exec(html)![1]!).pathname

test('who answers without its account reads its score with the link of an email', async ({
  page,
  browser,
}) => {
  const slug = await receive(page, [], { asksEmail: true })
  const address = anAddress()
  const number = await correctOneOf(page, slug, address)
  await correctOneOf(page, slug)
  await page.goto(`/manage/${slug}`)
  await page.getByRole('button', { name: 'Publicar las notas' }).click()
  await expect(dialog(page)).toContainText(
    '1 no la podrá leer nadie: no se sabe quién la envió, ni su correo.',
  )
  const isTold = dialog(page).getByRole('checkbox', { name: 'Decírselo por correo' })
  await expect(isTold).toBeChecked()
  await expectAccessible(page)
  await dialog(page).getByRole('button', { name: 'Publicar 2 notas' }).click()
  await expect(page.getByText('2 notas publicadas. Se lo decimos por correo a 1.')).toBeVisible()

  const { HTML: html, Text: text, Subject: subject } = await emailTo(address, 'Ya está tu nota')
  expect(`${subject} ${text}`).toContain(number)
  expect(`${subject} ${text} ${html}`).not.toMatch(/2 de 3|Pondría agua|Falta avisar/)

  const anyone = await (await browser.newContext()).newPage()
  await anyone.goto(linkIn(html))
  const score = anyone.getByRole('region', { name: 'Tu nota' })
  await expect(score).toContainText('2 de 3')
  await expect(anyone.getByText('Falta avisar.')).toBeVisible()
  await expect(anyone.getByText('Este enlace es sólo tuyo')).toBeVisible()
  await expectAccessible(anyone)

  await page.getByRole('button', { name: 'Ocultar las notas' }).click()
  await dialog(page).getByRole('button', { name: 'Ocultar 2 notas' }).click()
  await expect(page.getByText('2 notas ocultadas.')).toBeVisible()
  await anyone.reload()
  await expect(anyone.getByRole('heading', { name: 'Esta nota no se puede ver ahora' })).toBeVisible()
  await expectAccessible(anyone)
  await anyone.context().close()
})

test('who answers with its account is told, and has to sign in to read it', async ({ page, browser }) => {
  const slug = await receive(page, [])
  await page.goto(`/manage/${slug}/settings`)
  await choose(page, 'Quien entre con su cuenta', 'radio')
  const other = await openAsMarcos(browser, slug)
  await other.getByRole('radio', { name: 'El agua' }).check()
  await other.getByRole('textbox', { name: 'Alguien se quema' }).fill('Pondría agua')
  await other.getByRole('button', { name: 'Enviar' }).click()
  await expect(other.getByText('que corrige una persona.')).toBeVisible()
  await page.goto(`/manage/${slug}`)
  await page
    .getByRole('link', { name: /^\w{4}-\w{4}$/ })
    .first()
    .click()
  await page.getByRole('radio', { name: '2', exact: true }).check()
  await scoreIn(page).getByRole('button', { name: 'Publicar su nota' }).click()
  await dialog(page).getByRole('button', { name: 'Publicar su nota' }).click()
  await expect(scoreIn(page)).toContainText('Nota publicada. Se lo decimos por correo.')
  const title = await page.title()
  const { Text: text } = await emailTo('marcos@example.org', `Ya está tu nota: ${title.split(' · ')[1]}`)
  expect(text).toContain('Te pedirá que entres con tu cuenta.')
  await other.goto(new URL(/https?:\S+\/sent\/\S+/.exec(text)![0]).pathname)
  await expect(other.getByRole('region', { name: 'Tu nota' })).toContainText('3 de 3')
})

test('it is said who is not going to be able to read its score', async ({ page }) => {
  const slug = await receive(page, [], { asksEmail: true })
  await page.goto(`/manage/${slug}/settings`)
  await choose(page, 'Cuando publiques las notas', 'radio')
  await expect(
    page.getByText('con un enlace que le llega al correo que escriba en «Tu correo».'),
  ).toBeVisible()
  await page.goto(`/manage/${slug}/publish`)
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible()
  await expect(page.getByText('nadie podrá leer')).toHaveCount(0)
  const number = await correctOneOf(page, slug, anAddress())
  await page.goto(`/manage/${slug}/submissions/${number}`)
  await scoreIn(page).getByRole('button', { name: 'Publicar su nota' }).click()
  await dialog(page).getByText('Decírselo por correo').click()
  await expect(dialog(page)).toContainText('Sólo se puede leer con el enlace del correo.')
  await dialog(page).getByRole('button', { name: 'Publicar su nota' }).click()
  await expect(scoreIn(page).getByText('Nota publicada.', { exact: true })).toBeVisible()
})

test('before publishing a form it is said that nobody will read its score', async ({ page }) => {
  const slug = await receive(page, [])
  await page.goto(`/manage/${slug}/publish`)
  await expect(page.getByText('nadie podrá leer después lo que corrijas. Pide el correo')).toBeVisible()
})

test('who answers without its account knows where the link is going to arrive', async ({ page }) => {
  const slug = await receive(page, [], { asksEmail: true })
  await page.goto(`/${slug}`)
  await page.getByRole('textbox', { name: 'Tu correo' }).fill('ana@example.org')
  await page.getByRole('radio', { name: 'El agua' }).check()
  await page.getByRole('textbox', { name: 'Alguien se quema' }).fill('Pondría agua')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(
    page.getByText('Cuando se publique tu nota, te pueden enviar a ana@example.org un enlace para leerla.'),
  ).toBeVisible()
  await expectAccessible(page)
})
