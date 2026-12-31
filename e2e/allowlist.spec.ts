import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { choose, heading, openAsMarcos, openSettings, send } from './settings.ts'

const list = (page: Page) => page.getByRole('list', { name: 'En la lista' })
const people = (page: Page) => page.getByLabel('Añadir personas por su correo')
const add = async (page: Page, label: string, text: string) => {
  const form = page.locator('form').filter({ has: page.getByLabel(label) })
  await form.getByLabel(label).fill(text)
  await form.getByRole('button', { name: 'Añadir' }).click()
}

/** The settings of a form that is only for some people, still without nobody in its list. */
async function openLimited(page: Page) {
  const form = await openSettings(page)
  await choose(page, 'Sólo las personas y grupos que digas', 'radio')
  await expect(page.getByText('Está vacía: ahora no puede responder nadie.')).toBeVisible()
  return form
}

test('only some people and groups can answer', async ({ page, browser }) => {
  const { slug, title } = await openLimited(page)
  await choose(page, 'Que salga en la página de inicio')
  const other = await openAsMarcos(browser, slug)
  await expect(heading(other)).toHaveText('No estás entre quienes pueden responder')
  await expect(other.getByText('Has entrado como marcos@example.org.')).toBeVisible()
  await expect(other.getByLabel('Aula')).toHaveCount(0)
  await expectAccessible(other)

  await add(page, 'Añadir un grupo', 'form-creators')
  await expect(page.getByRole('group', { name: 'Un grupo más en la lista.' })).toBeFocused()
  await add(page, 'Añadir personas por su correo', 'Marcos Vidal <marcos@example.org>; nadie@example.org')
  await expect(page.getByText('2 personas más en la lista.')).toBeVisible()
  await expect(list(page).getByRole('listitem')).toHaveText([
    /^form-creators ?Grupo/,
    /^Marcos Vidal ?marcos@example.org/,
    /^nadie@example.org ?Aún no ha entrado/,
  ])
  await expectAccessible(page)

  await other.reload()
  await other.getByLabel('Aula').fill('3.1')
  await other.goto('/')
  await expect(other.getByRole('link', { name: title })).toBeVisible()
  const nobody = await (await browser.newContext()).newPage()
  await nobody.goto('/')
  await expect(nobody.getByRole('link', { name: 'Encuesta sobre el comedor' })).toBeVisible()
  await expect(nobody.getByRole('link', { name: title })).toHaveCount(0)

  await other.goto(`/${slug}`)
  await expect(other.getByLabel('Aula')).toHaveValue('3.1')
  await page.getByRole('button', { name: 'Quitar a Marcos Vidal' }).click()
  await expect(page.getByText('Marcos Vidal ya no está en la lista.')).toBeVisible()
  await send(other)
  await expect(other.getByText('Ya no estás entre quienes pueden responder')).toBeVisible()
  await expectAccessible(other)
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(list(page)).toContainText('Marcos Vidal')
  await send(other)
  await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')

  await page.goto(`/${slug}`)
  await expect(page.getByText('Respondes como Inés Robledo')).toBeVisible()
})

test('a list that is pasted: nobody is added if something is wrong', async ({ page }) => {
  await openLimited(page)
  await add(page, 'Añadir personas por su correo', 'ana@example.org\nluis@example\neva@example.org')
  await expect(page.getByText('Esto no es un correo: «luis@example».')).toBeVisible()
  await expect(people(page)).toBeFocused()
  await expect(people(page)).toHaveValue('ana@example.org\nluis@example\neva@example.org')
  await expect(list(page).getByRole('listitem')).toHaveCount(0)
  await expectAccessible(page)

  const many = Array.from({ length: 30 }, (_, index) => `persona${index + 1}@example.org`)
  await add(page, 'Añadir personas por su correo', many.join('\n'))
  await expect(page.getByText('30 personas más en la lista.')).toBeVisible()
  await expect(people(page)).toHaveValue('')
  await expect(list(page).getByRole('listitem')).toHaveCount(10)
  await page.getByRole('searchbox', { name: 'Buscar en la lista' }).fill('PERSONA3')
  await expect(list(page).getByRole('listitem')).toHaveText([/persona3@/, /persona30@/])
  await page.getByRole('searchbox', { name: 'Buscar en la lista' }).fill('')
  await page.getByRole('button', { name: 'Ver las 20 que faltan' }).click()
  await expect(list(page).getByRole('listitem')).toHaveCount(30)
  await expectAccessible(page)
})

test('the list, with the keyboard and in a narrow window', async ({ page }) => {
  await openLimited(page)
  await page.setViewportSize({ width: 320, height: 640 })
  const long = 'una.persona.con.un.nombre.muy.largo.de.verdad@departamento.de.quimica.example.org'
  await people(page).focus()
  await page.keyboard.type(long)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('group', { name: 'Una persona más en la lista.' })).toBeFocused()
  await expect(list(page)).toContainText(long)
  await expectAccessible(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
