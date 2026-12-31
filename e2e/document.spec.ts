import { Buffer } from 'node:buffer'
import { expect, type Page, test } from '@playwright/test'
import { aPdf, aWord, paragraph, table } from '../packages/web/test/a-document.ts'
import { expectAccessible } from './accessible.ts'
import { openAs } from './sign-in.ts'

/** What the browser takes as a file that somebody has chosen. */
const chosen = (name: string, content: Uint8Array) => ({
  name,
  mimeType: 'application/octet-stream',
  buffer: Buffer.from(content),
})

const survey = aWord(
  paragraph('Encuesta sobre el comedor', { style: 'Ttulo' }),
  paragraph('Sobre ti', { style: 'Ttulo1' }),
  paragraph('¿Qué haces en la universidad? *', { list: [1, 0] }),
  paragraph('Estudio', { list: [1, 1] }),
  paragraph('Trabajo', { list: [1, 1] }),
  paragraph('¿Cuántos días comes aquí? (del 0 al 5)', { list: [1, 0] }),
  paragraph('El comedor', { style: 'Ttulo1' }),
  paragraph('¿Hasta qué punto estás de acuerdo?', { list: [1, 0] }),
  table([
    ['', 'Nada', 'Algo', 'Mucho'],
    ['Hay variedad', '☐', '☐', '☐'],
    ['Es barato', '☐', '☐', '☐'],
  ]),
  paragraph('¿Qué mejorarías?', { list: [1, 0] }),
)

const field = (page: Page) => page.getByRole('button', { name: 'Desde un documento' })
const choose = (page: Page, name: string, content: Uint8Array) =>
  field(page).setInputFiles(chosen(name, content))
const kindOf = (page: Page, question: string) => page.getByLabel(`Tipo de «${question}»`)

test('a form that begins with a document of Word', async ({ page }) => {
  await openAs(page, 'ines', '/manage/new')
  const sent: string[] = []
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(request.url())
  })
  await expect(field(page)).toHaveAccessibleDescription(/no se envía a ningún sitio/)
  await choose(page, 'encuesta.docx', survey)
  await expect(page).toHaveURL('/manage/new/document')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Revisa lo que hemos entendido')
  await expect(page.getByText('De «encuesta.docx».')).toBeVisible()

  const status = page.getByRole('main').getByRole('status')
  await expect(status).toHaveText('4 preguntas. Quedan 2 por mirar.')
  await expect(kindOf(page, '¿Cuántos días comes aquí? (del 0 al 5)')).toHaveValue('number')
  await expect(kindOf(page, '¿Hasta qué punto estás de acuerdo?')).toHaveValue('matrix')
  await expect(page.getByText('Frases: Hay variedad')).toBeVisible()
  await expectAccessible(page)

  // The ones that are not clear, one after another.
  const next = page.getByRole('button', { name: 'Ir a la siguiente' })
  const first = page.getByRole('listitem').filter({ hasText: 'No dice si se puede marcar más de una.' })
  const second = page.getByRole('listitem').filter({ hasText: 'Estaba en una tabla.' })
  await next.click()
  await expect(first).toBeFocused()
  await next.click()
  await expect(second).toBeFocused()
  await next.click()
  await expect(first).toBeFocused()

  // To say what it is, or that it is right, is to have looked at it.
  await kindOf(page, '¿Qué haces en la universidad?').selectOption('Varias opciones')
  await expect(status).toHaveText('4 preguntas. Queda 1 por mirar.')
  await second.getByRole('button', { name: 'Está bien' }).click()
  await expect(kindOf(page, '¿Hasta qué punto estás de acuerdo?')).toBeFocused()
  await expect(status).toHaveText('4 preguntas. Están todas claras.')
  await expect(next).toHaveCount(0)

  // What is taken out can come back until the form is created.
  await page.getByRole('button', { name: 'Quitar «¿Qué mejorarías?»' }).click()
  await expect(status).toHaveText('3 preguntas. Están todas claras.')
  const back = page.getByRole('button', { name: 'Recuperar «¿Qué mejorarías?»' })
  await expect(back).toBeFocused()
  await expectAccessible(page)
  await back.click()
  await expect(kindOf(page, '¿Qué mejorarías?')).toBeFocused()
  await page.getByRole('button', { name: 'Quitar «¿Qué mejorarías?»' }).click()

  const title = page.getByLabel('Título')
  await expect(title).toHaveValue('Encuesta sobre el comedor')
  await title.fill('')
  expect(sent).toEqual([])
  await page.getByRole('button', { name: 'Crear el formulario' }).click()
  await expect(title).toBeFocused()
  await expect(title).toHaveAccessibleDescription(/Escribe un título\./)
  await title.fill('El comedor, este curso')
  await page.getByRole('button', { name: 'Crear el formulario' }).click()
  await expect(page).toHaveURL(/\/edit$/)

  const slug = new URL(page.url()).pathname.split('/')[2]
  const { form } = await (await page.request.get(`/api/manage/forms/${slug}/draft`)).json()
  expect(form).toMatchObject({
    title: 'El comedor, este curso',
    pages: [
      {
        blocks: [
          {
            title: 'Sobre ti',
            questions: [
              { type: 'choices', required: true, options: [{ label: 'Estudio' }, { label: 'Trabajo' }] },
              { type: 'number', min: 0, max: 5 },
            ],
          },
          { title: 'El comedor', questions: [{ type: 'matrix', rows: [{ label: 'Hay variedad' }, {}] }] },
        ],
      },
    ],
  })
})

