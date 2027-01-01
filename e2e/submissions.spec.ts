import { readFile } from 'node:fs/promises'
import { type APIRequestContext, expect, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'
import { openAs } from './sign-in.ts'

/** A word that no other test writes: they all use the same server. */
const aWord = () => `w${crypto.randomUUID().slice(0, 8)}`

/** Send the survey several times, one after another. It returns the numbers. */
async function sendSurveys(request: APIRequestContext, ideas: string[]): Promise<string[]> {
  const numbers: string[] = []
  for (const idea of ideas) {
    const data = { version: 1, key: crypto.randomUUID(), answers: { 'how-often': { option: 'never' }, idea } }
    const response = await request.post('/api/forms/encuesta-comedor/submissions', { data })
    expect(response.status()).toBe(201)
    numbers.push((await response.json()).number)
  }
  return numbers
}

test('what somebody has sent is found, opened and downloaded', async ({ page, request }) => {
  const word = aWord()
  const [first, second, third] = await sendSurveys(request, [`${word} café`, `${word} té`, `${word} agua`])
  await openAs(page, 'ines', '/manage')
  await page.getByRole('link', { name: 'Ver respuestas de Encuesta sobre el comedor' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Encuesta sobre el comedor')

  await page.getByRole('searchbox').fill(word.toUpperCase())
  const count = page.getByRole('heading', { level: 2 })
  await expect(count).toHaveText(/^3 de \d+ respuestas$/)
  const rows = page.getByRole('table').getByRole('row')
  await expect(rows).toHaveCount(4)
  await expect(rows.nth(1)).toContainText(`${word} agua`)
  await expectAccessible(page)

  // To open one, and to go to the ones next to it.
  await page.getByRole('link', { name: second! }).click()
  await expect(count).toHaveText(second!)
  await expect(page.getByText('2 de 3')).toBeVisible()
  await expect(page.getByText(`${word} té`)).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Siguiente' }).click()
  await expect(count).toHaveText(first!)
  await expect(page.getByRole('button', { name: 'Siguiente' })).toBeDisabled()

  // The table goes on from there.
  await page.getByRole('link', { name: 'Volver a la búsqueda' }).click()
  await expect(page.getByRole('link', { name: first! })).toBeFocused()
  await expect(page.getByRole('searchbox')).toHaveValue(word.toUpperCase())

  await page.getByText('Descargar').click()
  await expect(page.getByText('Las 3 encontradas.')).toBeVisible()
  // Not what is under it: nobody can press it until the menu is closed.
  await expectAccessible(page, '.menu')
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Texto separado por comas' }).click(),
  ])
  expect(file.suggestedFilename()).toBe('encuesta-comedor.csv')
  const lines = (await readFile(await file.path(), 'utf8')).trim().split('\r\n')
  expect(lines.map((line) => line.slice(0, 9)).slice(1)).toEqual([third, second, first])
  await expect(page.getByText('Las 3 encontradas.')).toBeHidden()
})

test('how long somebody has taken, since the form was opened', async ({ page, browser }) => {
  const person = await (await browser.newContext({ locale: 'es-ES' })).newPage()
  await person.clock.install()
  await person.goto('/encuesta-comedor')
  await person.getByRole('radio', { name: 'Uno o dos' }).check()
  await person.clock.fastForward('04:10')
  // It is left, and it goes on another time.
  await person.reload()
  await person.clock.fastForward('02:00')
  await person.getByRole('button', { name: 'Enviar' }).click()
  const number = (await person.locator('.receipt__number').textContent())!
  await openAs(page, 'ines', `/manage/encuesta-comedor/submissions/${number}`)
  await expect(page.getByText(/ · Tardó 6 min$/)).toBeVisible()
  await person.context().close()
})

test('by the title of a column, and in a narrow window with a list', async ({ page, request, isMobile }) => {
  const word = aWord()
  await sendSurveys(request, [`${word} b`, `${word} a`, `${word} c`])
  await openAs(page, 'ines', `/manage/encuesta-comedor?search=${word}`)
  const letters = async () =>
    (await page.getByRole('cell', { name: word }).allTextContents()).map((text) => text.at(-1)).join('')
  await expect.poll(letters).toBe('cab')
  const column = page.getByRole('columnheader', { name: '¿Alguna idea?' })
  if (isMobile) await page.getByLabel('Ordenar').selectOption({ label: 'Por «¿Alguna idea?»' })
  else await column.getByRole('button').click()
  await expect.poll(letters).toBe('abc')
  await expect(column).toHaveAttribute('aria-sort', 'ascending')
  if (isMobile) await page.getByLabel('Ordenar').selectOption({ label: 'Por «¿Alguna idea?», al revés' })
  else await column.getByRole('button').click()
  await expect.poll(letters).toBe('cba')
  // It is in the address.
  await page.reload()
  await expect.poll(letters).toBe('cba')
})

test('without submissions, or without what is searched, the page says it', async ({ page, request }) => {
  await sendSurveys(request, ['one'])
  // The other tests send something to all the forms.
  const none = { columns: [], hidden: [], submissions: [], total: 0, found: 0, page: 1, pageSize: 50 }
  await page.route('**/api/manage/forms/carrera-popular/submissions', (route) =>
    route.fulfill({ json: none }),
  )
  await openAs(page, 'ines', '/manage/carrera-popular')
  await expect(page.getByRole('heading', { name: 'Todavía no ha llegado ninguna respuesta' })).toBeVisible()
  await expect(page.getByLabel('Dirección del formulario')).toHaveValue(/\/carrera-popular$/)
  await expectAccessible(page)

  await page.goto('/manage/encuesta-comedor?search=nobody+wrote+this')
  await expect(
    page.getByRole('heading', { name: 'Ninguna respuesta contiene «nobody wrote this»' }),
  ).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Quitar la búsqueda' }).click()
  await expect(page.getByRole('table')).toBeVisible()
  await expect(page.getByRole('searchbox')).toHaveValue('')
})

test('what is not of who opens it is not seen', async ({ page, request }) => {
  const [number] = await sendSurveys(request, ['private'])
  await openAs(page, 'marcos', `/manage/encuesta-comedor/submissions/${number}`)
  await expect(page.getByRole('heading', { name: 'No puedes ver esta página' })).toBeVisible()
  await expect(page.getByText('marcos@example.org')).toBeVisible()
  await expect(page.getByText('private')).toHaveCount(0)
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Ir a mis formularios' }).click()
  await expect(page).toHaveURL('/manage')
})

test('a number that is not well written', async ({ page }) => {
  await openAs(page, 'ines', '/manage/encuesta-comedor/submissions/0000-0000')
  await expect(page.getByRole('heading', { name: 'Esa respuesta no existe' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Ver todas las respuestas' }).click()
  await expect(page).toHaveURL('/manage/encuesta-comedor')
})
