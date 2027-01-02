import { expect, type Page, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { expectAccessible } from './accessible.ts'
import { emailTo } from './mailbox.ts'
import { origin } from './new-form.ts'
import { askForAccount, choose, openAsMarcos, openSettings, send } from './settings.ts'
import { openAs, writeAccount } from './sign-in.ts'

const row = (page: Page, name: string) => page.getByRole('row').filter({ hasText: name })

test('who has answered with its account reads it another day, and prints it', async ({ page, browser }) => {
  const { slug, title } = await openSettings(page)
  await askForAccount(page)
  await choose(page, 'Enviar una copia por correo')
  const other = await openAsMarcos(browser, slug)
  await other.getByLabel('Aula').fill('La del fondo')
  await send(other)
  const number = (await other.locator('.receipt__number').textContent())!
  await other.getByRole('link', { name: 'Mis envíos' }).click()
  await expect(other).toHaveURL(`/sent/${number}`)
  await other.getByRole('link', { name: 'Mis envíos', exact: true }).last().click()

  await expect(other).toHaveURL('/sent')
  await expect(other.getByRole('heading', { level: 1 })).toContainText('Mis envíos')
  await expect(other.getByText('Las respuestas anónimas no salen aquí')).toBeVisible()
  await expect(row(other, title)).toContainText(number)
  await expectAccessible(other)
  await other.getByRole('link', { name: `Ver ${title}, ${number}` }).focus()
  await other.keyboard.press('Enter')
  await expect(other).toHaveURL(`/sent/${number}`)
  await expect(other.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(other.getByText('La del fondo')).toBeVisible()
  await expectAccessible(other)
  await other.emulateMedia({ media: 'print' })
  await expect(other.getByText('La del fondo')).toBeVisible()
  await expect(other.getByRole('button', { name: 'Imprimir' })).toBeHidden()

  const { Text } = await emailTo('marcos@example.org', title)
  expect(Text).toContain(`/sent/${number}`)
  // Not even who manages the form reads it from here.
  await page.goto(`/sent/${number}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No hay ningún envío tuyo con ese número')
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Ver mis envíos' }).click()
  await expect(page).toHaveURL('/sent')
})

test('who has already answered goes from the form to its answer, without signing in first', async ({
  page,
  browser,
}) => {
  const { slug, title } = await openSettings(page)
  await askForAccount(page)
  await choose(page, 'Una respuesta por persona')
  const other = await openAsMarcos(browser, slug)
  await other.getByLabel('Aula').fill('La del fondo')
  await send(other)
  const number = (await other.locator('.receipt__number').textContent())!

  await other.goto(`/${slug}`)
  await expect(other.getByText(/^Enviaste tu respuesta a las? .*, y sólo se puede una vez\.$/)).toBeVisible()
  await expectAccessible(other)
  await other.getByRole('link', { name: 'Ver mi respuesta' }).click()
  await expect(other.getByText('La del fondo')).toBeVisible()

  const later = await (await browser.newContext()).newPage()
  await openAs(later, 'marcos', `/sent/${number}`)
  await expect(later.getByRole('heading', { level: 1 })).toHaveText(title)
})

test('what is anonymous is not there, and nothing leads to it', async ({ page, browser }) => {
  const { slug, title } = await openSettings(page)
  await askForAccount(page)
  await choose(page, 'Una respuesta por persona')
  await choose(page, 'Respuestas anónimas')
  const other = await openAsMarcos(browser, slug)
  await other.getByLabel('Aula').fill('La del fondo')
  await send(other)
  await expect(other.getByRole('heading', { name: 'Hemos recibido tu respuesta' })).toBeVisible()
  await expect(other.getByRole('link', { name: 'Mis envíos' })).toHaveCount(0)
  await other.goto(`/${slug}`)
  await expect(other.getByText('ya tenemos la tuya')).toBeVisible()
  await expect(other.getByRole('link', { name: 'Ver mi respuesta' })).toHaveCount(0)
  await other.goto('/sent')
  await expect(other.getByRole('heading', { level: 1 })).toContainText('Mis envíos')
  await expect(row(other, title)).toHaveCount(0)
})

test('who only answers has only that page, and reads what there will be in it', async ({ page }) => {
  await page.route('/api/session', async (route) => {
    const response = await route.fetch()
    const json = response.ok() ? { ...(await response.json()), managesForms: false } : undefined
    await route.fulfill({ response, ...(json && { json }) })
  })
  await page.route('/api/submissions', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, ...(response.ok() && { json: { submissions: [] } }) })
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Lo tienes en Mis envíos' }).click()
  await writeAccount(page, 'marcos')
  await expect(page).toHaveURL('/sent')
  await expect(page.getByText('Todavía no has enviado nada')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Mis formularios' })).toHaveCount(0)
  await expectAccessible(page)
})

test('who has to send another one begins with a copy of what it sent', async ({ page, browser }) => {
  const { slug } = await openSettings(page)
  await askForAccount(page)
  const other = await openAsMarcos(browser, slug)
  await other.getByLabel('Aula').fill('La del fondo')
  await send(other)
  const number = (await other.locator('.receipt__number').textContent())!
  await other.goto(`/sent/${number}`)
  const again = other.getByRole('button', { name: 'Hacer otra parecida' })
  await again.press('Enter')

  await expect(other).toHaveURL(new RegExp(`/${slug}$`))
  await expect(other.getByLabel('Aula')).toHaveValue('La del fondo')
  await expect(other.getByText('Una respuesta de esta página es la de la otra vez.')).toBeVisible()
  await expectAccessible(other)
  await other.getByLabel('Aula').fill('La del fondo, otra vez')
  await expect(other.getByText('Guardado')).toBeVisible()

  // What is half done is not lost without asking.
  await other.goto(`/sent/${number}`)
  await again.click()
  const asking = other.getByRole('alertdialog')
  await expect(asking).toContainText('hay una respuesta de este formulario que no has enviado')
  await expectAccessible(other)
  await asking.getByRole('button', { name: 'Dejar la que tenía' }).click()
  await expect(asking).toBeHidden()
  await expect(again).toBeFocused()
  await again.click()
  await asking.getByRole('button', { name: 'Empezar con la copia' }).click()
  await expect(other.getByLabel('Aula')).toHaveValue('La del fondo')

  await send(other)
  const last = other.locator('.receipt__number')
  await expect(last).toBeVisible()
  expect(await last.textContent()).not.toBe(number)
  // Once it has been sent, the form begins blank.
  await other.goto(`/${slug}`)
  await expect(other.getByLabel('Aula')).toHaveValue('')

  await other.goto(`/sent/${number}`)
  await again.click()
  await expect(other.getByLabel('Aula')).toHaveValue('La del fondo')
  other.once('dialog', (dialog) => dialog.accept())
  await other.getByRole('button', { name: 'Borrar lo que he escrito' }).click()
  await expect(other.getByLabel('Aula')).toHaveValue('')
  await expect(other.getByText('la de la otra vez')).toBeHidden()

  await page.request.patch(`/api/manage/forms/${slug}`, { data: { state: 'closed' }, headers: origin(page) })
  await other.goto(`/sent/${number}`)
  await expect(other.getByText('La del fondo')).toBeVisible()
  await expect(again).toHaveCount(0)
})

test('in a computer of many, nobody finds what somebody else was reading', async ({ page, browser }) => {
  const { slug } = await openSettings(page)
  await askForAccount(page)
  const other = await openAsMarcos(browser, slug)
  await other.getByLabel('Aula').fill('La del fondo')
  await send(other)
  await other.getByRole('link', { name: 'Mis envíos' }).first().click()
  await other.getByRole('button', { name: 'Hacer otra parecida' }).click()
  await expect(other.getByLabel('Aula')).toHaveValue('La del fondo')

  // Another page that is still there, as the browser keeps the ones from which it can go back.
  const left = await other.context().newPage()
  await left.goto('/sent')
  const list = left.getByRole('heading', { name: 'Mis envíos' })
  await expect(list).toBeVisible()
  const goBack = () =>
    left.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
  await left.evaluate(() => Object.assign(document.body.dataset, { was: 'here' }))
  await goBack()
  await expect(left.locator('body[data-was]')).toBeVisible()

  await other.getByRole('button', { name: 'Cambiar de cuenta' }).click()
  await other.getByRole('link', { name: 'Entrar' }).click()
  await writeAccount(other, 'ines')
  await expect(other.getByText('Respondes como Inés Robledo')).toBeVisible()
  await expect(other.getByLabel('Aula')).toHaveValue('')
  await expect(other.getByText('la de la otra vez')).toHaveCount(0)

  await goBack()
  await expect(left.locator('body[data-was]')).toHaveCount(0)
  await expect(list).toBeVisible()
  await expect(left.getByText('Inés Robledo')).toBeVisible()
  await left.getByRole('button', { name: 'Salir' }).click()
  await expect(left.getByRole('heading', { name: 'Universidad de Ejemplo' })).toBeVisible()
  expect(
    await left.evaluate(() => Object.keys(sessionStorage).filter((key) => key.startsWith('kaduforms'))),
  ).toEqual([])
})

test('who has sent something downloads all of it, in the language in which it reads the page', async ({
  page,
  browser,
}) => {
  const { slug, title } = await openSettings(page)
  await askForAccount(page)
  const other = await openAsMarcos(browser, slug)
  await other.getByLabel('Aula').fill('La del fondo')
  await send(other)
  await expect(other.locator('.receipt__number')).toBeVisible()
  await other.goto('/sent')
  const menu = other.locator('summary').filter({ hasText: 'Descargar' })
  await menu.press('Enter')
  await expect(other.getByText('Todo lo que has enviado con tu cuenta.')).toBeVisible()
  await expectAccessible(other)
  const waiting = other.waitForEvent('download')
  await other.getByRole('link', { name: 'Hoja de cálculo' }).press('Enter')
  expect((await waiting).suggestedFilename()).toBe('mis-envios.xlsx')
  await expect(other.getByText('Todo lo que has enviado con tu cuenta.')).toBeHidden()

  await other.getByRole('link', { name: 'Galego' }).click()
  await menu.click()
  const data = other.waitForEvent('download')
  await other.getByRole('link', { name: 'Datos para programas' }).click()
  const file = await data
  expect(file.suggestedFilename()).toBe('os-meus-envios.json')
  const { submissions } = JSON.parse(await readFile(await file.path(), 'utf8'))
  expect(submissions).toContainEqual(
    expect.objectContaining({
      answers: { room: 'La del fondo' },
      form: expect.objectContaining({ title }),
    }),
  )
})
