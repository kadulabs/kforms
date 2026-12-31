import { readFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, newPage, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, heading, openAsMarcos, openSettings, send } from './settings.ts'
import { openAs, writeAccount } from './sign-in.ts'

const region = (page: Page, name: string) => page.getByRole('region', { name })
const next = (page: Page) => page.getByRole('button', { name: 'Siguiente' }).click()

/** Its first page has nothing that somebody would leave answered. */
function aVisit(): Form {
  const form = newForm(aTitle())
  form.pages[0]!.title = 'Quién viene'
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'name', label: 'Nombre' }]
  form.pages.push({
    ...newPage(),
    id: 'visit',
    title: 'La visita',
    blocks: [
      {
        id: 'where',
        questions: [
          {
            id: 'desk',
            type: 'choice',
            label: 'Mostrador',
            options: [
              { id: 'north', label: 'Norte' },
              { id: 'south', label: 'Sur' },
            ],
          },
          { ...newQuestion('number'), id: 'people', label: 'Personas' },
        ],
      },
    ],
  })
  return form
}

/** The page to share a form of Inés, that receives submissions. */
async function openShare(page: Page, form = aVisit()) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const address = `/api/manage/forms/${slug}/versions`
  const published = await page.request.post(address, { data: { revision: 1 }, headers: origin(page) })
  expect(published.status()).toBe(201)
  await page.goto(`/manage/${slug}/share`)
  await expect(region(page, 'Dirección y código QR')).toBeVisible()
  return { slug, title: form.title, base: new URL(page.url()).origin }
}

async function openAsAnyone(page: Page, address: string) {
  const other = await (await page.context().browser()!.newContext()).newPage()
  await other.goto(address)
  return other
}

const webs: Server[] = []
test.afterEach(() => {
  for (const web of webs.splice(0)) web.close()
})

/**
 * A page of another web, with what the application says that has to be written in it. It has its own server, because the
 * browser does not let a page that comes from nowhere open one of this machine.
 */
async function openInAnotherWeb(page: Page, code: string) {
  const web = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html; charset=utf-8')
    response.end(`<!doctype html><html lang="es"><title>Otra web</title><h1>Otra web</h1>${code}</html>`)
  })
  webs.push(web)
  await new Promise<void>((resolve) => {
    web.listen(0, 'localhost', resolve)
  })
  const other = await (await page.context().browser()!.newContext()).newPage()
  // For the browser, another name of this machine is another web.
  const address = `http://localhost:${(web.address() as AddressInfo).port}/`
  await other.goto(address)
  return { other, address, frame: other.frameLocator('iframe') }
}

