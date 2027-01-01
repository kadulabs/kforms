import { expect, type Page, test } from '@playwright/test'
import { newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { askForAccount, openSettings } from './settings.ts'
import { openAs } from './sign-in.ts'
import { library, publish } from './survey.ts'

const sheet = (page: Page) => page.getByRole('main')

/** How many times it has been asked to print, that a browser without a window does not do. */
async function countPrints(page: Page) {
  let total = 0
  await page.exposeFunction('printed', () => (total += 1))
  await page.addInitScript(() => {
    globalThis.print = () => void (globalThis as unknown as { printed: () => void }).printed()
  })
  return () => total
}

test('a form is printed blank, and it says what a screen would do by itself', async ({ page, context }) => {
  await openAs(page, 'ines', '/manage/visita-observatorio/share')
  const part = page.getByRole('region', { name: 'En papel', exact: true })
  await expect(part).toContainText('después copias tú sus respuestas en el formulario.')
  const [paper] = await Promise.all([
    context.waitForEvent('page'),
    part.getByRole('link', { name: 'Imprimir en blanco (en otra pestaña)' }).click(),
  ])
  await expect(paper.getByRole('heading', { level: 1 })).toHaveText('Visita al observatorio')
  // It is the name of the file, if it is kept as a PDF.
  await expect(paper).toHaveTitle('Visita al observatorio')
  await expect(sheet(paper).getByText('Hay que contestarla')).toBeVisible()
  for (const sentence of [
    'Responde esta parte sólo si en la 3 has marcado «Sí».',
    'Responde sólo si en la 6 has marcado «En el autobús del grupo» o «Por mi cuenta».',
    'Si en la 6 has marcado «Por mi cuenta», pasa a la 12.',
    'Si en la 6 has marcado «No voy a asistir», has terminado: no hace falta que sigas.',
    'Pasa a la 14.',
    'Responde esta parte sólo si en la 8 has marcado «Sí». Si no, pasa a la 16.',
  ])
    await expect(sheet(paper).getByText(sentence, { exact: true })).toBeVisible()
  await expect(sheet(paper).getByRole('heading', { name: '12 ¿Cómo llegas?' })).toBeVisible()
  await expectAccessible(paper)
  // With its words at the foot of each sheet.
  const foot = await paper.evaluate(() =>
    ['--sheet-foot', '--sheet-number'].map((name) => document.documentElement.style.getPropertyValue(name)),
  )
  expect(foot[0]).toContain('Visita al observatorio')
  expect(foot[1]).toBe('"Hoja " counter(page) " de " counter(pages) ""')
  await paper.getByRole('link', { name: 'Volver a «Compartir»' }).click()
  await expect(part).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.style.length)).toBe(0)
})

test('it is printed in each one of its languages', async ({ page }) => {
  const prints = await countPrints(page)
  await openAs(page, 'ines', '/manage/ciencia-calle/share/paper')
  await expect(sheet(page).getByText('Un número del 1 al 10.')).toBeVisible()
  await page.getByRole('combobox', { name: 'Idioma' }).selectOption('English')
  await expect(sheet(page)).toHaveAttribute('lang', 'en')
  await expect(sheet(page).getByRole('heading', { level: 1 })).toHaveText('Street Science Days')
  await expect(sheet(page).getByText('A number from 1 to 10.')).toBeVisible()
  await expect(sheet(page).getByText('Mark no more than 3.')).toBeVisible()
  await expectAccessible(page)
  await page.reload()
  await expect(sheet(page)).toHaveAttribute('lang', 'en')
  await page.getByRole('button', { name: 'Imprimir' }).click()
  await expect.poll(prints).toBe(1)
})

test('there is room for each kind of answer', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, library(), [])
  await page.goto(`/manage/${slug}/share/paper`)
  const ask = (name: string) => sheet(page).locator('.ask').filter({ hasText: name })
  await expect(ask('¿Qué haces en la universidad?').getByRole('listitem')).toHaveText([
    'Estudio un grado',
    'Estudio un máster',
    'Doy clase o investigo',
    'Otro:',
  ])
  await expect(ask('¿Qué estudias?').getByRole('listitem')).toHaveCount(16)
  await expect(ask('¿Cuándo fuiste')).toContainText('díamesaño')
  await expect(ask('¿Cómo la valoras?').getByRole('listitem')).toHaveCount(5)
  await expect(ask('¿Cómo la valoras?')).toContainText('Muy malaMuy buena')
  await expect(ask('¿La recomendarías?').getByRole('listitem')).toHaveCount(11)
  await expect(ask('¿Hasta qué punto').getByRole('row')).toHaveCount(3)
  await expect(ask('¿Qué mejorarías primero?')).toContainText(
    'Escribe un 1 en la primera, un 2 en la segunda, y así hasta el 3.',
  )
  await expect(sheet(page).getByText('Hay que contestarla')).toHaveCount(0)
  await expectAccessible(page)
})

test('nothing is printed until it is published', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const draft = await createForm(page, newForm(aTitle()))
  await page.goto(`/manage/${draft}/share/paper`)
  await expect(page).toHaveURL(new RegExp(`/manage/${draft}/share$`))
  await expect(page.getByText('Publícalo antes de compartirlo')).toBeVisible()
})

test('with the account, nobody can copy the answers of another person', async ({ page }) => {
  const { slug } = await openSettings(page)
  await askForAccount(page)
  await expect(page.getByRole('region', { name: 'Quién' }).getByText('Guardado')).toBeVisible()
  await page.goto(`/manage/${slug}/share`)
  await expect(page.getByRole('region', { name: 'En papel', exact: true })).toContainText(
    'no puedes copiar aquí sus respuestas en su nombre',
  )
})
