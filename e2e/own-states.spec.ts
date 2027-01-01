import { type Browser, expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, openAsMarcos } from './settings.ts'
import { openAs } from './sign-in.ts'

// A request whose states have the names that its form gives them.

const request = (): Form => {
  const form: Form = { ...newForm(aTitle()), request: true }
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'why', label: 'Para qué' }]
  return form
}
const requestStates: NonNullable<Form['requestStates']> = [
  { id: 'report', kind: 'reviewing', label: 'Pendiente de informe', meaning: 'Lo escribe su departamento.' },
  { id: 'committee', kind: 'reviewing', label: 'En la comisión' },
  { id: 'accepted', kind: 'accepted', label: 'Concedida' },
  { id: 'in-part', kind: 'accepted', label: 'Concedida en parte', meaning: 'Se paga una parte.' },
  { id: 'denied', kind: 'denied', label: 'No concedida' },
]

/** One of Inés, to which Marcos has sent something with its account. */
async function receive(page: Page, browser: Browser) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, { ...request(), requestStates })
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  await page.goto(`/manage/${slug}/settings`)
  await askForAccount(page)
  const other = await openAsMarcos(browser, slug)
  const sent = await other.request.post(`/api/forms/${slug}/submissions`, {
    headers: { ...origin(other), 'x-forwarded-for': '198.51.186.1' },
    data: { version: 1, key: randomUUID(), answers: { why: 'Un congreso' }, isAnonymous: false },
  })
  expect(sent.status()).toBe(201)
  const { number } = (await sent.json()) as { number: string }
  await page.goto(`/manage/${slug}/submissions/${number}`)
  return { slug, other, number }
}

const bar = (page: Page) => page.getByRole('group', { name: 'En qué está' })
const press = (page: Page, name: string) => bar(page).getByRole('button', { name }).click()
const dialog = (page: Page) => page.getByRole('dialog')
const confirm = (page: Page, name: string) => dialog(page).getByRole('button', { name }).click()
const standing = (page: Page) => page.getByRole('region', { name: 'En qué está' })

test('who reviews it chooses in which one it is, and who has sent it reads how it is called', async ({
  page,
  browser,
}) => {
  const { slug, other, number } = await receive(page, browser)
  await expect(bar(page)).toContainText('Recibida')
  await press(page, 'Poner en revisión')
  await expect(dialog(page).getByRole('radio', { name: 'Pendiente de informe' })).toBeFocused()
  await expect(dialog(page).getByRole('radio', { name: 'Pendiente de informe' })).toBeChecked()
  await expectAccessible(page)
  await confirm(page, 'Poner en revisión')
  await expect(bar(page)).toContainText('Pendiente de informe')
  await other.goto(`/sent/${number}`)
  await expect(standing(other)).toContainText(/Pendiente de informe.*Lo escribe su departamento\./)

  // There is only another one: it is said without having to choose it.
  await press(page, 'Pasar a «En la comisión»')
  await expect(dialog(page).getByRole('radio')).toHaveCount(0)
  await dialog(page).getByRole('textbox').fill('Se reúne el martes.')
  await confirm(page, 'Pasar a «En la comisión»')
  await expect(bar(page)).toContainText('En la comisión')
  await expect(bar(page).getByRole('button', { name: 'Pasar a «Pendiente de informe»' })).toBeVisible()
  await other.reload()
  await expect(standing(other)).toContainText(/En la comisión.*Se reúne el martes\./)
  await expect(standing(other)).not.toContainText('Ya la están revisando.')

  await press(page, 'Aceptar')
  await dialog(page).getByText('Concedida en parte').click()
  await confirm(page, 'Aceptar')
  await expect(bar(page)).toContainText('Concedida en parte')
  await expectAccessible(page)
  await other.reload()
  await expect(standing(other)).toContainText(/Concedida en parte.*Se paga una parte\./)
  await expectAccessible(other)
  await other.goto('/sent')
  await expect(other.getByRole('row', { name: number })).toContainText('Concedida en parte')

  await page.goto(`/manage/${slug}`)
  const counts = page.getByRole('navigation', { name: 'Qué respuestas se ven' })
  await expect(counts.getByRole('link', { name: /^0\s*No concedida/ })).toBeVisible()
  await counts.getByRole('link', { name: /^1\s*Concedida en parte/ }).click()
  await expect(page).toHaveURL(/\?state=in-part$/)
  await expect(page.getByRole('row', { name: number })).toContainText('Concedida en parte')
  await counts
    .getByRole('link', { name: /^0\s*Concedida/ })
    .first()
    .click()
  await expect(page.getByText('Ninguna está «Concedida»')).toBeVisible()
  await expectAccessible(page)
})

