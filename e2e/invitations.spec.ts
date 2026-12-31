import { type Browser, expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { emailTo } from './mailbox.ts'
import { origin } from './new-form.ts'
import { askForAccount, choose, heading, openSettings, send } from './settings.ts'

/** One that no other test uses. */
const anAddress = (name: string) => `${name}-${crypto.randomUUID().slice(0, 8)}@example.org`
const emails = (page: Page) => page.getByLabel('Correos')
const status = (page: Page, text: string) => page.getByRole('listitem').filter({ hasText: text })
const row = (page: Page, email: string) => page.getByRole('row').filter({ hasText: email })
const sample = (page: Page) => page.frameLocator('iframe[title="El correo, como se recibe"]')

/** The page to invite people to a form of Inés. */
async function openInvite(page: Page) {
  const opened = await openSettings(page)
  await page.goto(`/manage/${opened.slug}/share/invite`)
  await expect(emails(page)).toBeVisible()
  return opened
}

async function inviteThem(page: Page, ...addresses: string[]) {
  await emails(page).fill(addresses.join('\n'))
  await page.getByRole('button', { name: /^Enviar \d+ invitaci/ }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByRole('heading', { name: 'Invitaciones' })).toBeVisible()
}

/** What the email says to press. */
async function openLink(browser: Browser, text: string, address: RegExp) {
  const other = await (await browser.newContext()).newPage()
  await other.goto(address.exec(text)![0])
  return other
}
const toAnswer = /https?:\S+\?i=[\w-]+/
const toStop = /https?:\S+\/no-more-emails\?i=[\w-]+/

test('people are invited by email, and it is known who has answered', async ({ page, browser }) => {
  const { slug, title } = await openSettings(page)
  await page.goto(`/manage/${slug}/share`)
  await page
    .getByRole('region', { name: 'Invitar por correo' })
    .getByRole('link', { name: 'Invitar' })
    .click()

  const [ana, leo] = [anAddress('ana'), anAddress('leo')]
  await emails(page).fill(`Ana Gil <${ana}>; ${leo}\nColegio Los Olmos\n${ana.toUpperCase()}`)
  await expect(status(page, '2 correos para invitar')).toBeVisible()
  await expect(status(page, '1 no es un correo')).toContainText('Colegio Los Olmos (línea 2)')
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Quitarlo el que no es un correo' }).click()
  await page.getByRole('button', { name: 'Quitarlo el correo repetido' }).click()
  await expect(emails(page)).toHaveValue(`Ana Gil <${ana}>; ${leo}`)

  // It is seen as it will be received, while it is being written.
  await expect(sample(page).getByRole('heading')).toHaveText(title)
  await page.getByLabel('Mensaje').fill('Hola:\n\nEs la semana que viene.')
  await expect(sample(page).getByText('Es la semana que viene.')).toBeVisible()
  await page.getByRole('button', { name: 'Enviarme una prueba' }).click()
  await expect(page.getByText('Enviada a ines@example.org')).toBeVisible()
  expect((await emailTo('ines@example.org', title)).Text).toContain('Es la semana que viene.')

  await page.getByLabel('Asunto').fill('')
  await page.getByRole('button', { name: 'Enviar 2 invitaciones' }).click()
  await expect(page.getByLabel('Asunto')).toBeFocused()
  await expect(page.getByText('Escribe un asunto.')).toBeVisible()
  await page.getByLabel('Asunto').fill(`Ven: ${title}`)
  await page.getByRole('button', { name: 'Enviar 2 invitaciones' }).click()
  // Pressing Enter by mistake does not send them.
  const question = page.getByRole('alertdialog', { name: '¿Enviar 2 invitaciones?' })
  await expect(question.getByRole('button', { name: 'Cancelar' })).toBeFocused()
  await expectAccessible(page)
  await question.getByRole('button', { name: 'Enviar' }).click()

  await expect(page.getByRole('heading', { name: 'Invitaciones' })).toBeVisible()
  await expect(page.getByRole('row')).toHaveCount(3)
  const { From, Subject, Text } = await emailTo(ana, title)
  expect(From.Name).toBe('Inés Robledo, de Universidad de Ejemplo')
  expect(Subject).toBe(`Ven: ${title}`)
  await expect(page.getByText('Enviadas 2 invitaciones.')).toBeVisible({ timeout: 15_000 })
  await expect(row(page, ana)).toContainText('Sin responder')
  await expectAccessible(page)

  const other = await openLink(browser, Text, toAnswer)
  await expect(other.getByText('quien creó el formulario sabrá si has respondido')).toBeVisible()
  // Who copies the address does not give what is only of this person.
  await expect(other).toHaveURL(new RegExp(`/${slug}$`))
  await expectAccessible(other)
  await other.reload()
  await expect(other.getByText('Te han invitado por correo')).toBeVisible()
  await other.getByLabel('Aula').fill('Sala 2')
  await send(other)
  await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')

  await page.reload()
  await expect(row(page, ana)).toContainText('Ha respondido')
  const counts = page.getByRole('navigation', { name: 'Personas invitadas, según su estado' })
  await expect(
    counts.getByRole('link', { name: 'Han respondido' }).or(counts.getByText('Ha respondido')),
  ).toBeVisible()
  await counts.getByRole('link', { name: 'Sin responder' }).click()
  await expect(page.getByRole('row')).toHaveCount(2)
  await expect(row(page, leo)).toBeVisible()
  await page.getByRole('searchbox', { name: 'Buscar un correo' }).fill('zzz')
  await expect(page.getByText('Ningún correo tiene «zzz»')).toBeVisible()
  await page.getByRole('link', { name: 'Ver todas' }).click()
  await expect(page.getByRole('row')).toHaveCount(3)
  await page.getByRole('link', { name: 'Volver a «Compartir»' }).click()
  await expect(page.getByText('Has invitado a 2. Ha respondido 1.')).toBeVisible()
})

test('who does not want more emails says it', async ({ page, browser }) => {
  const { slug, title } = await openInvite(page)
  const ana = anAddress('ana')
  await inviteThem(page, ana)
  const { Text } = await emailTo(ana, title)
  const other = await openLink(browser, Text, toStop)
  await expect(heading(other)).toHaveText('¿No quieres más correos de este formulario?')
  await expectAccessible(other)
  await other.getByRole('button', { name: 'No quiero más correos' }).click()
  await expect(heading(other)).toHaveText('No recibirás más correos de este formulario')
  await expect(heading(other)).toBeFocused()
  await expectAccessible(other)

  await page.reload()
  await expect(row(page, ana)).toContainText('No quiere más correos')
  // Without it in the list, somebody could invite it again.
  await expect(row(page, ana).getByRole('button')).toHaveCount(0)

  await other.reload()
  await other.getByRole('button', { name: 'Volver a recibir correos' }).click()
  await expect(heading(other)).toHaveText('¿No quieres más correos de este formulario?')
  await other.getByRole('link', { name: 'Ir al formulario' }).click()
  await expect(other.getByLabel('Aula')).toBeVisible()
  await expect(other.getByText('Te han invitado por correo')).toBeVisible()
  await expect(other).toHaveURL(new RegExp(`/${slug}$`))
})

test('somebody can be taken away, and come back', async ({ page }) => {
  await openInvite(page)
  const [ana, leo] = [anAddress('ana'), anAddress('leo')]
  await inviteThem(page, ana, leo)
  await row(page, ana).getByRole('button', { name: 'Quitar' }).click()
  await expect(page.getByText(`Has quitado a ${ana}.`)).toBeVisible()
  await expect(page.getByRole('row')).toHaveCount(2)
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByRole('row')).toHaveCount(3)

  await page.getByRole('link', { name: 'Invitar a más' }).click()
  await emails(page).fill(`${ana}\n${leo}`)
  await expect(status(page, '2 ya tienen su invitación')).toBeVisible()
  await page.getByRole('button', { name: 'Enviar las invitaciones' }).click()
  await expect(page.getByText('Ya has invitado a todas estas personas.')).toBeVisible()
  await expect(emails(page)).toBeFocused()
})

