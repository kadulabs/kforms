import { expect, type Page, test } from '@playwright/test'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

// The unit downloads the spreadsheet, writes in its columns as they would at home, and brings it back.

const asking = (): Form => {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [{ id: 'asked', type: 'number', label: 'Importe', unit: '€' }]
  return form
}
const grants = (): Form => {
  return {
    ...asking(),
    team: {
      id: 'team',
      title: '',
      blocks: [
        {
          id: 'inside',
          questions: [
            { id: 'file', type: 'text', label: 'Expediente' },
            { id: 'given', type: 'number', label: 'Concedido', unit: '€', max: 500, told: true },
            { id: 'day', type: 'date', label: 'Día del pago' },
            {
              id: 'left',
              type: 'number',
              label: 'Sin conceder',
              unit: '€',
              calculation: { formula: '{asked} - {given}' },
            },
          ],
        },
      ],
    },
  }
}

/** A form of Inés with three submissions, and their numbers from the first one. */
async function receive(page: Page, form = grants()) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const headers = origin(page)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers,
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  const numbers: string[] = []
  for (const asked of [300, 450, 120]) {
    const sent = await page.request.post(`/api/forms/${slug}/submissions`, {
      headers: { ...headers, 'x-forwarded-for': '198.51.191.1' },
      data: { version: 1, key: randomUUID(), answers: { asked }, isAnonymous: false },
    })
    expect(sent.status()).toBe(201)
    numbers.push(((await sent.json()) as { number: string }).number)
  }
  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('table')).toBeVisible()
  return { slug, numbers }
}

const sheet = 'xl/worksheets/sheet1.xml'
const cellOf = (place: string, value: string | number) =>
  typeof value === 'number'
    ? `<c r="${place}"><v>${value}</v></c>`
    : `<c r="${place}" t="inlineStr"><is><t>${value}</t></is></c>`

/** The same file, with something written in the row of some submissions. */
function writeIn(file: Uint8Array, written: Record<string, Record<string, string | number>>): Buffer {
  const parts = unzipSync(file)
  const letters = new Map<string, string>()
  const xml = strFromU8(parts[sheet]!).replaceAll(/<row .*?<\/row>/gs, (row) => {
    const line = /r="(\d+)"/.exec(row)![1]!
    const cells = new Map(
      [...row.matchAll(/<c r="([A-Z]+)\d+".*?<\/c>/gs)].map(([cell, letter]) => [letter!, cell]),
    )
    const textIn = (letter: string) => /<t[^>]*>(.*?)<\/t>/s.exec(cells.get(letter) ?? '')?.[1] ?? ''
    if (line === '1') for (const letter of cells.keys()) letters.set(textIn(letter), letter)
    for (const [heading, value] of Object.entries(written[textIn('A')] ?? {})) {
      const letter = letters.get(heading)!
      cells.set(letter, cellOf(`${letter}${line}`, value))
    }
    const inOrder = [...cells].toSorted(([one], [other]) => one.localeCompare(other))
    return `<row r="${line}">${inOrder.map(([, cell]) => cell).join('')}</row>`
  })
  return Buffer.from(zipSync({ ...parts, [sheet]: strToU8(xml) }))
}

const download = async (page: Page) => {
  const coming = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Descargar la hoja' }).click()
  return readFile(await (await coming).path())
}
const upload = (page: Page, buffer: Buffer) =>
  page.getByLabel(/^Elegir/).setInputFiles({
    name: 'ayudas.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer,
  })
