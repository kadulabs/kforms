import { type Browser, expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { emailTo } from './mailbox.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, openAsMarcos } from './settings.ts'
import { openAs } from './sign-in.ts'

/** To ask for some money to travel. */
function trip(): Form {
  const form: Form = { ...newForm(aTitle()), request: true, contact: 'ayudas@example.org' }
  form.pages = [
    {
      id: 'trip',
      title: 'El viaje',
      blocks: [
        {
          id: 'where',
          questions: [
            { id: 'why', type: 'text', label: 'Para qué', required: true },
            { id: 'nights', type: 'number', label: 'Noches', required: true, max: 30 },
            {
              id: 'place',
              type: 'choice',
              label: 'Dónde',
              options: [
                { id: 'spain', label: 'En España' },
                { id: 'abroad', label: 'Fuera de España' },
              ],
            },
            {
              id: 'country',
              type: 'text',
              label: 'País',
              required: true,
              showIf: { question: 'place', answers: ['abroad'] },
            },
            {
              id: 'total',
              type: 'number',
              label: 'Ayuda',
              unit: '€',
              calculation: { formula: '{nights} * 50' },
            },
          ],
        },
      ],
    },
    {
      id: 'papers',
      title: 'Los papeles',
      blocks: [
        {
          id: 'attached',
          questions: [
            { id: 'invoice', type: 'file', label: 'Factura del alojamiento' },
            { id: 'rules', type: 'consent', label: 'Acepto las bases' },
          ],
        },
      ],
    },
  ]
  return form
}

async function publish(page: Page, form: Form) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  return slug
}
/** A request of Inés, to which Marcos has sent something with its account. */
async function receive(page: Page, browser: Browser) {
  const form = trip()
  const slug = await publish(page, form)
  await page.goto(`/manage/${slug}/settings`)
  await askForAccount(page)
  const other = await openAsMarcos(browser, slug)
  await expect(other.getByLabel('Para qué')).toBeVisible()
  const sent = await other.request.post(`/api/forms/${slug}/submissions`, {
    headers: { ...origin(other), 'x-forwarded-for': '198.51.189.2' },
    data: {
      version: 1,
      key: randomUUID(),
      answers: { why: 'Un congreso', nights: 12, place: { option: 'spain' }, rules: true },
      isAnonymous: false,
    },
  })
  expect(sent.status()).toBe(201)
  const { number } = (await sent.json()) as { number: string }
  await page.goto(`/manage/${slug}/submissions/${number}`)
  return { slug, other, number, title: form.title }
}

const start = (page: Page) => page.getByRole('button', { name: 'Corregir algún dato' })
const bar = (page: Page) => page.getByRole('group', { name: 'Corregir datos' })
const goOn = (page: Page) => bar(page).getByRole('button', { name: 'Seguir' })
const dialog = (page: Page) => page.getByRole('dialog')
const done = (page: Page) => page.getByRole('region', { name: 'Qué se ha hecho' })
const standing = (page: Page) => page.getByRole('region', { name: 'En qué está' })

test('who reviews a request corrects something of it, and its person reads what and why', async ({
  page,
  browser,
}) => {
  const { other, number, title } = await receive(page, browser)
  await start(page).click()
  await expect(page.getByLabel('Para qué')).toBeFocused()
  await expect(bar(page)).toContainText('Ningún dato cambiado')
  await expect(page.getByText('Sólo lo puede cambiar quien la envió.')).toHaveCount(2)
  await expect(page.getByRole('group', { name: 'En qué está' })).toHaveCount(0)
  await expectAccessible(page)

  // It is checked as when it was sent.
  await page.getByLabel('Noches').fill('120')
  await goOn(page).click()
  await expect(page.getByLabel('Noches')).toBeFocused()
  await expect(page.getByText('El máximo es 30.').first()).toBeVisible()
  await expect(dialog(page)).toHaveCount(0)
  await page.getByLabel('Noches').fill('1')
  await expect(bar(page)).toContainText('1 dato cambiado')
  await goOn(page).click()
  await expect(dialog(page)).toContainText('Corregir datos de la solicitud de Marcos Vidal')
  // Also what is calculated with it.
  await expect(dialog(page)).toContainText(/Noches\s*Antes\s*12\s*Ahora\s*1\s*Ayuda/)
  await expectAccessible(page)
  await dialog(page).getByRole('button', { name: 'Corregir' }).click()
  await expect(dialog(page).getByText('Escribe por qué.')).toBeVisible()
  await expect(dialog(page).getByLabel('Por qué')).toBeFocused()
  await dialog(page).getByLabel('Por qué').fill('La factura es de una noche.')
  await dialog(page).getByRole('button', { name: 'Corregir' }).click()

  await expect(page.getByText('Datos corregidos.')).toBeFocused()
  await expect(done(page)).toContainText('La factura es de una noche.')
  await expect(done(page)).toContainText('Ha cambiado: Noches, Ayuda')
  await expect(page.getByRole('region', { name: 'El viaje' })).toContainText(/Noches\s*1\s*Antes\s*12/)
  await expectAccessible(page)

  const message = await emailTo('marcos@example.org', `Hay novedades en tu solicitud: ${title}`)
  expect(message.Text).not.toContain('noche')

  await other.goto(`/sent/${number}`)
  await expect(standing(other)).toContainText('Corregida por quien la revisa')
  await expect(standing(other)).toContainText(
    /La factura es de una noche\.\s*Noches\s*Antes\s*12\s*Ahora\s*1/,
  )
  await expect(other.getByRole('link', { name: 'Cambiar' })).toHaveCount(0)
  await expectAccessible(other)
})