test('the ones of the list of who can answer are already known', async ({ page }) => {
  const { slug } = await openSettings(page)
  await choose(page, 'Sólo las personas y grupos que digas', 'radio')
  const address = `/api/manage/forms/${slug}/allowlist`
  const [ana, leo, eva] = [anAddress('ana'), anAddress('leo'), anAddress('eva')]
  await page.request.post(address, { data: { emails: [ana, leo] }, headers: origin(page) })
  await page.goto(`/manage/${slug}/share/invite`)
  await page.getByRole('button', { name: 'Añadir las 2 personas de la lista' }).click()
  await expect(page.getByRole('button', { name: 'Añadidas las 2 personas de la lista' })).toBeVisible()
  await emails(page).fill(`${await emails(page).inputValue()}\n${eva}`)
  await expect(status(page, '1 no está en la lista')).toContainText(eva)
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Añadirlo a la lista' }).click()
  await expect(status(page, 'no está en la lista')).toHaveCount(0)
  await expect(status(page, '3 correos para invitar')).toBeVisible()
})

test('in an anonymous form it is not said who has answered', async ({ page, browser }) => {
  const { slug, title } = await openSettings(page)
  await askForAccount(page)
  await choose(page, 'Respuestas anónimas')
  await page.goto(`/manage/${slug}/share/invite`)
  const ana = anAddress('ana')
  await inviteThem(page, ana, anAddress('leo'))
  await expect(page.getByText('No se dice')).toBeVisible()
  await expect(row(page, ana)).toContainText('Enviada', { timeout: 15_000 })
  await expectAccessible(page)
  const { Text } = await emailTo(ana, title)
  expect(Text).toContain('pero no si tú lo has hecho')
  const other = await openLink(browser, Text, toAnswer)
  await expect(other.getByRole('heading', { name: 'Entra con tu cuenta para responder' })).toBeVisible()

  // It was said to them.
  await page.goto(`/manage/${slug}/settings`)
  await page.getByRole('checkbox', { name: /^Respuestas anónimas/ }).click()
  await expect(page.getByText('No se puede cambiar: has invitado por correo a personas')).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /^Respuestas anónimas/ })).toBeChecked()
})

