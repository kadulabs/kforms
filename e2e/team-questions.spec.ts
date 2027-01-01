import { type Browser, expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, openAsMarcos } from './settings.ts'
import { openAs } from './sign-in.ts'

// What the unit fills in of each submission. Who sends it does not see its questions, and reads some of its answers.

const aid = (): Form => {
  const form: Form = { ...newForm(aTitle()), request: true }
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('text'), id: 'why', label: 'Para qué' },
    { id: 'weeks', type: 'number', label: 'Cuántas semanas' },
  ]
  return {
    ...form,
    team: {
      id: 'team',
      title: 'Para la comisión',
      blocks: [
        {
          id: 'checks',
          title: 'Comprobaciones',
          questions: [
            { id: 'file-number', type: 'text', label: 'Número de expediente' },
            { id: 'complete', type: 'yes-no', label: '¿Está toda la documentación?' },
            {
              id: 'papers',
              type: 'text',
              label: '¿Qué falta?',
              showIf: { question: 'complete', answers: ['no'] },
            },
            { id: 'weekly', type: 'number', label: 'Ayuda por semana', min: 0, max: 500, unit: '€' },
            {
              id: 'granted',
              type: 'number',
              label: 'Importe concedido',
              told: true,
              unit: '€',
              calculation: { formula: '{weekly} * {weeks}' },
            },
          ],
        },
      ],
    },
  }
}

/** One of Inés, to which Marcos has sent something with its account. */
async function receive(page: Page, browser: Browser) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, aid())
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  await page.goto(`/manage/${slug}/settings`)
  await askForAccount(page)
  const other = await openAsMarcos(browser, slug)
  const sent = await other.request.post(`/api/forms/${slug}/submissions`, {
    headers: { ...origin(other), 'x-forwarded-for': '198.51.187.1' },
    data: { version: 1, key: randomUUID(), answers: { why: 'Un congreso', weeks: 3 }, isAnonymous: false },
  })
  expect(sent.status()).toBe(201)
  const { number } = (await sent.json()) as { number: string }
  await page.goto(`/manage/${slug}/submissions/${number}`)
  return { slug, other, number }
}

const unit = (page: Page) => page.getByRole('region', { name: 'Para la comisión' })
const status = (page: Page) => unit(page).locator('#unit-status')
const save = (page: Page) => unit(page).getByRole('button', { name: 'Guardar' }).click()

test('the unit fills it in, and who has sent it only reads what is for them', async ({ page, browser }) => {
  const { slug, other, number } = await receive(page, browser)
  await other.goto(`/${slug}`)
  await expect(other.getByText('Para qué')).toBeVisible()
  await expect(other.getByText('Número de expediente')).toHaveCount(0)
  await other.goto(`/sent/${number}`)
  await expect(other.getByText('Importe concedido')).toHaveCount(0)

  await expect(unit(page)).toContainText(
    'Quien la envió no ve este apartado: sólo las respuestas que lo indican.',
  )
  await unit(page).getByLabel('Número de expediente').fill('2027/014')
  await expect(unit(page).getByLabel('¿Qué falta?')).toHaveCount(0)
  await unit(page).getByRole('radio', { name: 'No' }).check()
  await unit(page).getByLabel('¿Qué falta?').fill('El programa')
  await unit(page).getByLabel('Ayuda por semana').fill('600')
  await expect(status(page)).toContainText('4 cambios sin guardar')
  await save(page)
  await expect(status(page)).toContainText('corrige lo que está en rojo')
  await expect(unit(page).getByLabel('Ayuda por semana')).toBeFocused()
  await expectAccessible(page)
  await unit(page).getByLabel('Ayuda por semana').fill('100')
  await expect(unit(page)).toContainText('300')
  await save(page)
  await expect(status(page)).toContainText('Guardado.')
  await expectAccessible(page)

  await other.reload()
  const told = other.getByRole('region', { name: 'Lo que añade quien la recibió' })
  await expect(told).toContainText(/Importe concedido\s*300/)
  await expect(other.getByText('2027/014')).toHaveCount(0)
  await expectAccessible(other)

  // It is also in the table, and it is known who has put it.
  await unit(page).getByText('1 cambio guardado').click()
  await expect(unit(page).getByRole('list')).toContainText(/Tú.*¿Qué falta\?\s*El programa/)
  await page.goto(`/manage/${slug}?search=2027/014`)
  await expect(page.getByRole('row', { name: number })).toContainText('2027/014')
  await expectAccessible(page)
})

