// What is checked by itself: a telephone, a web, a document, a postal code and a bank account.
import { readFile } from 'node:fs/promises'
import { expect, type Page, test } from '@playwright/test'
import { newForm, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle } from './new-form.ts'
import { heading, send } from './settings.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const questions: Question[] = [
  { id: 'identity', type: 'identity', label: 'DNI o NIE', required: true },
  { id: 'phone', type: 'phone', label: 'Teléfono' },
  { id: 'postcode', type: 'postcode', label: 'Código postal' },
  { id: 'iban', type: 'iban', label: 'Cuenta para el pago' },
  { id: 'web', type: 'web', label: 'Web del proyecto' },
]
const comes: Question = { id: 'comes', type: 'yes-no', label: '¿Vendrás?' }
const theForm = () => ({
  ...newForm(aTitle()),
  pages: [
    { id: 'p1', title: 'Tus datos', blocks: [{ id: 'b1', questions }] },
    { id: 'p2', title: 'La visita', blocks: [{ id: 'b2', questions: [comes] }] },
  ],
})
const answers = {
  identity: '12345678Z',
  phone: '600123456',
  postcode: '47001',
  iban: 'ES9121000418450200051332',
  web: 'https://example.org/proyecto',
}
const next = (page: Page) => page.getByRole('button', { name: 'Siguiente' }).click()
async function write(page: Page, values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) await page.getByLabel(label).fill(value)
}

test('something that cannot be is said before sending it', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, theForm(), [])
  await page.goto(`/${slug}`)
  await write(page, {
    'DNI o NIE': '12345678A',
    Teléfono: '12345',
    'Código postal': '99001',
    'Cuenta para el pago': 'ES91 2100 0418 4502 0005 1333',
    'Web del proyecto': 'el proyecto',
  })
  await next(page)
  for (const problem of [
    'Esa letra no es la de ese número.',
    'Escribe un teléfono',
    'Escribe las cinco cifras',
    'Ese IBAN no es correcto.',
    'Escribe la dirección completa',
  ])
    await expect(page.getByText(problem).first()).toBeVisible()
  await expectAccessible(page)

  // As each one writes it: with spaces, dots or dashes, and in small letters.
  await write(page, {
    'DNI o NIE': '12.345.678-z',
    Teléfono: '+34 600.12.34.56',
    'Código postal': '47001',
    'Cuenta para el pago': 'es91-2100-0418-4502-0005-1332',
    'Web del proyecto': 'example.org/proyecto',
  })
  await next(page)
  await expect(heading(page)).toHaveText('La visita')
  await next(page)
  await expect(heading(page)).toHaveText('Revisar y enviar')
  for (const answer of [
    '12345678Z',
    '+34 600 123 456',
    '47001',
    'ES91 2100 0418 4502 0005 1332',
    'https://example.org/proyecto',
  ])
    await expect(page.getByText(answer, { exact: true })).toBeVisible()
  await expectAccessible(page)
  await send(page)
  await expect(page.locator('.receipt__number')).toBeVisible()

  // A bank does not want the spaces.
  await page.goto(`/manage/${slug}`)
  await page.getByText('Descargar', { exact: true }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: /\.csv/ }).click(),
  ])
  const sheet = await readFile(await download.path(), 'utf8')
  for (const answer of ['12345678Z', '+34600123456', 'ES9121000418450200051332'])
    expect(sheet).toContain(answer)
})

test('what says who somebody is, is not for everybody', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(
    page,
    theForm(),
    Array.from({ length: 5 }, () => ({ ...answers, comes: true })),
  )
  await page.goto(`/manage/${slug}/results`)
  await expect(page.getByText('600 123 456').first()).toBeVisible()
  await expectAccessible(page)

  await page.goto(`/manage/${slug}/public-results`)
  await expect(page.getByLabel('¿Vendrás?')).toBeChecked()
  await expect(page.getByLabel('DNI o NIE')).toBeDisabled()
  await expect(page.getByText('No se puede: puede decir de quién es.')).toHaveCount(5)
  await expectAccessible(page)
})

test('a document can also be a passport', async ({ page, isMobile }) => {
  test.skip(isMobile, 'It is edited in a computer')
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, theForm(), [])
  await page.goto(`/manage/${slug}/edit`)
  await page
    .getByRole('region', { name: /^Página: / })
    .getByRole('button', { name: 'DNI o NIE. DNI o NIE' })
    .click()
  await page.getByLabel('También un pasaporte').check()
  await expectAccessible(page)
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()

  await page.goto(`/manage/${slug}/preview/form`)
  await page.getByLabel('DNI o NIE').fill('xda 123456')
  await next(page)
  await next(page)
  await expect(page.getByText('XDA123456', { exact: true })).toBeVisible()
})
