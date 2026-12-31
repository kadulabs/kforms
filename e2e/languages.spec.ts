import { readFile } from 'node:fs/promises'
import { type Browser, expect, type Page, test } from '@playwright/test'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { emailTo } from './mailbox.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, choose, openAsMarcos, openSettings } from './settings.ts'
import { openAs } from './sign-in.ts'

const example = '/ciencia-calle'
const title = (page: Page) => page.getByRole('heading', { level: 1 })
const languages = (page: Page) => page.getByRole('navigation', { name: /^(Idioma|Language)$/ })
const languageOf = (page: Page) => page.locator('html').getAttribute('lang')

/** Somebody that has its browser in another language. */
const openIn = async (browser: Browser, locale: string, address: string) => {
  const page = await (await browser.newContext({ locale })).newPage()
  await page.goto(address)
  return page
}

test('a form is read in the language of the browser, and in the one that is chosen', async ({ browser }) => {
  const page = await openIn(browser, 'en-US', example)
  await expect(title(page)).toHaveText('Street Science Days')
  expect(await languageOf(page)).toBe('en')
  await expect(page).toHaveTitle(/^Your visit · Street Science Days/)
  await expect(languages(page).getByRole('link')).toHaveText(['Castellano', 'Català', 'English'])
  await expect(languages(page).getByRole('link', { name: 'English' })).toHaveAttribute('aria-current', 'true')
  await expectAccessible(page)

  // What is written stays, and also what is wrong.
  await page.getByLabel(/^Full name/).fill('Ada')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('There are 2 answers to correct')).toBeVisible()
  await languages(page).getByRole('link', { name: 'Català' }).click()
  await expect(title(page)).toHaveText('Jornades de ciència al carrer')
  expect(await languageOf(page)).toBe('ca')
  await expect(page.getByLabel(/^Nom i cognoms/)).toHaveValue('Ada')
  await expect(page.getByText('Hi ha 2 respostes per corregir')).toBeVisible()
  await expectAccessible(page)

  // It is for the other times, and for the other forms that have it.
  await page.reload()
  await expect(title(page)).toHaveText('Jornades de ciència al carrer')
  await expect(page.getByLabel(/^Nom i cognoms/)).toHaveValue('Ada')
  await page.goto('/encuesta-comedor')
  await expect(page.getByRole('button', { name: 'Enviar' })).toBeVisible()
  await expect(languages(page)).toHaveCount(0)
  expect(await languageOf(page)).toBe('es')
})

test('a link says in which one, and then its address is the usual one', async ({ page }) => {
  await page.goto(`${example}?lang=en`)
  await expect(title(page)).toHaveText('Street Science Days')
  await expect(page).toHaveURL(example)
  // With the keyboard, as any link.
  await languages(page).getByRole('link', { name: 'Castellano' }).focus()
  await page.keyboard.press('Enter')
  await expect(title(page)).toHaveText('Jornadas de ciencia en la calle')
  await expect(page).toHaveURL(example)
})

const translations = {
  en: {
    offered: true,
    texts: {
      title: { text: 'A visit to the lab' },
      'when.label': { text: 'When?' },
      'cost.label': { text: 'What can you pay?' },
    },
  },
  fr: { texts: { title: { text: 'Une visite au laboratoire' } } },
}

test('what is answered in English is said to who receives it', async ({ page, browser }) => {
  test.skip(test.info().project.name === 'phone', 'It is the same')
  const form: Form = { ...newForm(aTitle()), translations }
  form.pages[0]!.blocks[0]!.questions = [
    { type: 'date', id: 'when', label: '¿Cuándo?' },
    { type: 'number', id: 'cost', label: '¿Cuánto puedes pagar?', decimals: 2 },
    { type: 'text', id: 'more', label: 'Algo más' },
  ]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const versions = `/api/manage/forms/${slug}/versions`
  await page.request.post(versions, { data: { revision: 1 }, headers: origin(page) })
  // Somebody that reads neither of the two: it is as it was written.
  const german = await openIn(browser, 'de-DE', `/${slug}`)
  await expect(title(german)).toHaveText(form.title)
  await expect(languages(german).getByRole('link')).toHaveText(['Castellano', 'English'])
  await german.getByLabel('¿Cuánto puedes pagar?').fill('1.234,5')
  await german.getByRole('button', { name: 'Enviar' }).click()
  await expect(german.getByRole('heading', { name: 'Hemos recibido tu respuesta' })).toBeVisible()

  const english = await openIn(browser, 'en-GB', `/${slug}`)
  await expect(title(english)).toHaveText('A visit to the lab')
  await expect(english.getByText('Some of the text has not been translated.')).toBeVisible()
  // Who listens to it hears each one with its voice.
  await expect(english.getByText('Algo más')).toHaveAttribute('lang', 'es')
  await expect(english.getByText('When?')).not.toHaveAttribute('lang')
  await expectAccessible(english)
  await english.getByLabel('When?').fill('2027-03-15')
  await english.getByLabel('What can you pay?').fill('1,234.5')
  await english.getByRole('button', { name: 'Send' }).click()
  await expect(english.getByRole('heading', { name: 'We have received your answers' })).toBeVisible()
  await expectAccessible(english)
  const number = (await english.locator('.receipt__number').textContent())!

  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('columnheader', { name: 'Idioma' })).toBeVisible()
  const row = page.getByRole('row').filter({ hasText: number })
  await expect(row).toContainText('inglés')
  await expect(row).toContainText('1234,5')
  await expect(page.getByRole('row').filter({ hasText: 'castellano' })).toContainText('1234,5')
  await expectAccessible(page)
  await page.getByText('Descargar').click()
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: /^Texto separado por comas/ }).click()
  expect(await readFile(await (await download).path(), 'utf8')).toMatch(/Idioma[\s\S]*inglés/)
  await page.keyboard.press('Escape')
  await row.getByRole('link').first().click()
  await expect(page.getByText('Respondida en inglés')).toBeVisible()
  await expect(page.getByText('¿Cuánto puedes pagar?')).toBeVisible()
})

