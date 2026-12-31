import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

const options = [
  { id: 'yes', label: 'De acuerdo' },
  { id: 'no', label: 'En contra' },
]
/** Two questions with the same options, and one with format. */
const survey = (title: string): Form => ({
  ...newForm(title),
  summary: 'Un minuto.',
  pages: [
    {
      id: 'page',
      title: 'Opina',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'fruit', type: 'choice', label: '¿Más fruta?', options },
            { id: 'salt', type: 'choice', label: '¿Menos sal?', options },
            {
              id: 'more',
              type: 'text',
              label: '¿Algo muy importante?',
              format: { label: [{ from: 6, to: 9, bold: true }] },
            },
          ],
        },
      ],
    },
  ],
})

/** In the editor, with its languages. */
async function openLanguages(page: Page, form = survey(aTitle())): Promise<string> {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await outline(page).getByRole('button', { name: 'Idiomas' }).click()
  return slug
}
const outline = (page: Page) => page.getByRole('navigation', { name: 'Partes del formulario' })
const stage = (page: Page, name = 'Traducción al inglés') => page.getByRole('region', { name, exact: true })
const field = (page: Page, name: string | RegExp) => stage(page).getByRole('textbox', { name })
const only = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Qué textos se ven' }).getByRole('button', { name })
const saved = (page: Page) => expect(page.getByText('Guardado', { exact: true })).toBeVisible()
const add = async (page: Page, name: string) => {
  await page.getByText('Añadir idioma').click()
  await page.getByRole('button', { name, exact: true }).click()
}

test.beforeEach(({ isMobile }) => {
  test.skip(isMobile, 'The editor needs a wider window.')
})

