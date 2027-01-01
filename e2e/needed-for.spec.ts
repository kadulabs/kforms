import { type Browser, expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, openAsMarcos } from './settings.ts'
import { openAs } from './sign-in.ts'

// Some of what the unit fills in is needed to decide a request, and who has sent it does not read it before.

const aid = (): Form => {
  const form: Form = { ...newForm(aTitle()), request: true }
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('text'), id: 'why', label: 'Para qué' },
    { id: 'weeks', type: 'number', label: 'Cuántas semanas' },
  ]
  return {
    ...form,
    requestStates: [
      { id: 'accepted', kind: 'accepted', label: 'Concedida' },
      { id: 'in-part', kind: 'accepted', label: 'Concedida en parte' },
    ],
    team: {
      id: 'team',
      title: '',
      blocks: [
        {
          id: 'checks',
          questions: [
            {
              id: 'complete',
              type: 'yes-no',
              label: '¿Está toda la documentación?',
              forStates: ['reviewing'],
            },
            {
              id: 'granted',
              type: 'number',
              label: 'Importe concedido',
              told: true,
              forStates: ['accepted', 'in-part'],
              max: 1000,
              unit: '€',
            },
            { id: 'left', type: 'text', label: 'Qué no se paga', told: true, forStates: ['in-part'] },
          ],
        },
      ],
    },
  }
}

/** One of Inés, to which Marcos has sent something with its account. */
async function receive(page: Page, browser: Browser, form = aid()) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  await page.goto(`/manage/${slug}/settings`)
  await askForAccount(page)
  const other = await openAsMarcos(browser, slug)
  const sent = await other.request.post(`/api/forms/${slug}/submissions`, {
    headers: { ...origin(other), 'x-forwarded-for': '198.51.188.1' },
    data: { version: 1, key: randomUUID(), answers: { why: 'Un congreso', weeks: 3 }, isAnonymous: false },
  })
  expect(sent.status()).toBe(201)
  const { number } = (await sent.json()) as { number: string }
  await page.goto(`/manage/${slug}/submissions/${number}`)
  return { slug, other, number }
}

const unit = (page: Page) => page.getByRole('region', { name: 'Para la unidad' })
const state = (page: Page) => page.getByRole('group', { name: 'En qué está' })

