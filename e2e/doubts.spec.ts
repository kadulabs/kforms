import { type Browser, expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { emailTo } from './mailbox.ts'
import { aTitle, origin } from './new-form.ts'
import { choose, openAsMarcos } from './settings.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

/** Two pages. One of the questions has more help. */
const aForm = (more: Partial<Form> = {}): Form => ({
  ...newForm(aTitle()),
  pages: [
    {
      id: 'stay',
      title: 'La estancia',
      blocks: [
        {
          id: 'where',
          questions: [
            { id: 'centre', type: 'text', label: 'Centro', moreHelp: 'Vale cualquier universidad.' },
            { id: 'country', type: 'text', label: 'País' },
          ],
        },
      ],
    },
    {
      id: 'money',
      title: 'Los gastos',
      blocks: [{ id: 'costs', questions: [{ id: 'notes', type: 'text', label: 'Detalles' }] }],
    },
  ],
  ...more,
})

/** One that takes doubts, of Inés. */
async function takingDoubts(page: Page, { form = aForm(), ...settings }: Record<string, unknown> = {}) {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, form as Form, [])
  const data = { takesDoubts: true, ...settings }
  const response = await page.request.patch(`/api/manage/forms/${slug}`, { headers: origin(page), data })
  expect(response.status()).toBe(200)
  return slug
}

const ofSomebody = async (browser: Browser) => (await browser.newContext()).newPage()
const ask = (page: Page) => page.getByRole('button', { name: '¿Tienes alguna duda? Pregúntala' })
const textOf = (page: Page) => page.getByRole('textbox', { name: 'Tu duda' })
const send = (page: Page) => page.getByRole('button', { name: 'Enviar la duda' })
const sent = (page: Page) => page.getByText('Duda enviada')
const wasEnough = (page: Page) => page.getByRole('group', { name: '¿Te ha resuelto la duda?' })
const fold = (page: Page, name: string) => page.locator('summary').filter({ hasText: name })

test('who has no account asks with its email, and the answer arrives there', async ({ page, browser }) => {
  const form = aForm()
  const slug = await takingDoubts(page, { form })
  const other = await ofSomebody(browser)
  const email = `${slug}@example.org`
  await other.goto(`/${slug}`)
  await other.getByLabel('Centro', { exact: true }).fill('Un hospital')

  // From the help that was not enough, it is already about that question.
  await fold(other, 'Más ayuda').click()
  await expectAccessible(other)
  await wasEnough(other).getByRole('button', { name: 'No' }).click()
  const more = other.getByRole('button', { name: '¿Sigues con la duda? Pregúntala' })
  await expect(more).toBeVisible()
  await expect(textOf(other)).toBeFocused()
  await expect(other.getByLabel('Sobre qué')).toHaveValue('centre')
  await send(other).click()
  await expect(textOf(other)).toBeFocused()
  await expect(other.getByText('Escribe tu correo, para que te puedan responder.')).toBeVisible()
  await expectAccessible(other)
  await textOf(other).fill('¿Vale un hospital?')
  await other.getByRole('textbox', { name: 'Tu correo' }).fill(email)
  await expect(other.getByRole('checkbox', { name: /en esta página/ })).not.toBeChecked()
  await send(other).click()
  await expect(other.getByText(`La respuesta te llegará a ${email}.`)).toBeVisible()
  await expectAccessible(other)
  await other.getByRole('button', { name: 'Volver a donde estabas' }).click()
  await expect(more).toBeFocused()
  await expect(other.getByLabel('Centro', { exact: true })).toHaveValue('Un hospital')

  // Who manages the form sees it next to the help that it has.
  await page.goto(`/manage/${slug}`)
  await page.getByRole('link', { name: 'Dudas 1' }).click()
  const about = page.getByRole('region', { name: 'Centro' })
  await expect(about.getByText('Página 1: La estancia')).toBeVisible()
  await fold(page, 'La ayuda que tiene ahora').click()
  await expect(about.getByText('Vale cualquier universidad.')).toBeVisible()
  await expect(about.getByText('Lo que tenía escrito')).toHaveCount(0)
  await expect(about.getByText('No ha resuelto la duda la única vez que lo han dicho')).toBeVisible()
  await about.getByRole('button', { name: `Responder a ${email}`, exact: true }).click()
  await about.getByRole('button', { name: 'Enviar la respuesta' }).click()
  await expect(about.getByText('Escribe la respuesta.')).toBeVisible()
  await expectAccessible(page)
  await about.getByRole('textbox', { name: 'Tu respuesta' }).fill('Sí, si es universitario.')
  await about.getByRole('button', { name: 'Enviar la respuesta' }).click()
  await expect(page.getByText('Respuesta enviada.')).toBeVisible()
  await expect(page.getByText('No hay dudas sin responder')).toBeVisible()
  const { Text } = await emailTo(email, `Respuesta a tu duda: ${form.title}`)
  expect(Text).toContain('¿Vale un hospital?')
  expect(Text).toContain('Sí, si es universitario.')
  expect(Text).not.toContain('Inés')
  await page.getByRole('link', { name: /^Todas/ }).click()
  await expect(about.getByText('Respondió Inés Robledo')).toBeVisible()
  await expect(about.getByText('Correo enviado')).toBeVisible()
})

