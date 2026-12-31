import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { emailTo } from './mailbox.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

/** Another one of Inés, that has signed in. It is published. */
const publishOne = async (page: Page) => {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), label: 'Aula' }]
  await page.goto('/manage')
  const slug = await createForm(page, form)
  const address = `/api/manage/forms/${slug}`
  const headers = origin(page)
  await page.request.post(`${address}/versions`, { data: { revision: 1 }, headers })
  const share = (data: object) => page.request.post(`${address}/members`, { data, headers })
  return { slug, title: form.title, share }
}
const people = (page: Page) => page.getByRole('list', { name: /^Quién puede entrar/ }).getByRole('listitem')
const said = (page: Page, text: string | RegExp) => page.getByRole('group', { name: text })

test('to share a form with somebody, to change what it can do, to stop it, and to undo it', async ({
  page,
  browser,
  isMobile,
}) => {
  await openAs(page, 'ines', '/manage')
  const { slug, title } = await publishOne(page)
  await page.goto(`/manage/${slug}`)
  await page.getByRole('link', { name: 'Personas' }).click()
  await expect(page.getByRole('heading', { name: 'Personas' })).toBeVisible()
  await expect(people(page)).toHaveText(/Inés Robledo.*Es tuyo/)

  const who = page.getByLabel('Añadir a una persona o a un grupo')
  const add = page.getByRole('button', { name: 'Añadir' })
  await add.click()
  await expect(who).toHaveAccessibleDescription(/Escribe el correo de una persona, o el nombre de un grupo/)
  await who.fill('marcos@')
  await add.click()
  await expect(who).toHaveAccessibleDescription(/Escribe un correo completo/)
  await expect(who).toBeFocused()
  await expectAccessible(page)
  await who.fill('Ines@example.org')
  await add.click()
  await expect(who).toHaveAccessibleDescription(/El formulario ya es tuyo/)

  await who.fill('marcos@example.org')
  await who.press('Enter')
  await expect(said(page, /ver las respuestas.*con el enlace/)).toBeFocused()
  await expect(people(page)).toHaveCount(2)
  await expect(who).toHaveValue('')
  await expectAccessible(page)

  const { Text } = await emailTo('marcos@example.org', title)
  expect(Text).toContain('Inés Robledo te ha añadido')
  const other = await (await browser.newContext()).newPage()
  await openAs(other, 'marcos', new URL(/https?:\/\/\S+/.exec(Text)![0]).pathname)
  const tabs = other.getByRole('navigation', { name: 'Este formulario' }).getByRole('link')
  await expect(tabs).toHaveText(['Respuestas', 'Personas'])

  await page
    .getByRole('combobox', { name: /^Qué puede hacer marcos|^Qué puede hacer Marcos/ })
    .selectOption('editor')
  await expect(said(page, /ahora puede editar el formulario/)).toBeFocused()
  await other.reload()
  // It is not written in a phone.
  const all = [
    ...(isMobile ? [] : ['Editar']),
    'Vista previa',
    'Compartir',
    'Respuestas',
    'Personas',
    'Ajustes',
  ]
  await expect(tabs).toHaveText(all)

  await page.getByRole('button', { name: /^Quitar/ }).click()
  await expect(said(page, /ya no puede entrar en el formulario/)).toBeFocused()
  await expect(people(page)).toHaveCount(1)
  const notAllowed = other.getByRole('heading', { name: 'No puedes ver esta página' })
  await other.reload()
  await expect(notAllowed).toBeVisible()

  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(people(page)).toHaveCount(2)
  await other.reload()
  await expect(tabs).toHaveText(all)
})

test('who can edit it sees who else can, does not remove it, and can leave it', async ({ page, browser }) => {
  await openAs(page, 'ines', '/manage')
  const { slug, title, share } = await publishOne(page)
  await share({ email: 'marcos@example.org', role: 'editor' })
  await share({ email: 'nuria@example.org', role: 'viewer' })
  const other = await (await browser.newContext()).newPage()
  await openAs(other, 'marcos', `/manage/${slug}/settings`)
  await expect(other.getByText('Este formulario es de Inés Robledo')).toBeVisible()
  await expect(other.getByRole('button', { name: /Eliminar/ })).toHaveCount(0)
  await expect(other.getByRole('link', { name: 'Escribir a Inés Robledo' })).toHaveAttribute(
    'href',
    /^mailto:ines%40example.org\?subject=/,
  )
  await expectAccessible(other)

  await other.getByRole('link', { name: 'Personas' }).click()
  await expect(people(other)).toHaveCount(3)
  await expect(people(other).nth(1)).toContainText('Edita y ve las respuestas')
  await expect(other.getByRole('combobox')).toHaveCount(0)
  await expect(other.getByRole('button', { name: /Quitar|Añadir/ })).toHaveCount(0)
  // It only decides whether it is told itself.
  const own = other.getByRole('checkbox')
  await expect(own).toHaveCount(1)
  await own.click()
  await expect(own).toBeChecked()
  await expectAccessible(other)

  await other.getByRole('button', { name: 'Dejar este formulario' }).click()
  await expect(other.getByRole('button', { name: 'Cancelar' })).toBeFocused()
  await expectAccessible(other)
  await other.getByRole('button', { name: 'Dejarlo' }).click()
  await expect(said(other, `Has dejado «${title}».`)).toBeFocused()
  await expect(other.getByRole('rowheader', { name: title })).toHaveCount(0)
  await page.goto(`/manage/${slug}/members`)
  await expect(people(page)).toHaveCount(2)
})

