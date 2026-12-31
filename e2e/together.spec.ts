import { type Browser, expect, type Page, test } from '@playwright/test'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

// Inés and Marcos, with the same form in the editor of each one.

const outline = (page: Page) => page.getByRole('navigation', { name: 'Partes del formulario' })
const canvas = (page: Page) => page.getByRole('region', { name: /^Página: / })
const slot = (page: Page, says: string) =>
  canvas(page)
    .locator('.slot')
    .filter({ has: pick(page, says) })
const pick = (page: Page, says: string) => page.getByRole('button', { name: `${says}. Texto` })
const label = (page: Page) => page.getByLabel('Pregunta', { exact: true })
const help = (page: Page) => page.getByRole('textbox', { name: 'Ayuda' })
const saved = (page: Page) => page.getByText('Guardado', { exact: true })
const here = (page: Page) => page.locator('.here > summary')
const clash = (page: Page) => page.getByRole('group', { name: 'Dos textos para lo mismo' })
const publishLink = (page: Page) => page.getByRole('link', { name: 'Publicar' })

const question = (id: string, says: string) => ({ ...newQuestion('text'), id, label: says })
const aForm = (): Form => {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    question('room', 'Aula'),
    question('day', 'Día'),
    question('why', 'Motivo'),
  ]
  return form
}

/** Both are in the editor. */
async function open(page: Page, browser: Browser) {
  const form = aForm()
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const address = `/api/manage/forms/${slug}`
  const members = `${address}/members`
  const added = await page.request.post(members, {
    data: { email: 'marcos@example.org', role: 'editor' },
    headers: origin(page),
  })
  expect(added.ok()).toBe(true)
  await page.goto(`/manage/${slug}/edit`)
  const other = await (await browser.newContext()).newPage()
  await openAs(other, 'marcos', `/manage/${slug}/edit`)
  await expect(here(page)).toHaveText(/Hay otra persona editando/)
  await expect(here(other)).toHaveText(/Hay otra persona editando/)
  return { slug, form, other, address }
}