test('who has signed in reads the answer where it asked', async ({ page, browser }) => {
  const slug = await takingDoubts(page, { needsAccount: true })
  const marcos = await openAsMarcos(browser, slug)
  await marcos.getByLabel('Centro', { exact: true }).fill('Un hospital')
  await ask(marcos).click()
  await expect(marcos.getByRole('textbox', { name: 'Tu correo' })).toHaveCount(0)
  await marcos.getByLabel('Sobre qué').selectOption({ label: 'País' })
  await textOf(marcos).fill('¿El de la universidad\no el mío?')
  await marcos.getByRole('checkbox', { name: 'Enviar también lo que he respondido en esta página' }).check()
  await send(marcos).click()
  await expect(sent(marcos)).toBeVisible()
  await marcos.getByRole('button', { name: 'Preguntar otra cosa' }).click()
  await marcos.getByLabel('Sobre qué').selectOption({ label: 'Toda la página' })
  await textOf(marcos).fill('Hola, ¿hay alguien?')
  await send(marcos).click()
  await expect(sent(marcos)).toBeVisible()
  await expect(fold(marcos, 'Tu duda, sin responder todavía')).toHaveCount(2)
  await marcos.getByRole('button', { name: 'Cerrar' }).click()
  await expect(ask(marcos)).toBeFocused()

  await page.goto(`/manage/${slug}/doubts`)
  const about = page.getByRole('region', { name: 'País' })
  await expect(about.getByText('No tiene ninguna ayuda escrita.')).toBeVisible()
  await fold(page, 'Lo que tenía escrito en esa página').click()
  await expect(about.getByText('Un hospital')).toBeVisible()
  await expectAccessible(page)
  await about.getByRole('button', { name: /^Responder a Marcos/ }).click()
  const answer = about.getByRole('textbox', { name: 'Tu respuesta' })
  await answer.fill('El de la universidad.')
  // What has been begun is still there.
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByRole('link', { name: 'Hay 2 sin responder' }).click()
  await expect(answer).toHaveValue('El de la universidad.')
  await about.getByRole('button', { name: 'Enviar la respuesta' }).click()
  await expect(page.getByText('Respuesta enviada.')).toBeVisible()
  await page.getByRole('button', { name: /^No hace falta responder/ }).click()
  await expect(page.getByText('Cerrada sin responder.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Dudas', exact: true })).toBeVisible()

  await marcos.reload()
  await fold(marcos, 'Respuesta a tu duda').click()
  await expect(marcos.getByText('El de la universidad.')).toBeVisible()
  await expectAccessible(marcos)
  await marcos.goto('/sent')
  const own = marcos.getByRole('region', { name: 'Tus dudas' })
  await expect(own).toBeVisible()
  // The ones of other tests can have put this one among the ones that are not seen at first.
  const all = own.getByRole('button', { name: /^Ver todas/ })
  if (await all.isVisible()) await all.click()
  const mine = own.getByRole('listitem').filter({ hasText: 'El de la universidad.' })
  await expect(mine.first()).toContainText('País')
  await expect(own.getByText('Cerrada sin respuesta').first()).toBeVisible()
  await expectAccessible(marcos)
})