test('a form is shared with its address, a short one and a code', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const { slug, title, base } = await openShare(page)
  await expect(page.getByRole('link', { name: 'Compartir', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(page.getByText('Puede responder cualquiera que tenga la dirección')).toBeVisible()
  await expectAccessible(page)

  const address = region(page, 'Dirección y código QR')
  await expect(address.getByLabel('Dirección', { exact: true })).toHaveValue(`${base}/${slug}`)
  await address.getByRole('button', { name: 'Copiar' }).click()
  await expect(address.getByRole('button', { name: 'Copiada' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${base}/${slug}`)

  await address.getByRole('button', { name: 'Crear una dirección corta' }).click()
  const short = address.getByLabel('Dirección corta')
  await expect(short).toBeFocused()
  await expect(short).toHaveValue(new RegExp(`^${base}/[2-9b-z]{5}$`))
  const value = await short.inputValue()
  await page.reload()
  await expect(short).toHaveValue(value)
  const other = await openAsAnyone(page, value)
  await expect(other.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(other).toHaveURL(`${base}/${slug}`)

  await expect(address.getByRole('img')).toHaveAccessibleName(`Código QR de ${new URL(base).host}/${slug}`)
  for (const kind of ['PNG', 'SVG']) {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      address.getByRole('button', { name: `${kind} del código QR` }).click(),
    ])
    expect(file.suggestedFilename()).toBe(`${slug}.${kind.toLowerCase()}`)
    const content = await readFile(await file.path())
    if (kind === 'SVG') expect(content.toString()).toMatch(/^<svg xmlns="[^"]+" width="100mm"/)
    // How wide it is goes in its first bytes. It is enough to print it as big as a hand.
    else expect(content.readUInt32BE(16)).toBeGreaterThanOrEqual(1200)
  }
})

test('a form that nobody can see yet is not shared', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, aVisit())
  await page.goto(`/manage/${slug}/share`)
  await expect(page.getByText('Publícalo antes de compartirlo')).toBeVisible()
  await expect(page.getByLabel('Dirección')).toHaveCount(0)
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Elegir cuándo se abre' }).click()
  await expect(page).toHaveURL(new RegExp(`/manage/${slug}/settings$`))
})

test('who opens a link finds some answers already given', async ({ page }) => {
  const { slug, base } = await openShare(page)
  const part = region(page, 'Enlace con respuestas ya puestas')
  const add = async (question: string) => {
    await part.getByRole('combobox', { name: /^(Pregunta que|Otra pregunta)/ }).selectOption(question)
    await part.getByRole('button', { name: 'Añadir' }).click()
  }
  await add('Mostrador')
  await expect(part.getByRole('radio', { name: 'Norte' })).toBeFocused()
  await expect(part.getByLabel('Enlace', { exact: true })).toHaveCount(0)
  await part.getByRole('radio', { name: 'Norte' }).check({ force: true })
  await add('Personas')
  await part.getByRole('textbox', { name: 'Personas' }).fill('25')
  await expect(part.getByLabel('Enlace', { exact: true })).toHaveValue(`${base}/${slug}#desk=north&people=25`)
  await expectAccessible(page)
  await part.getByText('Su QR').click()
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    part.getByRole('button', { name: /^SVG/ }).click(),
  ])
  expect(file.suggestedFilename()).toBe(`${slug}-norte-25.svg`)
  await part.getByRole('button', { name: 'Quitar «Mostrador»' }).click()
  const link = part.getByLabel('Enlace', { exact: true })
  await expect(link).toHaveValue(`${base}/${slug}#people=25`)

  // One of its questions is no longer there.
  const both = `${base}/${slug}#desk=north&people=25&gone=1`
  const other = await openAsAnyone(page, both)
  await other.getByLabel('Nombre').fill('Ada')
  await expect(other.getByText('en el enlace')).toHaveCount(0)
  await next(other)
  await expect(other.getByText('2 respuestas de esta página venían ya puestas en el enlace')).toBeVisible()
  await expect(other.getByRole('radio', { name: 'Norte' })).toBeChecked()
  await expect(other.getByLabel('Personas')).toHaveValue('25')
  await expectAccessible(other)
  await other.getByLabel('Personas').fill('30')
  // The link is still there, and it does not come over what has been written.
  await other.goto(both)
  await next(other)
  await expect(other.getByLabel('Personas')).toHaveValue('30')
  // Another link is another answer to the same question, and the rest is kept. Also if only that is changed in the address.
  await other.goBack()
  await expect(other.getByLabel('Nombre')).toHaveValue('Ada')
  await other.goto(`${base}/${slug}#desk=south`)
  await next(other)
  await expect(other.getByRole('radio', { name: 'Sur' })).toBeChecked()
  await expect(other.getByLabel('Personas')).toHaveValue('30')
  await next(other)
  await send(other)
  await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')
})

test('what comes in the link is still there after signing in', async ({ page, browser }) => {
  const { slug } = await openSettings(page)
  await askForAccount(page)
  await page.getByLabel('Tiempo máximo para responder, en minutos').fill('30')
  await expect(page.getByRole('region', { name: 'Cuándo' }).getByText('Guardado')).toBeVisible()
  await page.goto(`/manage/${slug}/share`)
  await expect(page.getByText('Puede responder cualquiera que entre con su cuenta')).toBeVisible()
  await expect(page.getByText('eso no se puede hacer dentro de otra web')).toBeVisible()
  await expectAccessible(page)

  const other = await openAsMarcos(browser, `${slug}#room=${encodeURIComponent('Aula 3.1')}`)
  await other.getByRole('button', { name: 'Empezar' }).click()
  await expect(other.getByLabel('Aula')).toHaveValue('Aula 3.1')
  await expect(other.getByText('Una respuesta de esta página venía ya puesta en el enlace')).toBeVisible()
  await send(other)
  await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')
})

test('a form is answered inside another web', async ({ page }) => {
  const { slug, title } = await openShare(page)
  const part = region(page, 'Dentro de otra web')
  await part.getByText('Cómo queda').click()
  await expect(
    page.frameLocator(`iframe[title="${title}, dentro de otra web"]`).getByText('Nombre'),
  ).toBeVisible()
  await expectAccessible(page)

  const code = await part.getByLabel('Código').inputValue()
  const { other, address, frame } = await openInAnotherWeb(page, code)
  await expect(frame.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(frame.getByText('Lo que respondas lo recibe')).toBeVisible()
  await expect(frame.getByRole('link', { name: 'Abrir en otra pestaña' })).toHaveAttribute('href', `/${slug}`)
  await expect(frame.getByRole('link', { name: 'Entrar' })).toHaveCount(0)
  await frame.getByLabel('Nombre').fill('Ada')
  await frame.getByRole('button', { name: 'Siguiente' }).click()
  await frame.getByRole('radio', { name: 'Sur' }).check({ force: true })
  await frame.getByRole('button', { name: 'Siguiente' }).click()
  await frame.getByRole('button', { name: 'Enviar' }).click()
  await expect(frame.getByRole('heading', { name: 'Hemos recibido tu respuesta' })).toBeVisible()
  await expect(other).toHaveURL(address)

  // On its own, as what is inside a frame is checked.
  await other.goto(new URL(`/embed/${slug}`, page.url()).href)
  await expect(other.getByLabel('Nombre')).toBeVisible()
  await expectAccessible(other)
  await other.goto(new URL('/embed/nothing-here', page.url()).href)
  await expect(other.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(other.getByRole('link')).toHaveCount(0)
  await expectAccessible(other)
})

test('nobody signs in inside another web', async ({ page }) => {
  const { slug, title } = await openSettings(page)
  await askForAccount(page)
  await expect(page.getByRole('region', { name: 'Quién' }).getByText('Guardado')).toBeVisible()
  await page.goto(`/manage/${slug}/share`)
  const code = await region(page, 'Dentro de otra web').getByLabel('Código').inputValue()
  const { other, frame } = await openInAnotherWeb(page, code)
  await expect(frame.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(frame.getByLabel('Aula')).toHaveCount(0)
  const [opened] = await Promise.all([
    other.waitForEvent('popup'),
    frame.getByRole('link', { name: 'Abrir el formulario' }).click(),
  ])
  await opened.getByRole('main').getByRole('link', { name: 'Entrar' }).click()
  await writeAccount(opened, 'marcos')
  await expect(opened.getByLabel('Aula')).toBeVisible()

  await other.goto(new URL(`/embed/${slug}`, page.url()).href)
  await expect(other.getByText('Se responde con tu cuenta')).toBeVisible()
  await expectAccessible(other)
})

test('only the pages that are made for it go inside another web', async ({ page }) => {
  const { base } = await openShare(page)
  const { other } = await openInAnotherWeb(page, `<iframe src="${base}/manage" title="Dentro"></iframe>`)
  await expect(other.getByRole('heading', { name: 'Otra web' })).toBeVisible()
  await expect(other.frameLocator('iframe').getByRole('heading', { name: 'Mis formularios' })).toHaveCount(0)
  expect(other.frames()[1]!.url()).not.toBe(`${base}/manage`)
})
