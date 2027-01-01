import { type Browser, expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { emailTo } from './mailbox.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, choose, openAsMarcos } from './settings.ts'
import { openAs } from './sign-in.ts'

/** A request of Inés, to which Marcos has sent something with its account for each reason. */
async function receive(page: Page, browser: Browser, reasons: string[]) {
  const form: Form = { ...newForm(aTitle()), request: true, contact: 'salas@example.org' }
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'why', label: 'Para qué' }]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  await page.goto(`/manage/${slug}/settings`)
  await askForAccount(page)
  await choose(page, 'Se puede cambiar lo enviado')
  const other = await openAsMarcos(browser, slug)
  await expect(other.getByLabel('Para qué')).toBeVisible()
  const numbers: string[] = []
  for (const why of reasons) {
    // oxlint-disable-next-line no-await-in-loop -- One after another: their order is what is seen.
    const sent = await other.request.post(`/api/forms/${slug}/submissions`, {
      headers: { ...origin(other), 'x-forwarded-for': '198.51.179.2' },
      data: { version: 1, key: randomUUID(), answers: { why }, isAnonymous: false },
    })
    expect(sent.status()).toBe(201)
    // oxlint-disable-next-line no-await-in-loop -- The same.
    numbers.push((await sent.json()).number)
  }
  return { slug, other, numbers, title: form.title }
}

const bar = (page: Page) => page.getByRole('group', { name: 'En qué está' })
const press = (page: Page, name: string) => bar(page).getByRole('button', { name }).click()
const dialog = (page: Page) => page.getByRole('dialog')
const confirm = (page: Page, name: string) => dialog(page).getByRole('button', { name }).click()
const done = (page: Page) => page.getByRole('region', { name: 'Qué se ha hecho' })
const standing = (page: Page) => page.getByRole('region', { name: 'En qué está' })

test('a request is reviewed, and who has sent it knows in what state it is', async ({ page, browser }) => {
  const { slug, other } = await receive(page, browser, [])
  await other.getByLabel('Para qué').fill('Un examen')
  await other.getByRole('button', { name: 'Enviar' }).click()
  await expect(other.getByText('Puedes cambiarla hasta que la empiecen a revisar.')).toBeVisible()
  await other.getByRole('main').getByRole('link', { name: 'Mis envíos' }).click()
  await expect(standing(other)).toContainText('Ha llegado, y está pendiente de revisar.')
  await expect(other.getByRole('link', { name: 'Cambiar' })).toBeVisible()
  const number = other.url().split('/').at(-1)!

  await page.goto(`/manage/${slug}/submissions/${number}`)
  await expect(bar(page)).toContainText('Recibida')
  await expect(done(page)).toHaveCount(0)
  await press(page, 'Poner en revisión')
  await expect(done(page)).toContainText('En revisión')
  // What was pressed is not there any more.
  await expect(bar(page).getByRole('status')).toBeFocused()
  await other.reload()
  await expect(standing(other)).toContainText('Ya la están revisando.')
  await expect(other.getByText('Ya no se puede cambiar.')).toBeVisible()

  await press(page, 'Denegar')
  await expect(dialog(page)).toContainText('Denegar la solicitud de Marcos Vidal')
  await confirm(page, 'Denegar')
  await expect(dialog(page).getByText('Escribe por qué.')).toBeVisible()
  await expect(dialog(page).getByRole('textbox')).toBeFocused()
  await expectAccessible(page)
  await dialog(page).getByRole('textbox').fill('Ese día está ocupada.')
  await confirm(page, 'Denegar')
  await expect(dialog(page)).toHaveCount(0)
  await expect(done(page).getByRole('listitem').first()).toContainText(/Denegada.*Tú.*Ese día está ocupada\./)
  await expect(bar(page)).toContainText('No queda ninguna por revisar.')
  await expectAccessible(page)

  await other.reload()
  await expect(standing(other)).toContainText('Ya está resuelta: no la han aceptado.')
  await expect(standing(other)).toContainText('Ese día está ocupada.')
  await expect(standing(other)).not.toContainText('Inés')
  await expect(standing(other).getByRole('link', { name: 'salas@example.org' })).toBeVisible()
  await expectAccessible(other)
  await other.goto('/sent')
  await expect(other.getByRole('row', { name: number })).toContainText('Denegada')
  await expectAccessible(other)
})

test('who sends it without its account keeps a link, and an email says that there is news', async ({
  page,
  browser,
}) => {
  const title = aTitle()
  const form: Form = {
    ...newForm(title),
    request: true,
    contact: 'salas@example.org',
    responsible: 'Espacios',
  }
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('text'), id: 'why', label: 'Para qué' },
    { ...newQuestion('email'), id: 'email', label: 'Tu correo' },
  ]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)

  const anyone = await (await browser.newContext()).newPage()
  await anyone.goto(`/${slug}`)
  await anyone.getByLabel('Para qué').fill('Un examen')
  const address = `${randomUUID()}@example.org`
  await anyone.getByLabel('Tu correo').fill(address)
  await anyone.getByRole('button', { name: 'Enviar' }).click()
  const link = anyone.getByRole('textbox', { name: 'Guarda este enlace para saber en qué está' })
  const kept = await link.inputValue()
  expect(kept).toMatch(/\/reply\/[\dA-Z]{4}-[\dA-Z]{4}-[\dA-Z]{4}$/)
  await expectAccessible(anyone)
  // In a computer of several people, the next one does not find it.
  await anyone.goto('/')
  await anyone.goBack()
  await expect(anyone.getByRole('heading', { name: 'Hemos recibido tu respuesta' })).toBeVisible()
  await expect(link).toHaveCount(0)
  await anyone.goto(kept)
  await expect(standing(anyone)).toContainText('Ha llegado, y está pendiente de revisar.')
  await expectAccessible(anyone)

  await page.goto(`/manage/${slug}`)
  await page.getByRole('link', { name: /^[\dA-Z]{4}-[\dA-Z]{4}$/ }).click()
  await press(page, 'Denegar')
  await expect(dialog(page)).toContainText(`A ${address}. Dice que hay novedades, y no cuáles.`)
  await dialog(page).getByRole('textbox').fill('Ese día está ocupada.')
  await expectAccessible(page)
  await confirm(page, 'Denegar')
  await expect(done(page)).toContainText('Tú · se le avisó por correo')

  const message = await emailTo(address, `Hay novedades en tu solicitud: ${title}`)
  expect(message.Text).not.toContain('ocupada')
  expect(message.Text).toContain(new URL(kept).pathname)
  await anyone.goto(kept)
  await expect(standing(anyone)).toContainText('Ese día está ocupada.')
  await expect(anyone.getByText('Inés')).toHaveCount(0)
  await expectAccessible(anyone)
})