test('who reads the help says whether it was enough, and who manages the form sees how many times', async ({
  page,
  browser,
}) => {
  const form = aForm()
  form.pages[0]!.blocks[0]!.questions[1]!.moreHelp = 'El de destino.'
  const slug = await takingDoubts(page, { form })
  const say = (part: string, isSolved: boolean) =>
    page.request.post(`/api/forms/${slug}/help`, {
      headers: origin(page),
      data: { version: 1, part, isSolved },
    })
  await say('centre', true)
  await say('country', false)
  const other = await ofSomebody(browser)
  await other.goto(`/${slug}`)
  await fold(other, 'Más ayuda').first().click()
  await wasEnough(other).getByRole('button', { name: 'Sí' }).click()
  const thanks = other.getByText('Gracias por decirlo.')
  await expect(thanks).toBeFocused()
  await expect(textOf(other)).toHaveCount(0)
  // In another page, and back.
  await other.getByRole('button', { name: 'Siguiente' }).click()
  await other.getByRole('link', { name: 'Anterior' }).click()
  await fold(other, 'Más ayuda').first().click()
  await expect(thanks).toBeVisible()
  await expectAccessible(other)

  // Nobody has asked anything, and the help is there. First, the one that was of no use.
  await page.goto(`/manage/${slug}/doubts`)
  await expect(page.getByText('Nadie ha preguntado nada todavía')).toBeVisible()
  await page.getByRole('link', { name: 'Ayudas 2' }).click()
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(['País', 'Centro'])
  const centre = page.getByRole('region', { name: 'Centro' })
  await expect(centre.getByText('Ha resuelto la duda 2 de 2 veces')).toBeVisible()
  await expectAccessible(page)

  // With another help, nobody has said anything yet.
  await page.getByRole('button', { name: 'Cambiar la ayuda de «País»' }).click()
  const help = page.getByRole('textbox', { name: 'Más ayuda', exact: true })
  await expect(help).toBeFocused()
  await help.fill('El de la universidad a la que vas.')
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Publicar la ayuda' }).click()
  await expect(page.getByText('Ayuda publicada.')).toBeVisible()
  const country = page.getByRole('region', { name: 'País' })
  await expect(country.getByText('Nadie ha dicho todavía si resuelve la duda')).toBeVisible()
  await expect(centre.getByText('Ha resuelto la duda 2 de 2 veces')).toBeVisible()
})

test('the same answer is for several', async ({ page, browser, isMobile }) => {
  test.skip(isMobile, 'It is the same, and it is seen in the other test.')
  const slug = await takingDoubts(page, { needsAccount: true })
  const marcos = await openAsMarcos(browser, slug)
  for (const text of ['¿Vale un hospital?', '¿Y una fundación?', '¿Hay comedor?']) {
    const button = marcos.getByRole('button', { name: 'Preguntar otra cosa' })
    await ask(marcos).or(button).click()
    await textOf(marcos).fill(text)
    await send(marcos).click()
    await expect(sent(marcos)).toBeVisible()
  }
  await page.goto(`/manage/${slug}/doubts`)
  await page
    .getByRole('button', { name: /^Responder a/ })
    .first()
    .click()
  const also = page.getByRole('group', { name: 'Responder lo mismo también a' })
  await also.getByRole('checkbox', { name: /fundación/ }).check()
  await page.getByRole('textbox', { name: 'Tu respuesta' }).fill('Sí, con convenio.')
  await page.getByRole('button', { name: 'Enviar la respuesta a 2' }).click()
  await expect(page.getByText('Respuesta enviada a 2 personas.')).toBeVisible()
  await expect(page.getByText('¿Hay comedor?')).toBeVisible()
  await expect(page.getByText('¿Y una fundación?')).toHaveCount(0)
})