test('a PDF is also read in the browser', async ({ page }) => {
  await openAs(page, 'ines', '/manage/new')
  const content = aPdf(
    {
      texts: [
        [60, 60, 'Inscripción a la visita', { size: 20, isBold: true }],
        [60, 110, '1. Nombre: ______________________'],
        [60, 140, '2. ¿Vienes con alguien?   Sí / No'],
      ],
    },
    { texts: [[60, 60, '3. ¿Qué día prefieres?']] },
  )
  await choose(page, 'visita.pdf', content)
  await expect(page).toHaveURL('/manage/new/document')
  await expect(page.getByLabel('Título')).toHaveValue('Inscripción a la visita')
  await expect(kindOf(page, 'Nombre')).toHaveValue('text')
  await expect(kindOf(page, '¿Vienes con alguien?')).toHaveValue('yes-no')
  await expect(kindOf(page, '¿Qué día prefieres?')).toHaveValue('date')

  // The browser keeps what has been understood, but not without it.
  await page.reload()
  await expect(kindOf(page, 'Nombre')).toHaveValue('text')
  await page.getByRole('link', { name: 'Crear formulario' }).click()
  await expect(page).toHaveURL('/manage/new')
  await page.goto('/manage/new/document')
  await expect(page).toHaveURL('/manage/new')
})

test('what cannot be read is said, with what can be done, and another one can be chosen', async ({
  page,
}) => {
  await openAs(page, 'ines', '/manage/new')
  const alert = page.getByRole('region', { name: 'Desde un documento' }).getByRole('alert')
  await choose(page, 'plano.pdf', aPdf({ texts: [] }))
  await expect(alert).toContainText('Es un escaneado: son fotos de las páginas, sin texto.')
  await expect(page.getByRole('button', { name: 'Desde un documento Elegir otro' })).toBeFocused()
  await expectAccessible(page)
  await choose(page, 'acta.docx', aWord(paragraph('Acta de la reunión.')))
  await expect(alert).toContainText('No tiene ninguna pregunta que reconozcamos.')
  await expect(alert).toContainText('acta.docx')
})

test('a document can be dropped anywhere in the page', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Nothing can be dropped in a phone')
  await openAs(page, 'ines', '/manage/new')
  await expect(page.getByText('o suéltalo aquí')).toBeVisible()
  const dropped = await page.evaluateHandle((bytes) => {
    const transfer = new DataTransfer()
    transfer.items.add(new File([Uint8Array.from(bytes)], 'encuesta.docx'))
    return transfer
  }, Array.from(survey))
  const heading = page.getByRole('heading', { name: 'Con una plantilla' })
  await heading.dispatchEvent('dragover', { dataTransfer: dropped })
  await expect(page.getByText('Suéltalo', { exact: true })).toBeVisible()
  await heading.dispatchEvent('drop', { dataTransfer: dropped })
  await expect(page).toHaveURL('/manage/new/document')
  await expect(kindOf(page, '¿Qué mejorarías?')).toHaveValue('long-text')
})

test('who may not create forms cannot begin one with a document', async ({ page }) => {
  await openAs(page, 'marcos', '/manage/new/document')
  await expect(page.getByRole('heading', { name: 'No puedes crear formularios' })).toBeVisible()
})
