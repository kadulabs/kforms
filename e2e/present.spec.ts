import { expect, type Page, test } from '@playwright/test'
import { type Answers, type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs, writeAccount } from './sign-in.ts'

test.skip(({ isMobile }) => isMobile, 'It is for the wall of a room')

const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const controls = (page: Page) => page.getByRole('contentinfo')

function aSurvey(): Form {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    {
      id: 'comes',
      type: 'choice',
      label: '¿Vendrás?',
      options: [
        { id: 'yes', label: 'Voy' },
        { id: 'no', label: 'No puedo' },
      ],
    },
    { ...newQuestion('email'), id: 'email', label: 'Tu correo' },
    { ...newQuestion('text'), id: 'why', label: '¿Por qué?' },
  ]
  return form
}

async function publish(page: Page, form: Form) {
  const slug = await createForm(page, form)
  const address = `/api/manage/forms/${slug}/versions`
  const published = await page.request.post(address, { data: { revision: 1 }, headers: origin(page) })
  expect(published.status()).toBe(201)
  return slug
}

async function answer(page: Page, slug: string, answers: Answers) {
  const data = { version: 1, key: crypto.randomUUID(), answers }
  const sent = await page.request.post(`/api/forms/${slug}/submissions`, { data, headers: origin(page) })
  expect(sent.status()).toBe(201)
}

test('a form is presented in a room, and its results are seen as they arrive', async ({ page }) => {
  const form = aSurvey()
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, form)
  await page.goto(`/manage/${slug}/share`)
  await page.getByRole('link', { name: 'Presentar' }).click()

  await expect(heading(page)).toHaveText(form.title)
  await expect(page.getByRole('main')).toContainText('0 respuestas')
  // The short address is made then.
  await expect(page.getByRole('main').getByText(/\/[2-9b-z]{5}$/)).toBeVisible()
  await expect(page.getByRole('img', { name: /^Código QR de .*\/[2-9b-z]{5}$/ })).toBeVisible()
  await expectAccessible(page)
  await answer(page, slug, { comes: { option: 'yes' }, email: 'ada@example.org' })
  await expect(page.getByRole('main')).toContainText('1 respuesta')

  await page.keyboard.press('ArrowRight')
  await expect(heading(page)).toHaveText('¿Vendrás?')
  await expect(page.getByRole('listitem').filter({ hasText: 'No puedo' })).toBeVisible()
  await expect(page.getByText('Con tan pocas se podría adivinar quién ha respondido qué')).toBeVisible()
  await expectAccessible(page)
  await page.keyboard.press('r')
  await expect(page.getByRole('row', { name: /Voy/ })).toContainText('100')
  await answer(page, slug, { comes: { option: 'no' }, why: 'Trabajo ese día' })
  await expect(page.getByRole('row', { name: /Voy/ })).toContainText('50')
  await expectAccessible(page)
  await page.keyboard.press('r')
  await expect(page.getByText('Los resultados están ocultos')).toBeVisible()
  await expect(page.getByRole('row')).toHaveCount(0)

  // The one of the email is not projected.
  await page.keyboard.press('PageDown')
  await expect(heading(page)).toHaveText('¿Por qué?')
  await expect(page.getByText('Las respuestas las leerá toda la sala')).toBeVisible()
  await expect(page.getByText('Trabajo ese día')).toHaveCount(0)
  await page.getByRole('button', { name: 'Enseñarlas' }).click()
  await expect(page.getByText('Trabajo ese día')).toBeVisible()
  await expectAccessible(page)
  await expect(controls(page).getByRole('button', { name: 'Siguiente' })).toHaveAttribute(
    'aria-disabled',
    'true',
  )

  await page.keyboard.press('q')
  await expect(heading(page)).toHaveText(form.title)
  await page.getByRole('button', { name: 'Volver a la pregunta 3' }).click()
  await expect(heading(page)).toHaveText('¿Por qué?')
  await page.reload()
  await expect(heading(page)).toHaveText('¿Por qué?')
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(new RegExp(`/manage/${slug}/share$`))
})