test('who has created the form can remove them, one by one or all', async ({ page, browser }) => {
  const slug = await takingDoubts(page, { needsAccount: true })
  const marcos = await openAsMarcos(browser, slug)
  const headers = origin(page)
  for (const text of ['¿Vale un hospital?', '¿Y una fundación?', '¿Hay comedor?']) {
    const data = { key: randomUUID(), version: 1, part: 'centre', text }
    const response = await marcos.request.post(`/api/forms/${slug}/doubts`, { headers, data })
    expect(response.status()).toBe(204)
  }
  await page.goto(`/manage/${slug}/doubts`)
  const first = page.getByRole('listitem').filter({ hasText: '¿Vale un hospital?' })
  const remove = first.getByRole('button', { name: /^Eliminar la duda de Marcos/ })
  const dialog = page.getByRole('alertdialog')
  await remove.click()
  await expect(dialog).toContainText('Nadie la ha respondido, y no se puede recuperar.')
  await expectAccessible(page)
  await page.keyboard.press('Escape')
  await expect(remove).toBeFocused()
  await remove.click()
  await dialog.getByRole('button', { name: 'Eliminar' }).click()
  await expect(page.getByText('Duda eliminada.')).toBeVisible()
  await expect(first).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Dudas 2' })).toBeVisible()
  await expectAccessible(page)

  await page.goto(`/manage/${slug}/settings`)
  const group = page.getByRole('region', { name: 'Eliminar' })
  await expect(group.getByText(/eliminó una duda/)).toBeVisible()
  // That a doubt has been removed does not mean that there were submissions.
  await expect(group.getByText('Todavía no hay ninguna.')).toBeVisible()
  // Another one arrives while it is being decided.
  await group.getByRole('button', { name: 'Eliminar las 2 dudas' }).click()
  const data = { key: randomUUID(), version: 1, part: 'centre', text: '¿Y en agosto?' }
  await marcos.request.post(`/api/forms/${slug}/doubts`, { headers, data })
  await dialog.getByRole('button', { name: 'Eliminar las 2 dudas' }).click()
  await expect(dialog).toContainText('ha cambiado cuántas hay')
  await expectAccessible(page)
  await dialog.getByRole('button', { name: 'Eliminar las 3 dudas' }).click()
  await expect(page.getByText('Se han eliminado las 3 dudas.')).toBeVisible()
  await expect(group.getByText(/eliminó 3 dudas/)).toBeVisible()
  await expect(group.getByRole('button', { name: /dudas/ })).toHaveCount(0)
  await expectAccessible(page)
  await marcos.goto('/sent')
  await expect(marcos.getByRole('heading', { level: 1, name: /^Mis envíos/ })).toBeVisible()
  // Another test can have asked the same, but in another form.
  await expect(marcos.locator(`a[href="/${slug}"]`)).toHaveCount(0)
})

test('in an anonymous form it says that the doubt is not', async ({ page, browser }) => {
  const slug = await takingDoubts(page, { needsAccount: true, isAnonymous: true })
  const marcos = await openAsMarcos(browser, slug)
  await marcos.getByLabel('Centro', { exact: true }).fill('Un hospital')
  await ask(marcos).click()
  await expect(
    marcos.getByText('Tu duda lleva tu nombre. Lo que respondas en el formulario, no.'),
  ).toBeVisible()
  await expect(marcos.getByRole('checkbox', { name: /en esta página/ })).toHaveCount(0)
})

