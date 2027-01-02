import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { aTitle } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { library, publish } from './survey.ts'

/** Who runs the installation makes one, and is left in its page. */
async function makeSection(page: Page, name: string) {
  await openAs(page, 'lorena', '/sections')
  await page.getByRole('button', { name: 'Nueva sección' }).click()
  await page.getByLabel('Nombre').fill(name)
  await page.getByRole('button', { name: 'Crear' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
}

test('the forms of an office are together in the home page, and it has its own', async ({
  page,
  browser,
}) => {
  const name = aTitle()
  await makeSection(page, name)
  await expect(page.getByText('ahora sólo puede ponerlos quien administra')).toBeVisible()
  await page.getByLabel('Para qué es').fill('Aulas y salas de reuniones.')
  await page.getByLabel('A quién escribir').fill('espacios@example.org')
  await page.getByLabel('Añadir personas por su correo').fill('ines@example.org')
  await page.getByRole('button', { name: 'Añadir', exact: true }).first().click()
  await expect(page.getByText('Una persona más en la lista')).toBeVisible()
  await expectAccessible(page)

  const ines = await (await browser.newContext()).newPage()
  await openAs(ines, 'ines', '/manage')
  const form = { ...library(), title: aTitle(), summary: 'Para un día o para todo el curso.' }
  const slug = await publish(ines, form, [])
  await ines.goto(`/manage/${slug}/settings`)
  await ines.getByRole('checkbox', { name: 'Que salga en la página de inicio' }).click()
  await ines.getByLabel('En qué sección').selectOption(name)
  await expect(ines.getByRole('region', { name: 'Página de inicio' }).getByText('Guardado')).toBeVisible()

  await ines.goto('/')
  const group = ines.getByRole('region', { name })
  await expect(group.getByText('Aulas y salas de reuniones.')).toBeVisible()
  await expect(group.getByRole('link', { name: form.title })).toBeVisible()
  await group.getByRole('link', { name }).click()
  await expect(ines.getByRole('heading', { level: 1 })).toHaveText(name)
  await expect(ines.getByRole('link', { name: 'espacios@example.org' })).toBeVisible()
  const before = new URL(ines.url()).pathname
  await expectAccessible(ines)

  // Another address: the one of a poster still arrives.
  await page.reload()
  await page.getByLabel('Dirección', { exact: true }).fill(`${before.split('/').at(-1)}-nueva`)
  await page.getByLabel('Dirección', { exact: true }).press('Enter')
  await expect(page).toHaveURL(`${before.replace('/section/', '/sections/')}-nueva`)
  await ines.goto(before)
  await expect(ines).toHaveURL(`${before}-nueva`)
  await ines.getByRole('link', { name: form.title }).click()
  await expect(ines.getByRole('heading', { level: 1 })).toHaveText(form.title)

  // Without the section, its form is still there.
  await page.getByRole('button', { name: 'Eliminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar' }).click()
  await expect(page.getByText(`La sección «${name}» ya no está.`)).toBeVisible()
  await ines.goto('/')
  await expect(
    ines.getByRole('region', { name: /^(Otros f|F)ormularios$/ }).getByText(form.title),
  ).toBeVisible()
  await ines.goto(`${before}-nueva`)
  await expect(ines.getByRole('heading', { name: 'Esta página no existe' })).toBeVisible()
  await ines.close()
})

test('who runs the installation takes a form out of a section', async ({ page, browser }) => {
  const name = aTitle()
  await makeSection(page, name)
  await page.getByRole('radio', { name: 'Cualquiera que pueda editar un formulario' }).click()
  await expect(
    page.getByRole('region', { name: 'Quién puede poner formularios' }).getByText('Guardado'),
  ).toBeVisible()

  const ines = await (await browser.newContext()).newPage()
  await openAs(ines, 'ines', '/manage')
  const form = { ...library(), title: aTitle() }
  const slug = await publish(ines, form, [])
  await ines.goto(`/manage/${slug}/settings`)
  await ines.getByRole('checkbox', { name: 'Que salga en la página de inicio' }).click()
  await ines.getByLabel('En qué sección').selectOption(name)
  await expect(ines.getByRole('region', { name: 'Página de inicio' }).getByText('Guardado')).toBeVisible()
  await expectAccessible(ines)

  await page.reload()
  await page.getByRole('button', { name: `Sacar «${form.title}»` }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Sacar' }).click()
  await expect(page.getByText(`«${form.title}» ya no está en la sección.`)).toBeVisible()
  await expect(page.getByText('Aquí saldrán los que pongan en ella')).toBeVisible()
  await ines.reload()
  await expect(ines.getByLabel('En qué sección')).toHaveValue('')
  await ines.close()

  await page.getByRole('button', { name: 'Eliminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar' }).click()
  await expect(page).toHaveURL('/sections')
})

test('what cannot be a section is said where it is written', async ({ page }) => {
  const name = aTitle()
  await makeSection(page, name)
  await page.goto('/sections')
  await expect(page.getByRole('row', { name })).toContainText('Sólo quien administra')
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Nueva sección' }).click()
  await page.getByRole('button', { name: 'Crear' }).click()
  await expect(page.getByLabel('Nombre')).toHaveAccessibleDescription(/Escribe un nombre/)
  await page.getByLabel('Nombre').fill(name.toUpperCase())
  await page.getByRole('button', { name: 'Crear' }).click()
  await expect(page.getByLabel('Nombre')).toHaveAccessibleDescription(/Ya hay una sección con ese nombre/)

  await page.getByRole('link', { name: `Cambiar «${name}»` }).click()
  await page.getByLabel('Dirección', { exact: true }).fill('new')
  await page.getByLabel('Dirección', { exact: true }).press('Enter')
  await expect(page.getByLabel('Dirección', { exact: true })).toHaveAccessibleDescription(
    /Esa la usa Kadu Forms/,
  )
  await page.getByRole('button', { name: 'Eliminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar' }).click()
  await expect(page).toHaveURL('/sections')
})

test('only who runs the installation sees them', async ({ page }) => {
  await openAs(page, 'ines', '/sections')
  await expect(page.getByText('Las secciones las lleva quien administra')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Secciones' })).toHaveCount(0)
})

/** As the server says them. */
const named = (section: string | undefined, titles: string[]) =>
  titles.map((title, index) => ({
    slug: `${section ?? 'other'}-${index}`,
    language: 'es',
    title,
    ...(section && { section }),
  }))

test('with many forms, they can be searched', async ({ page }) => {
  const spaces = ['Aula', 'Salón de actos', 'Avería', 'Llaves', 'Material', 'Mudanza', 'Aparcamiento']
  await page.route('/api/forms', (route) =>
    route.fulfill({
      json: {
        forms: [
          ...named('espacios', spaces),
          ...named('movilidad', ['Ayuda para una estancia', 'Reconocimiento de créditos']),
          ...named(undefined, ['Encuesta sobre el comedor', 'Jornadas de movilidad sostenible']),
        ],
        sections: [
          { slug: 'espacios', name: 'Espacios' },
          { slug: 'movilidad', name: 'Movilidad' },
        ],
      },
    }),
  )
  await page.goto('/')
  const spacesGroup = page.getByRole('region', { name: 'Espacios' })
  await expect(spacesGroup.getByRole('listitem')).toHaveCount(5)
  await expect(spacesGroup.getByRole('link', { name: 'Ver los 7 de Espacios' })).toHaveAttribute(
    'href',
    '/section/espacios',
  )
  await expect(page.getByRole('region', { name: 'Otros formularios' }).getByRole('listitem')).toHaveCount(2)
  await expectAccessible(page)

  await page.getByRole('searchbox', { name: 'Buscar un formulario' }).fill('MOVILIDÁD')
  await expect(page.getByRole('status')).toHaveText('3 formularios')
  await expect(spacesGroup).toHaveCount(0)
  await expect(page).toHaveURL('/?search=MOVILID%C3%81D')
  await page.getByRole('searchbox').fill('zzz')
  await expect(page.getByRole('heading', { name: 'No hay ninguno con esas palabras' })).toBeVisible()
  await page.getByRole('searchbox').fill('')
  await expect(spacesGroup).toBeVisible()
})