test('what is not kept is not lost without saying it', async ({ page, browser }) => {
  const { slug } = await receive(page, browser)
  await unit(page).getByLabel('Número de expediente').fill('15')
  await page.getByRole('link', { name: 'Volver a las respuestas' }).click()
  const leaving = page.getByRole('alertdialog', { name: 'Hay cambios sin guardar' })
  await expectAccessible(page)
  await leaving.getByRole('button', { name: 'Cancelar' }).click()
  await expect(unit(page).getByLabel('Número de expediente')).toHaveValue('15')
  await unit(page).getByRole('button', { name: 'Descartar' }).click()
  await expect(status(page)).toContainText('Descartado.')
  await expect(unit(page).getByLabel('Número de expediente')).toHaveValue('')

  // To accept it keeps it before.
  await unit(page).getByLabel('Número de expediente').fill('16')
  await page.getByRole('button', { name: 'Aceptar' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Aceptar' }).click()
  await expect(page.getByRole('group', { name: 'En qué está' })).toContainText('Aceptada')
  await expect(status(page)).toContainText('Guardado.')

  await unit(page).getByLabel('Número de expediente').fill('17')
  await page.getByRole('link', { name: 'Volver a las respuestas' }).click()
  await leaving.getByRole('button', { name: 'Guardar y seguir' }).click()
  await expect(page).toHaveURL(new RegExp(`/manage/${slug}$`))
  await page.goBack()
  await expect(unit(page).getByLabel('Número de expediente')).toHaveValue('17')
})

test('two people fill it in at the same time', async ({ page, browser }) => {
  const { slug, number } = await receive(page, browser)
  const second = await page.context().newPage()
  await second.goto(`/manage/${slug}/submissions/${number}`)
  await unit(second).getByLabel('Número de expediente').fill('De la otra')
  await unit(second).getByLabel('Ayuda por semana').fill('50')
  await save(second)
  await expect(status(second)).toContainText('Guardado.')

  await unit(page).getByLabel('Número de expediente').fill('Mío')
  await save(page)
  await expect(status(page)).toContainText('algo ha cambiado mientras tanto')
  // What only one of the two has touched is already there.
  await expect(unit(page).getByLabel('Ayuda por semana')).toHaveValue('50')
  await expect(unit(page)).toContainText('otra persona ha puesto «De la otra»')
  await expectAccessible(page)
  await expect(unit(page).getByLabel('Número de expediente')).toHaveValue('Mío')
  await save(page)
  await expect(status(page)).toContainText('Guardado.')
  await page.reload()
  await expect(unit(page).getByLabel('Número de expediente')).toHaveValue('Mío')
  await expect(unit(page).getByLabel('Ayuda por semana')).toHaveValue('50')
})

test('in a questionnaire, when it is not known who has answered', async ({ page, request }) => {
  await openAs(page, 'ines', '/manage')
  const { request: _request, ...form } = aid()
  form.pages[0]!.blocks[0]!.questions = [
    {
      id: 'capital',
      type: 'choice',
      label: '¿Cuál es la capital de Portugal?',
      options: [
        { id: 'porto', label: 'Oporto' },
        { id: 'lisbon', label: 'Lisboa' },
      ],
      points: 1,
      answerKey: { right: ['lisbon'] },
    },
    { id: 'weeks', type: 'number', label: 'Cuántas semanas' },
  ]
  const slug = await createForm(page, { ...form, quiz: true })
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  const sent = await request.post(`/api/forms/${slug}/submissions`, {
    headers: { ...origin(page), 'x-forwarded-for': '198.51.187.2' },
    data: { version: 1, key: randomUUID(), answers: { capital: { option: 'lisbon' } }, isAnonymous: false },
  })
  expect(sent.status()).toBe(201)
  const { number } = (await sent.json()) as { number: string }
  await page.goto(`/manage/${slug}/submissions/${number}`)
  await expect(unit(page)).toContainText('Quien la envió no ve este apartado.')
  await expect(unit(page)).not.toContainText('La lee quien la envió')
  await unit(page).getByLabel('Número de expediente').fill('1')
  await save(page)
  await expect(status(page)).toContainText('Guardado.')
  await expect(page.getByRole('group', { name: 'Nota' })).toContainText('1')
  await expectAccessible(page)
})

test('its questions are written in the editor, apart from the pages', async ({ page, isMobile }) => {
  test.skip(isMobile, 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const { team: _team, ...form } = aid()
  const slug = await createForm(page, form as Form)
  await page.goto(`/manage/${slug}/edit`)
  const parts = page.getByRole('navigation', { name: 'Partes del formulario' })
  const properties = page.getByRole('main').locator('#properties')
  await parts.getByRole('button', { name: 'Añadir preguntas para la unidad' }).click()
  await expect(properties.getByLabel('Título')).toBeFocused()
  const canvas = page.getByRole('region', { name: 'Para la unidad' })
  await expect(canvas).toContainText('Quien responde no ve nada de esto.')
  await expectAccessible(page)
  // Neither files nor something to accept.
  await expect(canvas.getByRole('button', { name: /^Fichero/ })).toHaveCount(0)
  await canvas.getByRole('button', { name: /^Número/ }).click()
  await properties.getByLabel('Pregunta', { exact: true }).fill('Importe concedido')
  await expect(properties.getByText('Obligatoria', { exact: true })).toHaveCount(0)
  await properties.getByText('Quien respondió la puede leer').click()
  await expect(canvas).toContainText('La lee quien respondió')
  await expectAccessible(page)

  await page.getByRole('link', { name: 'Publicar' }).click()
  await expect(page).toHaveURL(/\/publish$/)
  await page.goto(`/manage/${slug}/edit`)
  await parts.getByRole('button', { name: /^Para la unidad/ }).click()
  await parts.getByRole('button', { name: 'Eliminar' }).click()
  await expect(parts.getByRole('button', { name: 'Añadir preguntas para la unidad' })).toBeVisible()
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(parts.getByRole('button', { name: /^Para la unidad/ })).toBeVisible()
})