test('it is an option of the form, and it can be tried', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, aForm(), [])
  await page.goto(`/${slug}`)
  await expect(page.getByLabel('Centro', { exact: true })).toBeVisible()
  await expect(ask(page)).toHaveCount(0)
  await page.goto(`/manage/${slug}/settings`)
  await expect(page.getByRole('link', { name: /^Dudas/ })).toHaveCount(0)
  await choose(page, 'Se pueden preguntar dudas')
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Ver las dudas' }).click()
  await expect(page.getByText('Nadie ha preguntado nada todavía')).toBeVisible()
  await expectAccessible(page)
  await page.goto(`/manage/${slug}/preview`)
  const shown = page.frameLocator('iframe').first()
  await shown.locator('summary').filter({ hasText: 'Más ayuda' }).click()
  await shown.getByRole('button', { name: 'Sí' }).click()
  await expect(shown.getByText('Gracias por decirlo.')).toBeVisible()
  await shown.getByRole('button', { name: '¿Tienes alguna duda? Pregúntala' }).click()
  await shown.getByRole('textbox', { name: 'Tu duda' }).fill('¿Se ve así?')
  await shown.getByRole('textbox', { name: 'Tu correo' }).fill('ana@example.org')
  await shown.getByRole('button', { name: 'Enviar la duda' }).click()
  await expect(shown.getByText('Es una prueba: no le ha llegado a nadie.')).toBeVisible()
  await page.goto(`/manage/${slug}/doubts`)
  await expect(page.getByText('Nadie ha preguntado nada todavía')).toBeVisible()
  await page.getByRole('link', { name: 'Ayudas 1' }).click()
  await expect(page.getByText('Nadie ha dicho todavía si resuelve la duda')).toBeVisible()
})

test('with a dark background, and inside another page', async ({ page, browser }) => {
  const form = aForm({ look: { theme: 'night', backdrop: 'deep' } } as Partial<Form>)
  const slug = await takingDoubts(page, { form })
  const other = await ofSomebody(browser)
  await other.goto(`/${slug}`)
  await fold(other, 'Más ayuda').click()
  await expectAccessible(other)
  await ask(other).click()
  await expectAccessible(other)
  await other.goto(`/embed/${slug}`)
  await ask(other).click()
  await textOf(other).fill('¿Desde aquí también?')
  await other.getByRole('textbox', { name: 'Tu correo' }).fill('ana@example.org')
  await send(other).click()
  await expect(sent(other)).toBeVisible()
  await expectAccessible(other)
})

test('with a maximum time, and in another page', async ({ page, browser }) => {
  const slug = await takingDoubts(page, { timeLimit: 30 })
  const other = await ofSomebody(browser)
  await other.goto(`/${slug}`)
  await other.getByRole('button', { name: 'Empezar' }).click()
  await ask(other).click()
  await textOf(other).fill('Sin terminar de escr')
  await other.getByRole('button', { name: 'Siguiente' }).click()
  // What was being written is still there, and it is about the page that is seen.
  await expect(other.getByRole('heading', { name: 'Los gastos' })).toBeVisible()
  await expect(other.getByLabel('Sobre qué')).toHaveValue('money')
  await textOf(other).fill('¿Hacen falta las facturas?')
  await other.getByRole('textbox', { name: 'Tu correo' }).fill('ana@example.org')
  await send(other).click()
  await expect(sent(other)).toBeVisible()
  await page.goto(`/manage/${slug}/doubts`)
  await expect(page.getByRole('region', { name: 'Página 2: Los gastos' })).toContainText('las facturas?')
})