test('what was corrected is put as it was', async ({ page, browser }) => {
  await receive(page, browser)
  await start(page).click()
  await page.getByRole('radio', { name: 'Fuera de España' }).check()
  // What is asked now has to be answered too.
  await goOn(page).click()
  await expect(page.getByLabel('País')).toBeFocused()
  await page.getByLabel('País').fill('Italia')
  await goOn(page).click()
  await dialog(page).getByLabel('Por qué').fill('Fue en Roma.')
  await dialog(page).getByLabel('Avisar por correo').uncheck()
  await dialog(page).getByRole('button', { name: 'Corregir' }).click()
  await expect(done(page)).toContainText('Fue en Roma.')

  await done(page).getByRole('button', { name: 'Volver a poner lo de antes' }).click()
  await expect(page.getByRole('radio', { name: 'En España' })).toBeChecked()
  await expect(page.getByLabel('País')).toHaveCount(0)
  await goOn(page).click()
  await expect(dialog(page).getByLabel('Por qué')).toHaveValue('Se deja como estaba.')
  await dialog(page).getByRole('button', { name: 'Corregir' }).click()
  await expect(page.getByRole('region', { name: 'El viaje' })).toContainText(/Dónde\s*En España/)
  // Only the last thing that was done can be undone.
  await expect(done(page).getByRole('button', { name: 'Volver a poner lo de antes' })).toHaveCount(1)
})

test('nothing is lost by mistake, and nothing is kept until it is said', async ({ page, browser }) => {
  await receive(page, browser)
  await start(page).click()
  await page.getByLabel('Noches').fill('1')
  await page.getByRole('link', { name: 'Volver a las respuestas' }).click()
  const asking = page.getByRole('alertdialog')
  await expect(asking).toContainText('Lo que has cambiado no se ha guardado.')
  await expectAccessible(page)
  await asking.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByLabel('Noches')).toHaveValue('1')
  await bar(page).getByRole('button', { name: 'Cancelar' }).click()
  await expect(start(page)).toBeFocused()
  await expect(page.getByRole('region', { name: 'El viaje' })).toContainText(/Noches\s*12/)
  await expect(done(page)).toHaveCount(0)
})

test('who only sees some of them can put one among the others', async ({ page, browser }) => {
  const { slug, other, number } = await receive(page, browser)
  const added = await page.request.post(`/api/manage/forms/${slug}/members`, {
    headers: origin(page),
    data: {
      email: 'marcos@example.org',
      role: 'partial',
      part: { question: 'place', options: ['spain'] },
    },
  })
  expect(added.status()).toBe(200)
  await other.goto(`/manage/${slug}/submissions/${number}`)
  await start(other).click()
  await other.getByRole('radio', { name: 'Fuera de España' }).check()
  await other.getByLabel('País').fill('Italia')
  await goOn(other).click()
  await dialog(other).getByLabel('Por qué').fill('Fue en Roma.')
  await dialog(other).getByRole('button', { name: 'Corregir' }).click()
  await expect(other).toHaveURL(new RegExp(`/manage/${slug}$`))
  await expect(other.getByText('ya no es de las que puedes ver')).toBeVisible()
})