test('a day later, it is reminded to who has not answered', async ({ page }) => {
  const { slug } = await openInvite(page)
  await inviteThem(page, anAddress('ana'), anAddress('leo'))
  await expect(page.getByText('Enviadas 2 invitaciones.')).toBeVisible({ timeout: 15_000 })
  await expect(
    page.getByRole('button', { name: 'Recordárselo a las 2 sin responder' }),
  ).toHaveAccessibleDescription('Podrás recordárselo cuando pase un día.')

  // As if that day had passed.
  await page.route(/\/api\/.*\/invitations(\?.*)?$/, async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, json: { ...(await response.json()), canRemind: true, toRemind: 2 } })
  })
  let sent: unknown
  await page.route(/\/invitations\/reminders$/, async (route) => {
    sent = route.request().postDataJSON()
    await route.fulfill({ json: {} })
  })
  await page.reload()
  await page.getByRole('link', { name: 'Recordárselo a las 2 sin responder' }).click()
  await expect(page.getByText('A 2 personas que no han respondido.')).toBeVisible()
  await expect(sample(page).getByText('te recuerda que aún puedes responder')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Enviar 2 recordatorios' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByText('Enviados 2 recordatorios.')).toBeVisible()
  await expect(page).toHaveURL(new RegExp(`/${slug}/share/invitations$`))
  expect(sent).toMatchObject({ message: expect.stringContaining('Todavía estás a tiempo') })
})

test('with a closed form, or without a server of email, the page says why nobody can be invited', async ({
  page,
}) => {
  const { slug } = await openSettings(page)
  const invite = page.getByRole('region', { name: 'Invitar por correo' })
  await page.route(new RegExp(`/api/manage/forms/${slug}$`), async (route) => {
    const response = await route.fetch()
    const { notified: _, ...body } = await response.json()
    await route.fulfill({ response, json: body })
  })
  await page.goto(`/manage/${slug}/share`)
  await expect(invite).toContainText('falta un servidor de correo')
  await page.unrouteAll()
  await page.request.patch(`/api/manage/forms/${slug}`, { data: { state: 'closed' }, headers: origin(page) })
  await page.reload()
  await expect(invite).toContainText('Está cerrado: ábrelo antes de invitar a nadie.')
  await page.goto(`/manage/${slug}/share/invite`)
  await expect(page).toHaveURL(new RegExp(`/${slug}/share$`))
})