test('who can answer them is told that there is a new one, and finds it from any page', async ({
  page,
  browser,
}) => {
  const form = aForm()
  const slug = await takingDoubts(page, { form })
  const other = await ofSomebody(browser)
  await other.goto(`/${slug}`)
  await ask(other).click()
  await textOf(other).fill('¿Vale un hospital?')
  await other.getByRole('textbox', { name: 'Tu correo' }).fill(`${slug}@example.org`)
  await send(other).click()
  await expect(sent(other)).toBeVisible()

  // How many, and not what it asks.
  const { Text } = await emailTo('ines@example.org', `Duda nueva en «${form.title}»`)
  expect(Text).toContain(`/manage/${slug}/doubts`)
  expect(Text).not.toContain('hospital')

  await page.goto(`/manage?search=${encodeURIComponent(form.title)}`)
  await expect(page.getByRole('link', { name: `1 duda en «${form.title}»` })).toBeVisible()
  await expectAccessible(page)
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: /^Por revisar/ })
    .click()
  const waiting = page.getByRole('region', { name: 'Dudas sin responder' })
  await expect(waiting.getByRole('listitem').filter({ hasText: form.title })).toContainText('1 duda, de hoy')
  await expectAccessible(page)
  await waiting.getByRole('link', { name: form.title }).click()

  // Each one chooses whether it is told.
  const told = page.getByRole('checkbox', { name: 'Avisarme por correo' })
  const nobody = page.getByText('Nadie recibe un aviso cuando llega una duda.')
  await expect(told).toBeChecked()
  await expect(nobody).toHaveCount(0)
  await told.click()
  await expect(nobody).toBeVisible()
  await expectAccessible(page)
  await page.reload()
  await expect(told).not.toBeChecked()
  await page.getByRole('button', { name: /^No hace falta responder/ }).click()
  await expect(page.getByText('No hay dudas sin responder')).toBeVisible()
  await page.goto('/to-review')
  await expect(page.getByRole('link', { name: form.title })).toHaveCount(0)
})

test('what is answered is also put in the help, and only that is published', async ({ page, browser }) => {
  const english = {
    offered: true,
    texts: { 'centre.moreHelp': { text: 'Any university.', from: 'Vale cualquier universidad.' } },
  }
  const form = aForm({ translations: { en: english } })
  form.pages[0]!.blocks[0]!.questions.push({ id: 'rules', type: 'consent', label: 'Acepto las bases' })
  const slug = await takingDoubts(page, { form })
  const other = await ofSomebody(browser)
  await other.goto(`/${slug}`)
  await other.getByLabel('Centro', { exact: true }).fill('Un hospital')
  const rules = other.getByRole('checkbox', { name: 'Acepto las bases' })
  await rules.check()
  const key = randomUUID()
  const doubt = { key, version: 1, part: 'centre', text: '¿Vale un hospital?', email: 'ana@example.org' }
  await other.request.post(`/api/forms/${slug}/doubts`, { headers: origin(page), data: doubt })

  await page.goto(`/manage/${slug}/doubts`)
  const about = page.getByRole('region', { name: 'Centro' })
  await about.getByRole('button', { name: 'Responder a ana@example.org', exact: true }).click()
  await about.getByRole('textbox', { name: 'Tu respuesta' }).fill('Sí, si es universitario.')
  await about.getByRole('checkbox', { name: 'Añadirla también a la ayuda' }).check()
  await about.getByRole('button', { name: 'Enviar la respuesta' }).click()
  // It is answered, and its part is still here to finish the help.
  await expect(page.getByText('Respuesta enviada.')).toBeVisible()
  const help = about.getByRole('textbox', { name: 'Más ayuda', exact: true })
  await expect(help).toBeFocused()
  await expect(help).toContainText('Vale cualquier universidad.')
  await expect(help).toContainText('Sí, si es universitario.')
  await expectAccessible(page)
  await help.press('ControlOrMeta+End')
  await help.pressSequentially(' O de una fundación.')
  // What has been begun is still there.
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByRole('link', { name: 'Dudas', exact: true }).click()
  await expect(help).toContainText('O de una fundación.')
  await expect(about.getByText('Se sigue leyendo la de antes')).toBeVisible()
  await fold(page, 'En inglés').click()
  const inEnglish = about.getByRole('textbox', { name: 'Más ayuda en inglés' })
  await expect(inEnglish).toHaveText('Any university.')
  await inEnglish.fill('Any university, or its hospital.')
  await expect(about.getByText('Se sigue leyendo la de antes')).toHaveCount(0)
  await expectAccessible(page)
  await about.getByRole('button', { name: 'Publicar la ayuda' }).click()
  await expect(page.getByText('Ayuda publicada.')).toBeVisible()
  // It is the one that it has now.
  await page.getByRole('link', { name: /^Todas/ }).click()
  await fold(page, 'La ayuda que tiene ahora').click()
  await expect(about.locator('details').getByText('O de una fundación.')).toBeVisible()
  await expectAccessible(page)

  // Who was answering still has what it had written and accepted: only the help is different.
  await other.reload()
  await expect(other.getByLabel('Centro', { exact: true })).toHaveValue('Un hospital')
  await expect(rules).toBeChecked()
  await fold(other, 'Más ayuda').click()
  await expect(other.getByText('Sí, si es universitario. O de una fundación.')).toBeVisible()
  await other.goto(`/${slug}?lang=en`)
  await fold(other, 'More help').click()
  await expect(other.getByText('Any university, or its hospital.')).toBeVisible()

  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByText('La ayuda vuelve a ser la de antes.')).toBeVisible()
  await other.goto(`/${slug}?lang=es`)
  await fold(other, 'Más ayuda').click()
  await expect(other.getByText('Vale cualquier universidad.')).toBeVisible()
  await expect(other.getByText('O de una fundación.')).toHaveCount(0)
})