const result = (page: Page) => page.getByRole('region', { name: /^(Van? a cambiar|No hay nada|Hay)/ })
const openPage = async (page: Page) => {
  await page.locator('summary').filter({ hasText: 'Descargar' }).click()
  await page.getByRole('link', { name: 'Rellenar desde una hoja de cálculo' }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Rellenar desde una hoja de cálculo')
}

test('what is written in the spreadsheet is seen first, and then kept', async ({ page }) => {
  const { slug, numbers } = await receive(page)
  await openPage(page)
  await expectAccessible(page, 'main')
  const file = await download(page)
  await upload(
    page,
    writeIn(file, {
      [numbers[0]!]: { Expediente: '2027/014', 'Concedido (€)': 250, 'Día del pago': '15/03/2027' },
      [numbers[1]!]: { 'Concedido (€)': 450 },
    }),
  )
  await expect(result(page).getByRole('heading')).toBeFocused()
  await expect(result(page).getByRole('heading')).toHaveText('Van a cambiar 2 respuestas')
  await expect(result(page).getByRole('listitem').filter({ hasText: numbers[0]! })).toContainText('2027/014')
  await expectAccessible(page, 'main')
  const other = await page.request.get(`/api/manage/forms/${slug}/submissions/${numbers[0]}`)
  expect(JSON.stringify(await other.json())).not.toContain('2027/014')

  await result(page).getByRole('button', { name: 'Guardar 2 respuestas' }).click()
  await expect(page).toHaveURL(new RegExp(`/manage/${slug}$`))
  await expect(page.getByText('Guardado en 2 respuestas.')).toBeVisible()
  const row = page.getByRole('row').filter({ hasText: numbers[0]! })
  await expect(row).toContainText('2027/014')

  // What has been kept goes in the next one that is downloaded, and there is nothing else to change.
  await openPage(page)
  await upload(page, await download(page))
  await expect(result(page).getByRole('heading')).toHaveText('No hay nada nuevo')
  await expect(result(page).getByRole('button')).toHaveCount(0)
})

test('with something wrong nothing is kept, and it says in which row it is', async ({ page }) => {
  const { numbers } = await receive(page)
  await openPage(page)
  const file = await download(page)
  await upload(
    page,
    writeIn(file, {
      [numbers[0]!]: { 'Concedido (€)': 900, 'Día del pago': 'mañana' },
      [numbers[1]!]: { 'Concedido (€)': 450 },
    }),
  )
  await expect(result(page).getByRole('heading')).toHaveText('Hay 2 cosas por corregir')
  await expect(result(page).getByRole('listitem')).toHaveCount(1)
  // The last one that was sent is the first one of the sheet, under the titles.
  await expect(result(page).getByRole('listitem')).toContainText(`Fila 4 ${numbers[0]}`)
  await expect(result(page).getByRole('definition')).toHaveText([
    'El máximo es 500 €.'.replace(' €', '\u00a0€'),
    'Esa fecha no existe.',
  ])
  await expect(result(page).getByRole('button')).toHaveCount(0)
  await expectAccessible(page, 'main')

  await page.getByLabel(/^Elegir/).setInputFiles({
    name: 'ayudas.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Número;Expediente'),
  })
  await expect(page.getByRole('alert').filter({ hasText: 'No es una hoja de cálculo' })).toBeVisible()
  await expect(page.getByLabel(/^Elegir/)).toBeFocused()
  await expect(result(page)).toHaveCount(0)
  await expectAccessible(page, 'main')
})

test('if another person has written meanwhile, it asks again', async ({ page }) => {
  const { slug, numbers } = await receive(page)
  await openPage(page)
  await upload(page, writeIn(await download(page), { [numbers[0]!]: { Expediente: 'A-1' } }))
  await expect(result(page).getByRole('heading')).toHaveText('Va a cambiar 1 respuesta')
  const meanwhile = await page.request.put(`/api/manage/forms/${slug}/submissions/${numbers[0]}/team`, {
    headers: origin(page),
    data: { answers: { file: 'B-2' }, revision: 0 },
  })
  expect(meanwhile.status(), await meanwhile.text()).toBe(200)
  await result(page).getByRole('button', { name: 'Guardar 1 respuesta' }).click()
  await expect(result(page).getByRole('alert')).toContainText('Algo ha cambiado mientras lo mirabas')
  await expect(result(page).getByRole('listitem')).toContainText('antes B-2')
  await result(page).getByRole('button', { name: 'Guardar 1 respuesta' }).click()
  await expect(page.getByText('Guardado en 1 respuesta.')).toBeVisible()
  await expect(page.getByRole('row').filter({ hasText: numbers[0]! })).toContainText('A-1')
})

test('without questions of the unit there is nothing to fill in', async ({ page }) => {
  const { slug } = await receive(page, asking())
  await page.locator('summary').filter({ hasText: 'Descargar' }).click()
  await expect(page.getByRole('link', { name: /^Hoja de cálculo/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Rellenar desde una hoja de cálculo' })).toHaveCount(0)
  await page.goto(`/manage/${slug}/fill-in`)
  await expect(page.getByText('Aquí no hay nada que rellenar así')).toBeVisible()
  await expectAccessible(page, 'main')
})
