import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

// All the tests have the same account, at the same time: what each one creates has a name that no other has.

const aName = () => aTitle().replace('Prueba', 'Colección')
const publish = async (page: Page, slug: string) =>
  await page.request.post(`/api/manage/forms/${slug}/versions`, {
    data: { revision: 1 },
    headers: origin(page),
  })
/** In my forms, with some new ones. */
const begin = async (page: Page, total: number) => {
  await openAs(page, 'ines', '/manage')
  const titles: string[] = []
  for (let at = 0; at < total; at += 1) {
    const form = newForm(aTitle())
    form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), label: 'Aula' }]
    await publish(page, await createForm(page, form))
    titles.push(form.title)
  }
  return titles
}
/** Another collection, with some forms. It is not open. */
const collect = async (page: Page, titles: string[]) => {
  const name = aName()
  const { forms } = await (await page.request.get('/api/manage/forms')).json()
  const slugs = titles.map((title) => forms.find((form: { title: string }) => form.title === title).slug)
  const response = await page.request.post('/api/manage/collections', {
    data: { name, forms: slugs },
    headers: origin(page),
  })
  const { id } = await response.json()
  return { name, address: `/manage?collection=${id}` }
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const rows = (page: Page, name: string) => page.getByRole('table', { name }).getByRole('rowheader')
const said = (page: Page, text: string | RegExp) => page.getByRole('group', { name: text })
const choose = async (page: Page, option: string) => {
  await page.getByText('Opciones', { exact: true }).click()
  await page.getByRole('button', { name: option }).click()
}
/** All of its line presses it. */
const pick = (page: Page, title: string) => page.getByRole('row').filter({ hasText: title }).click()

test('to create a collection, to put forms in it, and to undo it', async ({ page }) => {
  const [first, second] = await begin(page, 2)
  const name = aName()
  await page.reload()
  await button(page, 'Nueva colección').click()
  const dialog = page.getByRole('dialog', { name: 'Nueva colección' })
  const field = dialog.getByLabel('Nombre')
  await expect(field).toBeFocused()
  await field.press('Enter')
  await expect(field).toHaveAccessibleDescription(/Escribe un nombre/)
  await expectAccessible(page)
  await field.fill(name)
  await field.press('Enter')
  const heading = page.getByRole('heading', { name: `${name} 0` })
  await expect(heading).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Todavía no tiene formularios' })).toBeVisible()
  await expectAccessible(page)

  await button(page, 'Nueva colección').click()
  await field.fill(` ${name.toUpperCase()} `)
  await button(page, 'Crear').click()
  await expect(field).toHaveAccessibleDescription(/Ya tienes una colección con ese nombre/)
  await button(page, 'Cancelar').click()
  await expect(button(page, 'Nueva colección')).toBeFocused()

  await button(page, 'Añadir formularios').click()
  const search = page.getByRole('dialog').getByRole('searchbox')
  await expect(search).toBeFocused()
  await button(page, 'Añadir').click()
  await expect(page.getByRole('group', { name: 'Formularios' })).toHaveAccessibleDescription(
    /Marca algún formulario/,
  )
  await search.fill(first!)
  await page.getByRole('checkbox', { name: first! }).check()
  // What is chosen is not lost by looking for something else.
  await search.fill(second!)
  await expect(page.getByRole('checkbox')).toHaveCount(1)
  await page.getByRole('checkbox', { name: second! }).check()
  await search.fill('nada de nada')
  await expect(page.getByText('Ningún formulario se llama así.')).toBeVisible()
  await expectAccessible(page)
  await button(page, 'Añadir 2').click()
  const done = said(page, `2 formularios puestos en «${name}».`)
  await expect(done).toBeFocused()
  await expect(rows(page, name)).toHaveText([second!, first!])
  await expectAccessible(page)

  await done.getByRole('button', { name: 'Deshacer' }).click()
  await expect(said(page, 'Deshecho.')).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Todavía no tiene formularios' })).toBeVisible()
})

test('to say in what collections a form is, also in one that is created then', async ({ page }) => {
  const [title] = await begin(page, 1)
  const one = await collect(page, [title!])
  const other = aName()
  await page.goto(one.address)
  await button(page, `Colecciones de «${title}»`).click()
  const dialog = page.getByRole('dialog', { name: `Colecciones de «${title}»` })
  await expect(dialog.getByRole('checkbox').first()).toBeChecked()
  await expect(dialog.getByRole('checkbox').first()).toHaveAccessibleName(one.name)

  const field = dialog.getByLabel('Otra colección')
  await field.fill(one.name)
  await field.press('Enter')
  await expect(field).toHaveAccessibleDescription(/Ya tienes una colección con ese nombre/)
  await field.fill(other)
  await field.press('Enter')
  await expect(dialog.getByRole('checkbox', { name: other })).toBeChecked()
  await dialog.getByRole('checkbox', { name: one.name }).uncheck()
  await expectAccessible(page)
  await button(page, 'Guardar').click()
  await expect(said(page, `«${title}» está en «${other}».`)).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Todavía no tiene formularios' })).toBeVisible()
  await button(page, 'Deshacer').click()
  await expect(rows(page, one.name)).toHaveText([title!])
})

test('what is written is created too, if nobody presses the button beside it', async ({ page }) => {
  const [title] = await begin(page, 1)
  const name = aName()
  await page.reload()
  await button(page, `Colecciones de «${title}»`).click()
  await page.getByRole('dialog').getByRole('textbox').fill(name)
  await button(page, 'Guardar').click()
  await expect(said(page, `«${title}» está en «${name}».`)).toBeVisible()
})

test('to choose several forms, to put them in a collection and to take them out of another', async ({
  page,
}) => {
  const titles = await begin(page, 3)
  const [first, second, third] = titles
  const one = await collect(page, titles)
  const other = await collect(page, [third!])
  await page.goto(one.address)
  await button(page, 'Elegir varios').click()
  await expect(page.getByRole('checkbox', { name: `Elegir «${third}»` })).toBeFocused()
  await expect(button(page, 'Poner en otra')).toBeDisabled()
  await pick(page, third!)
  await pick(page, first!)
  await expect(page.getByRole('status').filter({ hasText: 'elegidos' })).toHaveText('2 elegidos')
  await expectAccessible(page)

  await button(page, 'Poner en otra').click()
  const dialog = page.getByRole('dialog', { name: 'Poner 2 formularios en…' })
  await button(page, 'Poner').click()
  await expect(dialog.getByRole('group', { name: 'Colecciones' })).toHaveAccessibleDescription(
    /Marca alguna colección/,
  )
  const option = dialog.getByRole('checkbox', { name: other.name })
  await expect(option).toHaveAccessibleName(/Ya está 1 de los 2/)
  await option.check()
  await expectAccessible(page)
  await button(page, 'Poner').click()
  await expect(said(page, `2 formularios puestos en «${other.name}».`)).toBeFocused()
  await expect(page.getByRole('checkbox')).toHaveCount(0)

  await button(page, 'Elegir varios').click()
  await button(page, 'Elegir todos').click()
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(3)
  await button(page, 'No elegir ninguno').click()
  await pick(page, second!)
  await button(page, 'Quitar de aquí').click()
  await expect(said(page, `1 formulario quitado de «${one.name}».`)).toBeFocused()
  await expect(rows(page, one.name)).toHaveText([third!, first!])
  await button(page, 'Deshacer').click()
  await expect(rows(page, one.name)).toHaveText([third!, second!, first!])

  // Whoever changes its mind goes back to where it was, and in another view nothing is chosen.
  await button(page, 'Elegir varios').click()
  await pick(page, second!)
  await page.goto(other.address)
  await button(page, 'Elegir varios').click()
  await expect(page.getByRole('status').filter({ hasText: 'elegido' })).toHaveText('Ninguno elegido')
  await button(page, 'Cancelar').click()
  await expect(button(page, 'Elegir varios')).toBeFocused()
})

test('to look for a form looks in all of them, and then the collection comes back', async ({ page }) => {
  const [inside, outside] = await begin(page, 2)
  const { name, address } = await collect(page, [inside!])
  await page.goto(address)
  await expect(rows(page, name)).toHaveText([inside!])
  const search = page.getByRole('searchbox', { name: 'Buscar un formulario' })
  await search.fill(outside!)
  await expect(rows(page, 'Mis formularios')).toHaveText([outside!])
  await search.fill('')
  await expect(rows(page, name)).toHaveText([inside!])
})

test('to change the name of a collection, to copy it, and to delete it', async ({ page }) => {
  const titles = await begin(page, 2)
  const { name, address } = await collect(page, titles)
  await page.goto(address)
  await choose(page, 'Cambiar el nombre')
  const field = page.getByRole('dialog').getByLabel('Nombre')
  await expect(field).toHaveValue(name)
  const next = aName()
  await field.fill(next)
  await button(page, 'Guardar').click()
  await expect(page.getByRole('heading', { name: `${next} 2` })).toBeVisible()

  await choose(page, 'Cambiar el nombre')
  await button(page, 'Cancelar').click()
  await expect(page.getByText('Opciones', { exact: true })).toBeFocused()

  await choose(page, 'Hacer una copia')
  await expect(page.getByRole('dialog', { name: 'Hacer una copia' })).toHaveAccessibleDescription(
    /una copia de los 2 formularios/,
  )
  await expect(field).toHaveValue(`${next} (copia)`)
  await expectAccessible(page)
  await button(page, 'Copiar').click()
  await expect(said(page, '2 formularios copiados, en borrador.')).toBeFocused()
  const copies = page.getByRole('table', { name: `${next} (copia)` }).getByRole('row')
  await expect(copies.filter({ hasText: 'Borrador' })).toHaveCount(2)

  await choose(page, 'Eliminar la colección')
  const removed = said(page, `Has eliminado la colección «${next} (copia)». Sus 2 formularios siguen aquí.`)
  await expect(removed).toBeFocused()
  await expect(page).toHaveURL('/manage')
  await expect(rows(page, 'Mis formularios').filter({ hasText: titles[0]! })).toHaveCount(2)
  await removed.getByRole('button', { name: 'Deshacer' }).click()
  await expect(said(page, 'Deshecho.')).toBeFocused()
  const { collections } = await (await page.request.get('/api/manage/forms')).json()
  expect(collections.find((one: { name: string }) => one.name === `${next} (copia)`).forms).toHaveLength(2)
})

test('a form that is created with a collection open goes to it, however it begins', async ({ page }) => {
  await begin(page, 0)
  const { name, address } = await collect(page, [])
  await page.goto(address)
  await page.getByRole('link', { name: 'Crear formulario' }).click()
  await expect(page.getByText(`Estará en tu colección «${name}».`)).toBeVisible()
  const title = aTitle()
  await page.getByRole('region', { name: 'En blanco' }).getByLabel('Título').fill(title)
  await button(page, 'Crear').click()
  await expect(page).toHaveURL(/\/edit$/)
  await page.goto(address)
  await expect(rows(page, name)).toHaveText([title])

  await page.getByRole('link', { name: 'Crear formulario' }).click()
  await page.getByRole('link', { name: 'Reserva de un espacio' }).click()
  await expect(page.getByRole('heading', { name: 'Reserva de un espacio', level: 1 })).toBeVisible()
  const other = aTitle()
  await page.getByLabel('Título').fill(other)
  await button(page, 'Usar esta plantilla').click()
  await expect(page).toHaveURL(/\/edit$/)
  await page.goto(address)
  await expect(rows(page, name)).toHaveText([other, title])
})

test('what cannot be done is said', async ({ page }) => {
  const [title] = await begin(page, 1)
  const { name, address } = await collect(page, [title!])
  await page.goto(address)
  await page.route('**/api/manage/collections**', (route) => route.abort())
  await choose(page, 'Eliminar la colección')
  await expect(said(page, /^No se ha podido hacer/)).toBeFocused()
  await expect(page.getByRole('heading', { name: `${name} 1` })).toBeVisible()
  await button(page, `Colecciones de «${title}»`).click()
  await page.getByRole('dialog').getByLabel('Otra colección').fill(aName())
  await button(page, 'Crear').click()
  await expect(page.getByRole('dialog').getByLabel('Otra colección')).toHaveAccessibleDescription(
    /No se ha podido crear/,
  )
  await page.getByRole('checkbox', { name }).uncheck()
  await page.getByRole('dialog').getByLabel('Otra colección').fill('')
  await button(page, 'Guardar').click()
  await expect(page.getByRole('alert').filter({ hasText: 'No se ha podido hacer' })).toBeVisible()
})