test.describe('in a computer', () => {
  test.skip(({ isMobile }) => isMobile)

  test('each one sees who else is there and where, and what they change', async ({ page, browser }) => {
    const { other } = await open(page, browser)
    await pick(other, 'Día').click()
    await expect(slot(page, 'Día')).toContainText('Marcos Vidal')
    await expect(pick(page, 'Día')).toHaveAccessibleName(/Marcos Vidal/)
    await expect(outline(page)).toContainText('Está aquí Marcos Vidal')

    await here(page).click()
    const list = page.locator('.here')
    await expect(list).toContainText('Marcos Vidal en «Día»')
    await expectAccessible(page)
    await list.getByRole('button', { name: /Marcos Vidal/ }).click()
    await expect(label(page)).toHaveText('Día')
    await expect(page.getByText('Marcos Vidal también está en esta pregunta.')).toBeVisible()
    await expect(other.getByText('Inés Robledo también está en esta pregunta.')).toBeVisible()
    await expectAccessible(page)

    // In the same question, each one changes a text.
    const writing = help(other).pressSequentially('La de la reserva', { delay: 300 })
    await expect(page.getByText('Marcos Vidal está escribiendo')).toBeVisible()
    await writing
    await label(page).fill('Fecha')
    await expect(help(page)).toHaveText('La de la reserva')
    await expect(label(other)).toHaveText('Fecha')
    await expectAccessible(page)

    // To undo only takes away what is of each one.
    await page.getByRole('button', { name: 'Deshacer' }).click()
    await expect(label(other)).toHaveText('Día')
    await expect(help(other)).toHaveText('La de la reserva')
    await expect(help(page)).toHaveText('La de la reserva')

    // And whoever leaves is not there any more.
    await other.goto('/manage')
    await expect(here(page)).toBeHidden()
    await expect(slot(page, 'Día')).not.toContainText('Marcos Vidal')
  })

  test('both write the same text, and who arrives later chooses', async ({ page, browser }) => {
    const { other, slug } = await open(page, browser)
    await pick(page, 'Aula').click()
    await pick(other, 'Aula').click()
    // It gets to the server while Marcos cannot say anything to it.
    await other.route('**/api/manage/forms/*/draft', (route) => setTimeout(() => void route.continue(), 1500))
    await label(other).fill('Aula o laboratorio')
    await label(page).fill('Sala')
    await expect(clash(other)).toContainText(
      'Inés Robledo ha cambiado este texto a la vez que tú. Arriba está el tuyo. Éste es el suyo:',
    )
    await other.unroute('**/api/manage/forms/*/draft')
    await expect(clash(other).getByRole('blockquote')).toHaveText('Sala')
    await expect(label(other)).toHaveText('Aula o laboratorio')
    await expect(clash(page)).toBeHidden()
    await expect(outline(other)).toContainText('1 texto por decidir')
    await expect(other.getByText('Publicar', { exact: true })).toHaveAttribute('aria-disabled', 'true')
    await expectAccessible(other)

    // From somewhere else, the bar takes there.
    await pick(other, 'Motivo').click()
    await other.getByRole('button', { name: '1 texto por decidir', exact: true }).click()
    await expect(label(other)).toBeFocused()
    await clash(other).getByRole('button', { name: 'Poner el mío' }).click()
    await expect(clash(other)).toBeHidden()
    await expect(label(other)).toBeFocused()
    await expect(label(page)).toHaveText('Aula o laboratorio')
    await expect(publishLink(other)).toBeVisible()

    // Now it is Inés who chooses, and keeps the one of Marcos.
    await page.route('**/api/manage/forms/*/draft', (route) => setTimeout(() => void route.continue(), 1500))
    await help(page).fill('De Inés')
    await help(other).fill('De Marcos')
    await expect(clash(page)).toContainText('Marcos Vidal ha cambiado este texto')
    await page.unroute('**/api/manage/forms/*/draft')
    await clash(page).getByRole('button', { name: 'Dejar el suyo' }).click()
    await expect(help(page)).toHaveText('De Marcos')
    await expect(saved(page)).toBeVisible()
    await page.goto(`/manage/${slug}/edit`)
    await expect(canvas(page)).toContainText('De Marcos')
  })

  test('what one has open is removed by the other one, and it is recovered', async ({ page, browser }) => {
    const { other } = await open(page, browser)
    await pick(page, 'Día').click()
    await pick(other, 'Día').click()
    await other.getByRole('button', { name: 'Eliminar', exact: true }).last().click()
    const strip = page
      .getByRole('status')
      .filter({ hasText: 'Marcos Vidal ha eliminado «Día», que tenías abierta.' })
    await expect(strip).toBeVisible()
    await expect(pick(page, 'Día')).toBeHidden()
    await expectAccessible(page)
    await strip.getByRole('button', { name: 'Recuperarla' }).click()
    await expect(strip).toBeHidden()
    await expect(label(page)).toHaveText('Día')
    await expect(pick(other, 'Día')).toBeVisible()
  })

  test('what is changed without a connection is put together when it is back', async ({ page, browser }) => {
    const { other, slug } = await open(page, browser)
    await pick(page, 'Aula').click()
    await page.context().setOffline(true)
    await label(page).fill('Aula sin conexión')
    await expect(page.getByText(/^Sin conexión desde las? \d/)).toBeVisible()
    await expect(page.getByText(/se guarda en este navegador/)).toBeVisible()
    await expect(here(page)).toBeHidden()
    await expect(page.getByText('Publicar', { exact: true })).toHaveAttribute('aria-disabled', 'true')
    await expectAccessible(page)
    await pick(other, 'Motivo').click()
    await label(other).fill('Para qué')
    await expect(saved(other)).toBeVisible()

    await page.context().setOffline(false)
    const strip = page.getByRole('status').filter({ hasText: 'Ya hay conexión.' })
    await expect(strip).toContainText(
      'Tu cambio se ha juntado con el que ha hecho Marcos Vidal mientras tanto.',
    )
    await strip.getByRole('button', { name: 'Ver los suyos' }).click()
    await expect(strip.getByRole('listitem')).toContainText('«Para qué» antes decía «Motivo»')
    await expectAccessible(page)
    await strip.getByRole('button', { name: 'Cerrar' }).click()
    await expect(strip).toBeHidden()
    await expect(pick(other, 'Aula sin conexión')).toBeVisible()
    await expect(pick(page, 'Para qué')).toBeVisible()

    // Also if the window is closed before that.
    await page.context().setOffline(true)
    await label(page).fill('Otra aula')
    await expect(page.getByText(/^Sin conexión desde/)).toBeVisible()
    const again = await page.context().newPage()
    await page.close({ runBeforeUnload: false })
    await again.context().setOffline(false)
    await again.goto(`/manage/${slug}/edit`)
    await expect(again.getByText('Aquí está lo que no llegó a guardarse la última vez.')).toBeVisible()
    await expect(pick(again, 'Otra aula')).toBeVisible()
    await expect(pick(other, 'Otra aula')).toBeVisible()
  })

  test('what one was writing can be copied if it cannot be saved any more', async ({ page, browser }) => {
    const { other, address } = await open(page, browser)
    await other.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    const { members } = await (await page.request.get(`${address}/members`)).json()
    await pick(other, 'Aula').click()
    await other.route('**/api/manage/forms/*/draft', (route) => setTimeout(() => void route.continue(), 1500))
    await label(other).fill('Un aula muy bien explicada')
    const marcos = members.find(({ email }: { email?: string }) => email === 'marcos@example.org')
    const removed = await page.request.delete(`${address}/members/${marcos.id}`, { headers: origin(page) })
    expect(removed.ok()).toBe(true)
    const alert = other.getByRole('alert').filter({ hasText: 'Ya no puedes cambiar este formulario.' })
    await expect(alert).toContainText('Lo último que has cambiado no se ha guardado.')
    await expectAccessible(other)
    await alert.getByRole('button', { name: 'Copiar mis textos' }).click()
    await expect(alert).toContainText('Copiados.')
    expect(await other.evaluate(() => navigator.clipboard.readText())).toBe('Un aula muy bien explicada')
    await alert.getByRole('link', { name: 'Ir a Mis formularios' }).click()
    await expect(other).toHaveURL('/manage')
  })

  test('to publish what both have done, as it is seen there', async ({ page, browser }) => {
    const { other, address } = await open(page, browser)
    const first = await page.request.post(`${address}/versions`, {
      data: { revision: 1 },
      headers: origin(page),
    })
    expect(first.status()).toBe(201)
    await pick(page, 'Aula').click()
    await label(page).fill('Sala')
    await pick(other, 'Motivo').click()
    await label(other).fill('Para qué')
    await expect(pick(page, 'Para qué')).toBeVisible()
    await expect(saved(page)).toBeVisible()
    await page.getByRole('link', { name: 'Publicar' }).click()
    const changes = page.getByRole('region', { name: 'Qué cambia' })
    await expect(changes.getByRole('listitem')).toHaveText([/«Sala».*Tú/, /«Para qué».*Marcos Vidal/])
    await expect(page.getByText('Marcos Vidal está cambiando «Para qué» ahora mismo.')).toBeVisible()
    await expectAccessible(page)

    // What comes later waits for the next version.
    await help(other).fill('Después')
    await expect(saved(other)).toBeVisible()
    await page.getByRole('button', { name: 'Publicar la versión 2' }).click()
    await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText(
      'Publicada la versión 2',
    )
    await expect(page.getByRole('main')).toContainText(
      'se ha cambiado otra cosa, que todavía no está publicada',
    )
    await expectAccessible(page)
    await page.getByRole('link', { name: 'Editar' }).click()
    await expect(canvas(page)).toContainText('Después')
  })
})