test('the help of a part is changed without answering anything', async ({ page }) => {
  const slug = await takingDoubts(page)
  const headers = origin(page)
  const key = randomUUID()
  const doubt = { key, version: 1, part: 'country', text: '¿El mío?', email: 'ana@example.org' }
  await page.request.post(`/api/forms/${slug}/doubts`, { headers, data: doubt })
  await page.goto(`/manage/${slug}/doubts`)
  const write = page.getByRole('button', { name: 'Escribir una ayuda de «País»' })
  await write.click()
  const help = page.getByRole('textbox', { name: 'Ayuda', exact: true })
  await expect(help).toBeFocused()
  await page.getByRole('button', { name: 'Publicar la ayuda' }).click()
  await expect(page.getByText('No has cambiado nada.')).toBeVisible()
  await page.getByRole('button', { name: 'Cancelar' }).click()
  await expect(write).toBeFocused()

  // Somebody else changes it while this person writes.
  await write.click()
  await help.fill('El del centro al que vas.')
  const texts = [{ place: 'country.help', text: 'El de destino.' }]
  const response = await page.request.post(`/api/manage/forms/${slug}/help`, {
    headers,
    data: { version: 1, texts },
  })
  expect(response.status()).toBe(200)
  await page.getByRole('button', { name: 'Publicar la ayuda' }).click()
  await expect(page.getByText('Alguien ha cambiado esta ayuda mientras tanto.')).toBeVisible()
  await expect(page.getByText('El de destino.')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Publicar la ayuda' }).click()
  await expect(page.getByText('Ayuda publicada.')).toBeVisible()
  await page.goto(`/${slug}`)
  await expect(page.getByText('El del centro al que vas.')).toBeVisible()
})

test('the text that is accepted is not changed there: only what helps with it', async ({ page }) => {
  const form = aForm()
  form.pages[0]!.blocks[0]!.questions.push({
    id: 'rules',
    type: 'consent',
    label: 'Acepto las normas',
    help: 'Volver a tiempo.',
    required: true,
  })
  const slug = await takingDoubts(page, { form })
  const doubt = {
    key: randomUUID(),
    version: 1,
    part: 'rules',
    text: '¿A qué hora?',
    email: 'ana@example.org',
  }
  await page.request.post(`/api/forms/${slug}/doubts`, { headers: origin(page), data: doubt })
  await page.goto(`/manage/${slug}/doubts`)
  await fold(page, 'El texto que se acepta').click()
  await expect(page.getByText('Volver a tiempo.')).toBeVisible()
  await page.getByRole('button', { name: 'Escribir una ayuda de «Acepto las normas»' }).click()
  await expect(page.getByRole('textbox', { name: 'Más ayuda' })).toBeFocused()
  await expect(page.getByRole('textbox', { name: 'Ayuda', exact: true })).toHaveCount(0)
  await expect(page.getByText('sólo se cambia en el editor')).toBeVisible()
  await expectAccessible(page)
})