test('a form is translated and offered', async ({ page }) => {
  const slug = await openLanguages(page)
  await expect(stage(page, 'Idiomas del formulario')).toContainText('El original: en el que lo escribes')
  await page.getByText('Añadir idioma').click()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Inglés', exact: true }).click()

  await expect(stage(page)).toBeFocused()
  await expect(outline(page).getByRole('button', { name: 'Inglés 10 pendientes' })).toBeVisible()
  await expectAccessible(page)
  await field(page, 'Título').fill('A survey')
  await field(page, 'Título').press('Tab')
  // Its field is empty, and has at hand the original.
  await expect(
    page.getByRole('button', { name: 'Copiar el original: «Un minuto.»' }).locator('visible=true'),
  ).toBeVisible()
  await field(page, 'Resumen').fill('One minute.')
  await field(page, 'Página').fill('Tell us')
  await field(page, 'Pregunta: ¿Más fruta?').fill('More fruit?')
  await expect(stage(page).getByRole('region', { name: 'Datos del formulario' })).toContainText('2 de 2')

  await page.getByRole('checkbox', { name: 'Ofrecerlo a quien responde' }).check()
  await expect(page.getByText('Los botones y los mensajes también salen en inglés.')).toBeVisible()
  await saved(page)

  // It can be published without the ones that are missing, and it says so.
  await page.getByRole('link', { name: 'Publicar' }).click()
  await expect(page.getByText('Se puede publicar igual: lo que falta sale en castellano.')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Al inglés le faltan 6 textos' }).click()
  await expect(stage(page)).toBeVisible()
  await page.getByRole('link', { name: 'Publicar' }).click()
  await page.getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByRole('heading', { name: 'Publicada la versión 1' })).toBeVisible()

  await page.request.patch(`/api/manage/forms/${slug}`, { data: { open: true }, headers: origin(page) })
  await page.goto(`/${slug}?lang=en`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A survey')
  await expect(page.getByRole('group', { name: 'More fruit?' })).toContainText('De acuerdo')
})

test('the messages of the settings are remembered, and are translated there', async ({ page }) => {
  const slug = await openLanguages(page)
  await page.request.patch(`/api/manage/forms/${slug}`, {
    data: { finalMessage: 'Gracias por opinar.' },
    headers: origin(page),
  })
  await page.reload()
  await outline(page).getByRole('button', { name: 'Idiomas' }).click()
  await add(page, 'Inglés')
  const notice = page.getByText('Los mensajes de Ajustes se traducen allí. Todavía no están en inglés.')
  await expect(notice).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Ir a Ajustes' }).click()
  const message = page.getByRole('textbox', { name: 'Mensaje al terminar: En inglés' })
  await message.fill('Thank you.')
  await message.press('Tab')
  await expect(page.getByRole('region', { name: 'Al terminar' }).getByText('Guardado')).toBeVisible()

  await page.getByRole('link', { name: 'Editar' }).click()
  await outline(page).getByRole('button', { name: 'Idiomas' }).click()
  await outline(page)
    .getByRole('button', { name: /^Inglés/ })
    .click()
  await expect(stage(page)).toBeVisible()
  await expect(notice).toHaveCount(0)
})

test('what is repeated is translated once', async ({ page }) => {
  await openLanguages(page)
  await add(page, 'Inglés')
  const agree = field(page, /: De acuerdo$/)
  await expect(agree).toHaveCount(2)
  await agree.first().fill('Agree')
  await agree.first().press('Tab')
  await expect(agree.last()).toHaveValue('Agree')
  await expect(stage(page).getByText('Puesto en otra igual')).toBeVisible()
  await expectAccessible(page)

  // To correct it corrects the two of them.
  await agree.first().fill('I agree')
  await agree.first().press('Tab')
  await expect(agree.last()).toHaveValue('I agree')
  await stage(page).getByRole('button', { name: 'Sólo aquí' }).click()
  await expect(agree.last()).toHaveValue('Agree')
  await expect(agree.first()).toHaveValue('I agree')

  // To press undo is to leave the field, and nothing is filled in with what is undone.
  const against = field(page, /: En contra$/)
  await against.first().fill('Against')
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(against.first()).toHaveValue('')
  await expect(against.last()).toHaveValue('')

  // Filled in, it is a step of its own.
  await against.first().fill('Against')
  await against.first().press('Tab')
  await expect(against.last()).toHaveValue('Against')
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(against.last()).toHaveValue('')
  await expect(against.first()).toHaveValue('Against')
  await expect(stage(page).getByText('Puesto en otra igual')).toHaveCount(0)
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(against.first()).toHaveValue('')
})

test('when the original changes, it is said', async ({ page }) => {
  await openLanguages(page)
  await add(page, 'Inglés')
  await field(page, 'Resumen').fill('One minute.')
  await field(page, 'Pregunta: ¿Más fruta?').fill('More fruit?')
  await outline(page).getByRole('button', { name: 'Datos del formulario' }).click()
  await page.getByLabel('Resumen').fill('Dos minutos.')
  await outline(page).getByRole('button', { name: 'Inglés' }).click()

  await only(page, 'Antiguos 1').click()
  await expect(stage(page).getByRole('textbox')).toHaveCount(1)
  const summary = field(page, 'Resumen')
  await expect(summary).toHaveAccessibleDescription('El original cambió (antes decía «Un minuto.»)')
  await expect(stage(page).locator('del')).toHaveText('Un minuto')
  await expect(stage(page).locator('ins')).toHaveText('Dos minutos')
  await expectAccessible(page)

  // What it said before is in sight until it is finished.
  await summary.fill('Two minutes.')
  await expect(stage(page).locator('del')).toBeVisible()
  await expect(only(page, 'Antiguos 0')).toBeVisible()
  await summary.press('Tab')
  await expect(stage(page).locator('del')).toHaveCount(0)
  await only(page, 'Antiguos').click()
  await expect(stage(page).getByRole('heading', { name: 'No hay ninguno antiguo' })).toBeVisible()

  await outline(page).getByRole('button', { name: 'Datos del formulario' }).click()
  await page.getByLabel('Resumen').fill('Dos minutos')
  await outline(page).getByRole('button', { name: 'Inglés' }).click()
  await stage(page).getByRole('button', { name: 'Sigue valiendo' }).click()
  await expect(summary).toBeFocused()
  await expect(only(page, 'Antiguos 0')).toBeVisible()
  await expect(summary).toHaveValue('Two minutes.')
})

test('only what is still to be translated', async ({ page }) => {
  await openLanguages(page)
  await add(page, 'Inglés')
  await field(page, 'Pregunta: ¿Más fruta?').fill('More fruit?')
  await only(page, 'Sin traducir 9').click()
  // The question is not there to be translated, but its options are not understood without it.
  await expect(field(page, 'Pregunta: ¿Más fruta?')).toHaveCount(0)
  await expect(stage(page).getByText('More fruit?')).toBeVisible()

  // One that is translated stays, so that nothing moves.
  await page.getByRole('button', { name: 'Copiar el original: «Un minuto.»' }).click()
  await expect(field(page, 'Resumen')).toBeFocused()
  await expect(field(page, 'Resumen')).toHaveValue('Un minuto.')
  await expect(only(page, 'Sin traducir 8')).toBeVisible()
  await only(page, 'Sin traducir').click()
  await expect(field(page, 'Resumen')).toHaveCount(0)

  for (const name of ['Título', 'Página', 'Pregunta: ¿Menos sal?']) await field(page, name).fill('Something')
  await field(page, /: De acuerdo$/)
    .first()
    .fill('Agree')
  await field(page, /: En contra$/)
    .first()
    .fill('Against')
  await field(page, /muy importante/).click()
  await page.keyboard.type('Anything important?')
  await only(page, 'Sin traducir 0').click()
  await expect(stage(page).getByRole('heading', { name: 'Está todo traducido' })).toBeVisible()
  await expect(stage(page).getByText('Los 10 textos están en inglés y al día.')).toBeVisible()
  await expect(outline(page).getByRole('button', { name: 'Inglés Al día' })).toBeVisible()
  await page.getByRole('button', { name: 'Ver todos' }).click()
  await expect(field(page, 'Título')).toHaveValue('Something')
})

test('a text with format is translated with its own', async ({ page }) => {
  await openLanguages(page)
  await add(page, 'Inglés')
  const important = field(page, 'Pregunta: ¿Algo muy importante?')
  await page.getByRole('button', { name: 'Copiar el original: «¿Algo muy importante?»' }).click()
  await expect(important.locator('strong')).toHaveText('muy')
  await expect(important).toBeFocused()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type('Anything ')
  await page.keyboard.press('ControlOrMeta+B')
  await page.keyboard.type('really')
  await page.keyboard.press('ControlOrMeta+B')
  await page.keyboard.type(' important?')
  await expect(important.locator('strong')).toHaveText('really')
  await expect(page.getByRole('toolbar', { name: 'Formato de «Pregunta»' })).toBeVisible()
  await expectAccessible(page)
  await saved(page)
  await page.reload()
  await outline(page).getByRole('button', { name: 'Inglés' }).click()
  await expect(important).toHaveText('Anything really important?')
  await expect(important.locator('strong')).toHaveText('really')
})

test('a language that is not in the list, written from the right, and removed', async ({ page }) => {
  await openLanguages(page)
  await page.getByText('Añadir idioma').click()
  await page.getByRole('button', { name: 'Otro…' }).click()
  await page.getByRole('combobox', { name: 'Otro idioma' }).selectOption('Persa')
  await page.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(page.getByText(/salen en castellano: la aplicación no está en persa/)).toBeVisible()
  const title = stage(page, 'Traducción al persa').getByRole('textbox', { name: 'Título' })
  await expect(title).toHaveAttribute('dir', 'rtl')
  await expect(title).toHaveAttribute('lang', 'fa')
  await title.fill('نظرسنجی')

  await page.getByRole('button', { name: 'Quitar el persa' }).click()
  await expect(page.getByText('Se borra su única traducción.')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('button', { name: 'Quitar el persa' })).toBeFocused()
  await page.getByRole('button', { name: 'Quitar el persa' }).click()
  await page.getByRole('button', { name: 'Quitar', exact: true }).click()
  await expect(stage(page, 'Idiomas del formulario')).toBeFocused()
  await expect(outline(page).getByRole('button', { name: 'Persa' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(title).toHaveValue('نظرسنجی')

  // The original can be another one, but not one to which it is translated.
  await outline(page).getByRole('button', { name: 'Idiomas' }).click()
  await page.getByLabel('Idioma original').selectOption('Inglés')
  await expect(stage(page, 'Idiomas del formulario')).toContainText('InglésEl original')
  await page.getByText('Añadir idioma').click()
  await expect(page.getByRole('button', { name: 'Castellano', exact: true })).toBeVisible()
  await expect(page.getByText('Sólo en tus textos: los botones salen en inglés')).toBeVisible()
})