test('to share a form with a group, that can be one that nobody knows', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const { slug } = await publishOne(page)
  await page.goto(`/manage/${slug}/members`)
  const who = page.getByLabel('Añadir a una persona o a un grupo')
  await who.fill('Form-Creators')
  await page.getByRole('combobox', { name: 'Qué podrá hacer' }).selectOption('editor')
  await who.press('Enter')
  await expect(said(page, /Quienes están en «form-creators» ya pueden editar/)).toBeFocused()
  await expect(people(page).nth(1)).toContainText('Grupo de la universidad')
  await who.fill('Marcos Vidal')
  await who.press('Enter')
  await expect(said(page, /Si es una persona, quítalo y escribe su correo/)).toBeFocused()
  await expect(people(page)).toHaveCount(3)
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Quitar a Marcos Vidal' }).click()
  await expect(people(page)).toHaveCount(2)
})

test('the forms of others are apart, and all of them can be searched', async ({
  page,
  browser,
  isMobile,
}) => {
  await openAs(page, 'ines', '/manage')
  const [edited, seen] = [await publishOne(page), await publishOne(page)]
  await edited.share({ email: 'marcos@example.org', role: 'editor' })
  await seen.share({ email: 'marcos@example.org', role: 'viewer' })
  const other = await (await browser.newContext()).newPage()
  await other.setViewportSize(page.viewportSize()!)
  await openAs(other, 'marcos', '/manage')
  const row = (title: string) =>
    other.getByRole('row').filter({ has: other.getByRole('rowheader', { name: title }) })
  await expect(row(edited.title)).toContainText('Puedes editar')
  await expect(row(edited.title).getByRole('link', { name: /^Editar/ })).toBeVisible()
  await expect(row(seen.title)).toContainText('Sólo puedes ver')
  await expect(row(seen.title).getByRole('link', { name: /^Editar/ })).toHaveCount(0)
  await expectAccessible(other)

  if (isMobile)
    await other.getByRole('combobox', { name: 'Qué formularios ver' }).selectOption('?role=editor')
  else
    await other
      .getByRole('navigation', { name: 'Qué formularios ver' })
      .getByRole('link', { name: /^Puedo editar/ })
      .click()
  await expect(row(seen.title)).toHaveCount(0)
  await expect(row(edited.title)).toBeVisible()
  await expectAccessible(other)

  await page.goto('/manage')
  await page.getByRole('searchbox', { name: 'Buscar un formulario' }).fill(`/${seen.slug}`)
  await expect(page.getByRole('rowheader')).toHaveText([seen.title])
  await expect(page.getByRole('status')).toHaveText('1 formulario')
  await page.getByRole('searchbox', { name: 'Buscar un formulario' }).fill('nada de nada')
  await expect(page.getByText('Ningún formulario tiene «nada de nada»')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Ver todos' }).click()
  await expect(page.getByRole('rowheader', { name: seen.title })).toBeVisible()
  await expect(page.getByRole('searchbox', { name: 'Buscar un formulario' })).toHaveValue('')
})

test('to open a form to the whole university, that is asked, and to close it, that is not', async ({
  page,
  browser,
}) => {
  await openAs(page, 'ines', '/manage')
  const { slug, title } = await publishOne(page)
  await page.goto(`/manage/${slug}/members`)
  const can = page.getByRole('combobox', { name: 'Quien no esté en la lista puede' })
  await expect(can).toHaveAccessibleDescription('Sólo entra quien está en la lista.')
  await expectAccessible(page)
  await can.selectOption({ label: 'Ver las respuestas' })
  await expect(page.getByRole('button', { name: 'Cancelar' })).toBeFocused()
  await expectAccessible(page)
  await page.keyboard.press('Enter')
  await expect(can).toHaveValue('')
  await can.selectOption({ label: 'Ver las respuestas' })
  await page.getByRole('button', { name: 'Que las vea toda la universidad' }).click()
  await expect(can).toHaveAccessibleDescription(/^Cualquiera que entre con una cuenta de la universidad ve/)
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await expectAccessible(page)

  // It is among its own once it has opened it, and it can take it out.
  const other = await (await browser.newContext()).newPage()
  await openAs(other, 'marcos', '/manage')
  const own = other.getByRole('rowheader', { name: title })
  await expect(other.getByRole('heading', { name: 'Mis formularios' })).toBeVisible()
  await expect(own).toHaveCount(0)
  await other.goto(`/manage/${slug}/members`)
  await expect(other.getByRole('region', { name: 'Toda la universidad' })).toContainText('ve las respuestas')
  await expect(people(other)).toHaveCount(1)
  await expectAccessible(other)
  await other.goto('/manage')
  await expect(own).toBeVisible()
  await other.goto(`/manage/${slug}/members`)
  await other.getByRole('button', { name: 'Dejar este formulario' }).click()
  await other.getByRole('button', { name: 'Dejarlo' }).click()
  await expect(said(other, `Has dejado «${title}».`)).toBeFocused()
  await expect(own).toHaveCount(0)

  await can.selectOption({ label: 'Nada' })
  await expect(can).toHaveAccessibleDescription('Sólo entra quien está en la lista.')
  await other.goto(`/manage/${slug}`)
  await expect(other.getByRole('heading', { name: 'No puedes ver esta página' })).toBeVisible()
})

test('whoever opens the link stays in the list, also after cancelling it', async ({ page, browser }) => {
  await openAs(page, 'ines', '/manage')
  const { slug } = await publishOne(page)
  await page.goto(`/manage/${slug}/members`)
  const link = page.getByRole('region', { name: 'Con un enlace' })
  await link.getByRole('combobox', { name: 'Quien lo abra podrá' }).selectOption('editor')
  await link.getByRole('button', { name: 'Crear el enlace' }).click()
  const field = link.getByRole('textbox', { name: 'Enlace para editar y ver las respuestas' })
  await expect(field).toBeFocused()
  await expectAccessible(page)

  const { pathname } = new URL(await field.inputValue())
  const other = await (await browser.newContext()).newPage()
  // It goes to sign in, and comes back.
  await openAs(other, 'marcos', pathname)
  await expect(said(other, 'Ya puedes editar el formulario y ver las respuestas.')).toBeFocused()
  await expect(other).toHaveURL(`/manage/${slug}`)
  await expectAccessible(other)

  await page.reload()
  await expect(people(page).nth(1)).toContainText('marcos@example.org, entró con el enlace')
  // It still has the link.
  await page.getByRole('button', { name: 'Quitar a Marcos Vidal' }).click()
  await expect(said(page, /Si aún tiene el enlace, puede volver/)).toBeFocused()
  await other.goto(pathname)
  await expect(said(other, 'Ya puedes editar el formulario y ver las respuestas.')).toBeFocused()
  await page.reload()
  await link.getByRole('button', { name: 'Anular el enlace' }).click()
  const asked = page.getByRole('alertdialog', { name: '¿Anular el enlace?' })
  await expect(asked).toContainText('La persona que ya ha entrado con él sigue en la lista')
  await expect(asked.getByRole('button', { name: 'Cancelar' })).toBeFocused()
  await expectAccessible(page)
  await asked.getByRole('button', { name: 'Anular el enlace' }).click()
  await expect(link.getByRole('group', { name: 'El enlace ya no vale.' })).toBeFocused()
  await expect(link.getByRole('button', { name: 'Crear el enlace' })).toBeVisible()
  await expect(people(page)).toHaveCount(2)

  await other.goto(pathname)
  await expect(other.getByRole('heading', { name: 'Este enlace ya no vale' })).toBeVisible()
  await expectAccessible(other)
  await other.goto(`/manage/${slug}`)
  await expect(other.getByRole('navigation', { name: 'Este formulario' })).toBeVisible()
})

test('the link of a draft says what happens until it is published', async ({ page, browser }) => {
  await openAs(page, 'ines', '/manage')
  const form = newForm(aTitle())
  const slug = await createForm(page, form)
  const headers = origin(page)
  const data = { role: 'viewer' }
  const made = await page.request.put(`/api/manage/forms/${slug}/member-link`, { data, headers })
  const { link } = await made.json()
  const other = await (await browser.newContext()).newPage()
  await openAs(other, 'marcos', `/join/${link.code}`)
  await expect(said(other, `Podrás ver las respuestas de «${form.title}» cuando se publique.`)).toBeFocused()
  await expect(other).toHaveURL('/manage')
  await expectAccessible(other)
})