test('to say no has also another name', async ({ page, browser }) => {
  const { other, number } = await receive(page, browser)
  await press(page, 'Denegar')
  await expect(dialog(page)).toContainText('Queda en «No concedida».')
  await confirm(page, 'Denegar')
  await expect(dialog(page).getByText('Escribe por qué.')).toBeVisible()
  await dialog(page).getByRole('textbox').fill('No hay dinero.')
  await confirm(page, 'Denegar')
  await expect(bar(page)).toContainText('No concedida')
  await other.goto(`/sent/${number}`)
  await expect(standing(other)).toContainText(/No concedida.*No hay dinero\./)
})

test('they are written in the editor, in the place of the usual ones', async ({ page, isMobile }) => {
  test.skip(isMobile, 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, request())
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: /^Solicitud/ }).click()
  const main = page.getByRole('main').locator('#properties')
  const of = (kind: string, number = 1) =>
    main.getByRole('textbox', { name: `${kind}, estado ${number}`, exact: true })

  await main.getByRole('button', { name: 'Cambiar «Denegada»' }).click()
  await expect(of('Si se deniega')).toBeFocused()
  await expect(of('Si se deniega')).toHaveValue('Denegada')
  await of('Si se deniega').fill('No concedida')
  await main.getByRole('button', { name: 'Añadir otro como «Aceptada»' }).click()
  await expect(of('Si se acepta', 2)).toBeFocused()
  await of('Si se acepta').fill('Concedida')
  await of('Si se acepta', 2).fill('Concedida en parte')
  await main.getByRole('textbox', { name: 'Qué significa «Concedida en parte»' }).fill('Se paga una parte.')
  await expectAccessible(page)

  // What is written without a pause is undone at once.
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(main.getByRole('textbox', { name: 'Qué significa «Concedida en parte»' })).toHaveValue('')
  await page.getByRole('button', { name: 'Rehacer' }).click()

  await main.getByRole('button', { name: 'Añadir otro como «Denegada»' }).click()
  await expect(of('Si se deniega', 2)).toBeFocused()
  await page.getByRole('link', { name: 'Publicar' }).click()
  await page.getByRole('link', { name: /Uno de sus estados no tiene nombre/ }).click()
  await expect(of('Si se deniega', 2)).toBeFocused()
  await main.getByRole('button', { name: 'Quitar «Si se deniega, estado 2»' }).click()
  await expect(of('Si se deniega')).toBeFocused()
  await main.getByRole('button', { name: 'Quitar «No concedida»' }).click()
  await expect(main.getByRole('button', { name: 'Cambiar «Denegada»' })).toBeFocused()

  await expect(page.getByText('Guardado')).toBeVisible()
  const saved = await page.request.get(`/api/manage/forms/${slug}/draft`)
  const { form } = (await saved.json()) as { form: Form }
  expect(form.requestStates).toEqual([
    { id: 'accepted', kind: 'accepted', label: 'Concedida', meaning: 'Ya está resuelta: la han aceptado.' },
    {
      id: form.requestStates![1]!.id,
      kind: 'accepted',
      label: 'Concedida en parte',
      meaning: 'Se paga una parte.',
    },
  ])
})
