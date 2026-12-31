import { expect, type Page, test } from '@playwright/test'
import { newForm, newPage, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { heading, send } from './settings.ts'
import { openAs } from './sign-in.ts'

const next = (page: Page) => page.getByRole('button', { name: 'Siguiente' }).click()
const steps = (page: Page) => page.getByRole('navigation', { name: 'Pasos del formulario' })
const answer = (page: Page, question: string, option: string) =>
  page.getByRole('group', { name: question }).getByRole('radio', { name: option }).check()

/** One of the examples, that has it all: something appears, and it goes to other pages. */
async function openVisit(page: Page) {
  await page.goto('/visita-observatorio')
  await page.getByRole('textbox', { name: 'Nombre y apellidos' }).fill('Bruno Salvatierra')
  await page.getByRole('textbox', { name: 'Correo' }).fill('bruno@example.org')
}

test('what an answer makes appear, and what it leaves out', async ({ page }) => {
  await openVisit(page)
  await expect(steps(page)).toContainText('Paso 1')
  await expect(steps(page)).not.toContainText('Paso 1 de')
  await expect(steps(page)).toContainText('Depende de lo que respondas')
  const permission = page.getByRole('heading', { name: 'La autorización' })
  await expect(permission).toHaveCount(0)
  await answer(page, '¿Eres menor de edad?', 'Sí')
  await expect(permission).toBeVisible()
  await expect(page.getByText('Aparece un bloque más: La autorización, con 2 preguntas.')).toHaveRole(
    'status',
  )
  await expect(page.locator('.block--new')).toHaveCount(1)
  await expect(page.getByRole('radio', { name: 'Sí' }).first()).toBeFocused()
  await expectAccessible(page)
  await page.getByRole('textbox', { name: 'Nombre de tu madre' }).fill('Carmen')
  await expect(page.locator('.block--new')).toHaveCount(0)

  await answer(page, '¿Vas a venir?', 'En el autobús')
  await expect(page.locator('.question--new')).toHaveCount(2)
  await expectAccessible(page)
  await answer(page, '¿Eres menor de edad?', 'No')
  await expect(permission).toHaveCount(0)
  // It would be missing the telephone.
  await answer(page, '¿Dónde lo coges?', 'Campus Sur')
  await answer(page, '¿Te quedas a comer?', 'No')
  await expect(steps(page)).toContainText('Paso 1 de 4')
  await next(page)
  await expect(heading(page)).toHaveText('En el autobús')
  await answer(page, '¿Llevas silla', 'No')
  await next(page)
  // Neither «Por tu cuenta» nor «La comida».
  await expect(heading(page)).toHaveText('Lo que te interesa')
  await next(page)
  await expect(heading(page)).toHaveText('Revisar y enviar')
  await expect(page.getByText('¿Te quedas a comer?')).toBeVisible()
  await expect(page.getByText('Nombre de tu madre')).toHaveCount(0)
  await expect(page.getByText('no hace falta más')).toHaveCount(0)
  await send(page)
  await expect(heading(page)).toHaveText('Hemos recibido tu respuesta')
})

test('an answer that ends the form, and to change it from the review', async ({ page }) => {
  await openVisit(page)
  await answer(page, '¿Eres menor de edad?', 'No')
  await answer(page, '¿Vas a venir?', 'No voy a asistir')
  await expect(steps(page)).toContainText('Paso 1 de 2')
  await page.getByRole('textbox', { name: '¿Por qué no puedes?' }).fill('Tengo un examen')
  await next(page)
  await expect(heading(page)).toHaveText('Revisar y enviar')
  await expect(page.getByText('Con lo que has respondido no hace falta más.')).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('link', { name: 'Cambiar «La asistencia»' }).click()
  await expect(page.getByRole('button', { name: 'Volver a la revisión' })).toBeVisible()
  await answer(page, '¿Vas a venir?', 'Por mi cuenta')
  // What was written is still there if the answer comes back.
  await answer(page, '¿Vas a venir?', 'No voy a asistir')
  await expect(page.getByRole('textbox', { name: '¿Por qué no puedes?' })).toHaveValue('Tengo un examen')
  await answer(page, '¿Vas a venir?', 'Por mi cuenta')
  await answer(page, '¿Te quedas a comer?', 'Sí')
  // There are now other pages to see before the review.
  await next(page)
  await expect(heading(page)).toHaveText('Por tu cuenta')
  await answer(page, '¿Cómo llegas?', 'En tren')
  await next(page)
  await expect(heading(page)).toHaveText('La comida')
  await answer(page, '¿Qué menú quieres?', 'Vegano')
  await next(page)
  await next(page)
  await expect(page.getByText('Tengo un examen')).toHaveCount(0)
  await send(page)
  await expect(heading(page)).toHaveText('Hemos recibido tu respuesta')
  await expect(page.getByText('Vegano')).toBeAttached()
  await expect(page.getByText('¿Por qué no puedes?')).toHaveCount(0)
})

const properties = (page: Page) => page.getByRole('main').locator('#properties')
const pick = (page: Page, name: string) =>
  page
    .getByRole('region', { name: /^Página: / })
    .getByRole('button', { name })
    .click()

/** Three pages. In the first one, a question of two options and another one. */
async function openEditor(page: Page) {
  const form = newForm(aTitle())
  const [first] = form.pages
  first!.title = 'La asistencia'
  first!.blocks[0]!.questions = [
    {
      id: 'comes',
      type: 'choice',
      label: '¿Vienes?',
      options: [
        { id: 'yes', label: 'Voy' },
        { id: 'no', label: 'No puedo' },
      ],
    },
    { ...newQuestion('text'), label: '¿Por qué?' },
  ]
  for (const [index, title] of ['El viaje', 'La comida'].entries())
    form.pages.push({
      ...newPage(),
      title,
      blocks: [{ id: `block-${index}`, questions: [{ ...newQuestion('text'), label: `Sobre ${title}` }] }],
    })
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  return slug
}

test.describe('in a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'It is edited in a computer')

  test('to choose what appears and where to go', async ({ page }) => {
    const slug = await openEditor(page)
    await pick(page, '¿Por qué?')
    await properties(page).getByRole('checkbox', { name: 'Aparece sólo si…' }).check()
    await expect(properties(page).getByLabel('La pregunta')).toHaveValue('comes')
    await expect(page.getByText('Falta decir con qué respuestas aparece')).toBeVisible()
    await properties(page).getByRole('checkbox', { name: 'No puedo' }).check()
    await expect(page.locator('.slot--when .when')).toHaveText('Sólo si ¿Vienes? es No puedo')
    await expectAccessible(page)

    await pick(page, '¿Vienes?')
    await expect(properties(page).getByText('Cambia algo')).toBeVisible()
    await properties(page).getByLabel('con «No puedo»').selectOption('Terminar')
    await expect(page.locator('.page-end')).toContainText('No puedoTerminar')
    await expect(page.locator('.page-end')).toContainText('Lo demás2. El viaje')
    await expectAccessible(page)
    await properties(page).getByRole('button', { name: '¿Por qué?' }).click()
    await expect(page.getByRole('button', { name: '¿Por qué?. Texto' })).toBeFocused()

    await page
      .getByRole('navigation', { name: 'Partes' })
      .getByRole('button', { name: /^2 El viaje/ })
      .click()
    await properties(page).getByLabel('Al acabar, ir a').selectOption('Terminar')
    await expect(page.locator('.page-end')).toHaveText('Al acabar, va a Terminar')
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()

    // Nobody arrives to the last one.
    await page.goto(`/manage/${slug}/publish`)
    const mistake = page.getByRole('link', { name: 'Nadie puede llegar a esta página' })
    await expect(mistake).toBeVisible()
    await mistake.click()
    await expect(page.getByRole('navigation', { name: 'Partes' })).toContainText('Nadie puede llegar')
    await page
      .getByRole('navigation', { name: 'Partes' })
      .getByRole('button', { name: /^2 El viaje/ })
      .click()
    await properties(page).getByLabel('Al acabar, ir a').selectOption('La página siguiente')
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
    await page.goto(`/manage/${slug}/preview/form`)
    await page.getByText('No puedo', { exact: true }).click()
    await expect(page.getByRole('textbox', { name: '¿Por qué?' })).toBeVisible()
    await next(page)
    await expect(heading(page)).toHaveText('Revisar y enviar')
  })

  test('what depended on something that has gone', async ({ page }) => {
    const slug = await openEditor(page)
    await pick(page, '¿Por qué?')
    await properties(page).getByRole('checkbox', { name: 'Aparece sólo si…' }).check()
    await properties(page).getByRole('checkbox', { name: 'No puedo' }).check()
    await pick(page, '¿Vienes?')
    await page.getByRole('button', { name: 'Eliminar', exact: true }).click()
    await expect(page.locator('.when--wrong')).toHaveText('Depende de una pregunta que ya no existe')
    await expectAccessible(page)
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
    await page.goto(`/manage/${slug}/publish`)
    await page.getByRole('link', { name: 'Depende de una pregunta que ya no existe' }).click()
    await expect(properties(page).getByLabel('La pregunta')).toBeFocused()
    await expect(properties(page)).toContainText('La que había ya no existe')
    await properties(page).getByRole('checkbox', { name: 'Aparece sólo si…' }).uncheck()
    await expect(page.locator('.when--wrong')).toHaveCount(0)
  })
})