test('to accept it waits for what is being kept', async ({ page, browser }) => {
  const { slug, number } = await receive(page, browser)
  const answered = Promise.withResolvers<void>()
  await page.route(`**/api/manage/forms/${slug}/submissions/${number}/team`, async (route) => {
    await answered.promise
    await route.continue()
  })
  await unit(page).getByLabel('Importe concedido').fill('300')
  await unit(page).getByRole('button', { name: 'Guardar' }).click()
  await state(page).getByRole('button', { name: 'Aceptar' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  answered.resolve()
  await expect(page.getByRole('dialog').getByLabel('Importe concedido')).toHaveValue('300')
})

test('it is not kept twice, whenever the next button is pressed', async ({ page, browser }) => {
  await receive(page, browser)
  await unit(page).getByLabel('Importe concedido').fill('300')
  const kept: string[] = []
  page.on('request', (request) => request.method() === 'PUT' && kept.push(request.url()))
  // When it has been read again, at each moment until it is seen.
  await state(page)
    .getByRole('button', { name: 'Aceptar' })
    .evaluate((button: HTMLButtonElement) => {
      const { json } = Response.prototype
      Response.prototype.json = async function read() {
        const body: unknown = await json.call(this)
        void Array.from({ length: 200 }).reduce<Promise<void>>(
          (before) => before.then(() => button.click()),
          Promise.resolve(),
        )
        return body
      }
    })
  await unit(page).getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByRole('dialog').getByLabel('Importe concedido')).toHaveValue('300')
  await expect(page.locator('#unit-status')).toHaveText('Guardado.')
  expect(kept).toHaveLength(1)
})

test('nobody decides without what is needed, and it is only read then', async ({ page, browser }) => {
  const { other, number } = await receive(page, browser)
  await expect(unit(page)).toContainText('Hace falta para «Concedida» o «Concedida en parte»')
  await expect(unit(page)).toContainText('La lee quien la envió, pero sólo entonces')

  // It would be at once if nothing was needed.
  await state(page).getByRole('button', { name: 'Poner en revisión' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('group', { name: 'Lo que hace falta para «En revisión»' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Poner en revisión' }).click()
  await expect(dialog.getByRole('radio', { name: 'Sí' })).toBeFocused()
  await expect(dialog.locator('.question--error')).toHaveCount(1)
  await dialog.getByRole('radio', { name: 'Sí' }).check()
  await dialog.getByRole('button', { name: 'Poner en revisión' }).click()
  await expect(state(page)).toContainText('En revisión')
  await expect(unit(page).getByRole('radio', { name: 'Sí' })).toBeChecked()

  // A proposal is not read yet.
  await unit(page).getByLabel('Importe concedido').fill('300')
  await unit(page).getByRole('button', { name: 'Guardar' }).click()
  await expect(unit(page).locator('#unit-status')).toContainText('Guardado.')
  await other.goto(`/sent/${number}`)
  await expect(other.getByText('En revisión').first()).toBeVisible()
  await expect(other.getByText('Importe concedido')).toHaveCount(0)

  await state(page).getByRole('button', { name: 'Aceptar' }).click()
  await expect(dialog.getByLabel('Importe concedido')).toHaveValue('300')
  await expect(dialog.getByLabel('Qué no se paga')).toHaveCount(0)
  await dialog.getByRole('radio', { name: 'Concedida en parte' }).check()
  await dialog.getByLabel('Importe concedido').fill('2000')
  await dialog.getByRole('button', { name: 'Aceptar' }).click()
  await expect(dialog.locator('.question--error')).toHaveCount(2)
  await expect(dialog.getByLabel('Importe concedido')).toBeFocused()
  await dialog.getByLabel('Qué no se paga').fill('El hotel')
  await dialog.getByRole('button', { name: 'Aceptar' }).click()
  await expect(dialog.getByLabel('Importe concedido')).toBeFocused()
  await expect(dialog.getByRole('alert')).toContainText('corrige lo que está en rojo')
  await expectAccessible(page)
  await dialog.getByLabel('Importe concedido').fill('200')
  await dialog.getByRole('button', { name: 'Aceptar' }).click()
  await expect(state(page)).toContainText('Concedida en parte')
  await expectAccessible(page)

  await other.reload()
  const told = other.getByRole('region', { name: 'Lo que añade quien la recibió' })
  await expect(told).toContainText(/Importe concedido\s*200/)
  await expect(told).toContainText(/Qué no se paga\s*El hotel/)
  await expect(other.getByText('documentación')).toHaveCount(0)
})

test('to deny it, only why', async ({ page, browser }) => {
  await receive(page, browser)
  await state(page).getByRole('button', { name: 'Denegar' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('textbox')).toHaveCount(1)
  await dialog.getByLabel('Por qué').fill('No queda dinero.')
  await dialog.getByRole('button', { name: 'Denegar' }).click()
  await expect(state(page)).toContainText('Denegada')
})

test('what is written and not decided is still there to be kept', async ({ page, browser }) => {
  await receive(page, browser)
  await state(page).getByRole('button', { name: 'Aceptar' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Importe concedido').fill('150')
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await expect(unit(page).getByLabel('Importe concedido')).toHaveValue('150')
  await expect(unit(page).locator('#unit-status')).toContainText('1 cambio sin guardar')
})

test('it is chosen in the editor, and a state that is removed is not needed any more', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const form = aid()
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.locator('#outline-team').click()
  const canvas = page.getByRole('region', { name: 'Para la unidad' })
  await canvas.getByRole('button', { name: /^Qué no se paga/ }).click()
  const properties = page.getByRole('main').locator('#properties')
  const states = properties.getByRole('group', { name: 'Hace falta para' })
  await expect(states.getByRole('checkbox')).toHaveCount(4)
  await expect(states.getByRole('checkbox', { name: 'Concedida en parte' })).toBeChecked()
  await expect(properties).toContainText('Ve lo que pongáis cuando quede en «Concedida en parte»')
  await states.getByRole('checkbox', { name: 'Denegada' }).check()
  await expect(canvas).toContainText('Hace falta para «Concedida en parte» o «Denegada»')
  await expectAccessible(page)

  await page.getByRole('button', { name: /^Solicitud/ }).click()
  await properties.getByRole('button', { name: 'Quitar «Concedida en parte»' }).click()
  await page.locator('#outline-team').click()
  await expect(canvas).toContainText('Hace falta para «Denegada»')
  await canvas.getByRole('button', { name: /^Importe concedido/ }).click()
  await expect(states.getByRole('checkbox', { name: 'Concedida' })).toBeChecked()
})