test('a comment can be only for the ones that review it', async ({ page, browser }) => {
  const { slug, other, numbers } = await receive(page, browser, ['Un examen'])
  await page.goto(`/manage/${slug}/submissions/${numbers[0]}`)
  await press(page, 'Aceptar')
  await dialog(page).getByRole('textbox', { name: 'Comentario' }).fill('Avisar a conserjería.')
  await dialog(page).getByRole('checkbox', { name: 'Que lo lea quien la envió' }).uncheck()
  await confirm(page, 'Aceptar')
  await expect(done(page)).toContainText('Comentario · no lo lee quien la envió')
  await other.goto(`/sent/${numbers[0]}`)
  await expect(standing(other)).toContainText('Ya está resuelta: la han aceptado.')
  await expect(other.getByText('Avisar a conserjería.')).toHaveCount(0)

  // Anybody can be wrong.
  await press(page, 'Volver a revisarla')
  await confirm(page, 'Volver a revisarla')
  await expect(bar(page)).toContainText('En revisión')
})

test('nothing that somebody else has done is lost, nor what is being written', async ({ page, browser }) => {
  const { slug, numbers } = await receive(page, browser, ['Un examen'])
  await page.goto(`/manage/${slug}/submissions/${numbers[0]}`)
  await press(page, 'Denegar')
  await dialog(page).getByRole('textbox').fill('Ese día está ocupada.')
  const moved = await page.request.put(`/api/manage/forms/${slug}/submissions/${numbers[0]}/state`, {
    headers: origin(page),
    data: { from: 'received', state: 'accepted' },
  })
  expect(moved.status()).toBe(200)
  await confirm(page, 'Denegar')
  await expect(dialog(page).getByRole('alert')).toContainText('ahora está «Aceptada»')
  await expect(dialog(page).getByRole('textbox')).toHaveValue('Ese día está ocupada.')
  await confirm(page, 'Cancelar')
  await expect(bar(page)).toContainText('Aceptada')
  await expect(done(page).getByRole('listitem')).toHaveCount(2)
})

test('from one to the next one, and only the ones of a state', async ({ page, browser }) => {
  const { slug, numbers } = await receive(page, browser, ['Un examen', 'Una reunión', 'Una obra'])
  await page.goto(`/manage/${slug}`)
  const counts = page.getByRole('navigation', { name: 'Qué respuestas se ven' })
  await expect(counts.getByRole('link', { name: '3 Recibidas' })).toBeVisible()
  await page.getByRole('link', { name: numbers[2]! }).click()
  await press(page, 'Aceptar')
  await confirm(page, 'Aceptar')
  await bar(page).getByRole('link', { name: 'Siguiente por revisar' }).click()
  await expect(page.getByRole('heading', { name: numbers[1]! })).toBeVisible()
  await expect(bar(page)).toContainText('Recibida')

  await page.getByRole('link', { name: 'Volver a las respuestas' }).click()
  await counts.getByRole('link', { name: '1 Aceptada' }).click()
  await expect(page.getByRole('heading', { name: '1 de 3 respuestas' })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'Aceptada' })).toBeVisible()
  await expect(page.getByRole('link', { name: numbers[1]! })).toHaveCount(0)
  await expectAccessible(page)
  await counts.getByRole('link', { name: '0 Denegadas' }).click()
  await expect(page.getByText('Ninguna está «Denegada»')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Ver todas' }).click()
  await expect(page.getByRole('heading', { name: '3 respuestas' })).toBeVisible()
})

test('a form is made into a request, if it is not a questionnaire', async ({ page, isMobile }) => {
  test.skip(isMobile, 'It is edited in a computer')
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'why', label: 'Para qué' }]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: /^Solicitud/ }).click()
  await choose(page, 'Es una solicitud')
  const properties = page.getByRole('main').locator('#properties')
  await expect(properties).toContainText('Ya está resuelta: la han aceptado.')
  // By default, who answers does not sign in.
  await expect(properties).toContainText('al enviarla sale un enlace, y quien lo guarde ve en qué está')
  await expect(properties).toContainText('añade una pregunta de tipo correo')
  await expectAccessible(page)

  await page.getByRole('button', { name: /^Cuestionario/ }).click()
  const quiz = page.getByRole('checkbox', { name: /^Es un cuestionario/ })
  await expect(quiz).toHaveAttribute('aria-disabled', 'true')
  await expect(properties).toContainText('Es una solicitud, y no puede ser las dos cosas.')
  await quiz.press('Space')
  await expect(quiz).not.toBeChecked()

  await page.getByRole('link', { name: 'Publicar' }).click()
  await expect(page.getByText(/Es una solicitud\. Al enviarla sale un enlace/)).toBeVisible()
})