test('what people have written is seen a few at a time', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, aSurvey())
  for (let index = 1; index <= 6; index++) await answer(page, slug, { why: `Motivo ${index}` })
  await page.goto(`/manage/${slug}/present?question=3`)
  await expect(page.getByText('Las respuestas las leerá toda la sala')).toBeVisible()
  await page.keyboard.press('r')
  await expect(page.getByText('Motivo 6')).toBeVisible()
  await expect(page.getByText('Motivo 2')).toHaveCount(0)
  // The room goes on reading the same ones.
  await answer(page, slug, { why: 'Motivo 7' })
  await expect(page.getByRole('button', { name: 'Ha llegado 1 más' })).toBeVisible()
  await expect(page.getByText('Motivo 7')).toHaveCount(0)
  await page.keyboard.press('ArrowDown')
  await expect(page.getByText('De la 5 a la 6, de 6')).toBeVisible()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveText(['Motivo 2', 'Motivo 1'])
  await page.getByRole('button', { name: 'Ha llegado 1 más' }).click()
  await expect(page.getByText('Motivo 7')).toBeVisible()
})

test('to go to any question, and to use the keys or not', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  await page.goto('/manage/material-audiovisual/present')
  await page.getByRole('button', { name: 'Empezar' }).click()
  await page.keyboard.press('l')
  const questions = page.getByRole('dialog', { name: 'Ir a una pregunta' })
  await expect(questions.getByText('No se proyecta').first()).toBeVisible()
  await expectAccessible(page)
  await questions.getByRole('searchbox').fill('que necesitas')
  await expect(questions.getByRole('listitem')).toHaveCount(1)
  await page.keyboard.press('Enter')
  await expect(heading(page)).toHaveText('¿Qué necesitas?')

  await page.keyboard.press('?')
  const keys = page.getByRole('dialog', { name: 'Teclas' })
  await expectAccessible(page)
  await keys.getByRole('checkbox', { name: /^Usar las teclas/ }).uncheck()
  await page.keyboard.press('Escape')
  await expect(keys).toHaveCount(0)
  await page.keyboard.press('q')
  await expect(heading(page)).toHaveText('¿Qué necesitas?')
  // The arrows do not write anything, and the remote controls send them.
  await page.keyboard.press('ArrowRight')
  await expect(heading(page)).not.toHaveText('¿Qué necesitas?')
  await controls(page).getByRole('button', { name: 'Enseñar el código QR' }).click()
  await expect(heading(page)).toHaveText('Préstamo de material audiovisual')
})

test('who sees the submissions of a form can also present it', async ({ page, browser }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, aSurvey())
  await answer(page, slug, { comes: { option: 'yes' } })
  const added = await page.request.post(`/api/manage/forms/${slug}/members`, {
    data: { email: 'marcos@example.org', role: 'viewer' },
    headers: origin(page),
  })
  expect(added.ok()).toBe(true)
  await page.request.patch(`/api/manage/forms/${slug}`, { data: { state: 'closed' }, headers: origin(page) })

  const other = await (await browser.newContext()).newPage()
  await other.goto(`/manage/${slug}/results`)
  await writeAccount(other, 'marcos')
  await other.getByRole('link', { name: 'Presentar' }).click()
  await expect(other.getByText('Ya no se puede responder')).toBeVisible()
  await expect(other.getByRole('img', { name: /^Código QR/ })).toHaveCount(0)
  await other.getByRole('button', { name: 'Empezar' }).click()
  await expect(heading(other)).toHaveText('¿Vendrás?')
  await controls(other).getByRole('link', { name: 'Salir' }).click()
  await expect(other).toHaveURL(new RegExp(`/manage/${slug}/results$`))
})