test('its copy, and what it reads and changes another day, are in the same language', async ({
  page,
  browser,
}) => {
  const booking = aTitle().replace('Prueba', 'Booking')
  const texts = { title: { text: booking }, 'room.label': { text: 'Room' } }
  const { slug } = await openSettings(page, { translations: { en: { offered: true, texts } } })
  await askForAccount(page)
  await choose(page, 'Enviar una copia por correo')
  await choose(page, 'Se puede cambiar lo enviado')
  const other = await openAsMarcos(browser, slug)
  await languages(other).getByRole('link', { name: 'English' }).click()
  await other.getByLabel('Room').fill('The one at the end')
  await other.getByRole('button', { name: 'Send' }).click()
  await expect(other.getByRole('heading', { name: 'We have received your answers' })).toBeVisible()
  const number = (await other.locator('.receipt__number').textContent())!
  const { Subject, Text } = await emailTo('marcos@example.org', booking)
  expect(Subject).toBe(`Your answers to “${booking}”`)
  expect(Text).toContain('Hello, Marcos')
  expect(Text).toContain(number)

  await other.goto(`/sent/${number}`)
  await expect(title(other)).toHaveText(booking)
  await expect(other.getByRole('main')).toHaveAttribute('lang', 'en')
  await expectAccessible(other)
  await other.getByRole('link', { name: 'Change' }).click()
  await expect(other.getByLabel('Room')).toHaveValue('The one at the end')
})

test('the messages of its owner are in the languages of the form', async ({ page, browser }) => {
  const both = {
    en: { offered: true, texts: { 'room.label': { text: 'Room' } } },
    ca: { offered: true, texts: { 'room.label': { text: 'Aula' } } },
  }
  const { slug } = await openSettings(page, { translations: both })
  const field = (name: string) => page.getByRole('textbox', { name, exact: true })
  // Without a message there is nothing to translate.
  await expect(field('Mensaje al terminar: En inglés')).toHaveCount(0)
  await field('Mensaje al terminar').fill('Trae tu carné.')
  await field('Mensaje al terminar').press('Tab')
  await field('Mensaje al terminar: En inglés').fill('Bring your card.')
  await field('Mensaje para cuando esté cerrado').fill('Hasta septiembre.')
  await field('Mensaje para cuando esté cerrado').press('Tab')
  await field('Mensaje para cuando esté cerrado: En inglés').fill('See you in September.')
  await field('Mensaje para cuando esté cerrado: En inglés').press('Tab')
  await expect(page.getByRole('region', { name: 'Cuándo' }).getByText('Guardado')).toBeVisible()
  await expectAccessible(page)
  await page.reload()
  await expect(field('Mensaje al terminar: En inglés')).toHaveValue('Bring your card.')
  await expect(field('Mensaje al terminar: En catalán')).toHaveValue('')

  const english = await openIn(browser, 'en-GB', `/${slug}`)
  await english.getByRole('button', { name: 'Send' }).click()
  await expect(english.getByText('Bring your card.')).toBeVisible()
  const catalan = await openIn(browser, 'ca-ES', `/${slug}`)
  await catalan.getByRole('button', { name: 'Envia' }).click()
  // Who listens to it hears it with the voice of its language.
  const message = catalan.locator('.receipt__message')
  await expect(message).toHaveText('Trae tu carné.')
  await expect(message).toHaveAttribute('lang', 'es')
  await expectAccessible(catalan)

  await page.getByRole('button', { name: 'Dejar de recibir respuestas' }).click()
  await expect(page.getByText('Quien entre verá que ya no se puede responder.')).toBeVisible()
  await english.goto(`/${slug}`)
  await expect(english.getByText('See you in September.')).toBeVisible()
  await expectAccessible(english)
})

test('a language that is written from the right', async ({ page }) => {
  const texts = { title: { text: 'حجز قاعة' }, 'room.label': { text: 'القاعة' } }
  const { slug, title: original } = await openSettings(page, {
    translations: { ar: { offered: true, texts } },
  })
  await page.goto(`/manage/${slug}/preview/form`)
  // Who tries it begins with it as it was written.
  await expect(title(page)).toHaveText(original)
  await languages(page).getByRole('link', { name: 'العربية' }).click()
  await expect(title(page)).toHaveText('حجز قاعة')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  // The buttons are not in Arabic.
  await expect(page.getByRole('button', { name: 'Enviar' })).toBeVisible()
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(await wide()).toBeLessThanOrEqual(0)
  await expectAccessible(page)
  await page.goto('/')
  await expect(page.locator('html')).not.toHaveAttribute('dir')
})
