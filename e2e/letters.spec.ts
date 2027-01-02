import { type Browser, expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { askForAccount, openAsMarcos, send } from './settings.ts'
import { openAs } from './sign-in.ts'

// What a form writes with the answers of each submission: how it is written in the editor, and who reads it.

const trips = (): Form => {
  const form: Form = { ...newForm(aTitle()), request: true }
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('text'), id: 'city', label: 'Ciudad' },
    { id: 'day', type: 'date', label: 'Primer día' },
    {
      id: 'costs',
      type: 'table',
      label: 'Gastos',
      columns: [
        { id: 'what', type: 'text', label: 'Concepto' },
        { id: 'amount', type: 'number', label: 'Importe', unit: '€' },
      ],
    },
  ]
  return {
    ...form,
    team: {
      id: 'team',
      title: '',
      blocks: [
        { id: 'office', questions: [{ ...newQuestion('text'), id: 'file', label: 'Número de expediente' }] },
      ],
    },
    letters: [
      { id: 'receipt', title: 'Resguardo', text: 'Ha pedido ir a {city} el {day}.\n\n{costs}' },
      {
        id: 'permit',
        title: 'Autorización',
        text: 'Puede ir a {city}, según el expediente {file}.',
        format: { text: [{ from: 11, to: 17, bold: true }] },
        forStates: ['accepted'],
      },
      { id: 'note', title: 'Nota para la comisión', text: '{$answers}', onlyTeam: true },
    ],
  }
}
const answers = {
  city: 'Lisboa',
  day: '2027-03-15',
  costs: [
    { what: 'Tren', amount: 60 },
    { what: 'Hotel', amount: 210 },
  ],
}

async function publish(page: Page, form = trips()) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await publishAgain(page, slug)
  return slug
}
async function publishAgain(page: Page, slug: string, revision = 1) {
  const address = `/api/manage/forms/${slug}/versions`
  const published = await page.request.post(address, { headers: origin(page), data: { revision } })
  expect(published.status()).toBe(201)
}
async function sendAs(page: Page, slug: string, from: string) {
  const sent = await page.request.post(`/api/forms/${slug}/submissions`, {
    headers: { ...origin(page), 'x-forwarded-for': from },
    data: { version: 1, key: randomUUID(), answers, isAnonymous: false },
  })
  expect(sent.status()).toBe(201)
  return (await sent.json()) as { number: string; code?: string }
}
const open = async (browser: Browser, address: string) => {
  const page = await (await browser.newContext()).newPage()
  await page.goto(address)
  return page
}
const documents = (page: Page) => page.getByRole('region', { name: 'Documentos' })
/** Where one is written, and the button to put a datum in it. */
const words = (page: Page) => page.getByRole('textbox', { name: 'Qué dice' })
const put = (page: Page) => page.getByRole('button', { name: 'Poner un dato de la respuesta' })

/** With which answers what is chosen is read. */
const only = (page: Page) => page.getByRole('button', { name: 'Que salga sólo si…' })
const condition = (page: Page) => page.getByRole('dialog', { name: 'Que salga sólo si…' })
const passages = (page: Page) => words(page).locator('.passage')
async function press(page: Page, key: string, times = 1) {
  // oxlint-disable-next-line no-await-in-loop -- One after another, as in a keyboard.
  for (let time = 0; time < times; time++) await page.keyboard.press(key)
}

const abroad = (text = 'Puedes ir.\n\nPide el visado.\n\nLleva ropa.'): Form => {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    {
      id: 'country',
      type: 'choice',
      label: 'País',
      options: [
        { id: 'pt', label: 'Portugal' },
        { id: 'other', label: 'Otro' },
      ],
    },
    { id: 'nights', type: 'number', label: 'Noches' },
  ]
  return { ...form, letters: [{ id: 'permit', title: 'Permiso', text }] }
}

test.describe('in the editor', () => {
  test.skip(({ isMobile }) => isMobile, 'It needs a wider window.')
  test('a receipt is added at once, already written', async ({ page }) => {
    const { letters: _letters, ...form } = trips()
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, form)
    await page.goto(`/manage/${slug}/edit`)
    await page.getByRole('button', { name: 'Documentos', exact: true }).click()
    await page.getByRole('button', { name: 'Añadir resguardo con lo respondido' }).click()
    await expect(page.getByLabel('Título')).toHaveValue('Resguardo')
    await expect(words(page)).toBeFocused()
    // Nobody has to say who is answering, so it says nothing of it.
    await expect(words(page).locator('.datum')).toHaveText([
      'Número',
      'Fecha en que se envió',
      'Todas las respuestas',
    ])
    await expectAccessible(page)
    await page.getByRole('button', { name: 'Cómo queda' }).click()
    await expect(page.getByRole('article')).toContainText('Ciudad')
    await page.getByRole('button', { name: 'Deshacer' }).click()
    await expect(page.getByRole('button', { name: 'Añadir resguardo con lo respondido' })).toBeVisible()
  })

  test('one is written with data, published, and read by who has answered', async ({ page, browser }) => {
    const { letters: _letters, ...form } = trips()
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, form)
    await page.goto(`/manage/${slug}/edit`)
    await page.getByRole('button', { name: 'Documentos', exact: true }).click()
    await expectAccessible(page)
    await page.getByRole('button', { name: 'Añadir documento' }).click()
    await expect(page.getByLabel('Título')).toBeFocused()
    await page.keyboard.type('Permiso')
    await expect(page.getByRole('heading', { name: 'Permiso' })).toBeVisible()

    // With the mouse, from anywhere.
    await put(page).click()
    await page.getByRole('dialog', { name: 'Poner un dato de la respuesta' }).getByLabel('Buscar').fill('ciu')
    await page.getByRole('button', { name: 'Ciudad' }).click()
    await expect(words(page)).toBeFocused()
    await page.keyboard.type(' desde el ')
    // With the keyboard: to the bar, and the first one that is found.
    await page.keyboard.press('Alt+F10')
    await page.keyboard.press('Enter')
    await expectAccessible(page)
    await page.keyboard.type('primer')
    await page.keyboard.press('Enter')
    // Also written as it is kept.
    await page.keyboard.type(' ({$number})')
    await expect(words(page)).toHaveText('Ciudad desde el Primer día (Número)')
    await expect(words(page).locator('.datum')).toHaveText(['Ciudad', 'Primer día', 'Número'])

    // It is one piece, that goes away and comes back at once.
    await page.keyboard.press('Backspace')
    await page.keyboard.press('Backspace')
    await expect(words(page)).toHaveText('Ciudad desde el Primer día (')
    await page.keyboard.press('Backspace')
    await expect(words(page)).toHaveText('Ciudad desde el Primer día')
    await expectAccessible(page)
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
    await page.reload()
    await page.getByRole('button', { name: 'Permiso' }).first().click()
    await expect(words(page).locator('.datum')).toHaveText(['Ciudad', 'Primer día'])

    await page.getByRole('link', { name: 'Publicar' }).click()
    await page.getByRole('button', { name: 'Publicar' }).click()
    await expect(page.getByRole('heading', { name: /publicad/i })).toBeVisible()

    const other = await open(browser, `/${slug}`)
    await other.getByLabel('Ciudad').fill('Oporto')
    await other.getByLabel('Primer día').fill('2027-03-15')
    await send(other)
    await other.getByRole('link', { name: 'Permiso' }).click()
    await expect(other.getByRole('heading', { level: 1, name: 'Permiso' })).toBeVisible()
    await expect(other.getByText('Oporto desde el 15 de marzo de 2027')).toBeVisible()
  })

  test('it is seen as it will be read, with data of nobody and with the ones of a submission', async ({
    page,
  }) => {
    const form = trips()
    form.team!.blocks[0]!.questions[0]!.forStates = ['accepted']
    form.letters![1]!.text += ' Para {$person}.'
    form.letters![1]!.forStates = ['accepted', 'reviewing']
    form.translations = {
      en: { offered: true, texts: { 'letters.permit.text': { text: 'You can go to {city}. {$state}.' } } },
    }
    const slug = await publish(page, form)
    const sheet = page.getByRole('article')
    const edit = async () => {
      await page.goto(`/manage/${slug}/edit`)
      await page.getByRole('button', { name: 'Autorización', exact: true }).click()
      await page.getByRole('button', { name: 'Cómo queda' }).click()
    }
    await edit()
    await expect(sheet.getByRole('heading')).toHaveText('Autorización')
    await expect(sheet).toContainText('Puede ir a Texto de ejemplo, según el expediente Texto de ejemplo.')
    await expect(page.getByLabel('Con la solicitud')).toHaveValue('accepted')
    await expect(page.getByLabel('Con qué datos')).toHaveCount(0)
    await expect(page.getByText('«Nombre de quien responde» no saldrá')).toBeVisible()
    await expectAccessible(page)
    await page.getByLabel('En qué idioma').selectOption('en')
    await page.getByLabel('Con la solicitud').selectOption('reviewing')
    await expect(sheet).toContainText('You can go to Texto de ejemplo. Under review.')
    await expect(sheet).toContainText('Number K7QM-2VXD, sent on')

    const { number } = await sendAs(page, slug, '198.51.196.1')
    await edit()
    await page.getByLabel('Con qué datos').selectOption(number)
    await expect(sheet).toContainText('Puede ir a Lisboa, según el expediente [Número de expediente]')
    await expect(page.getByText('todavía no lee este documento: está en «Recibida»')).toBeVisible()
    await expect(page.getByLabel('Con la solicitud')).toHaveCount(0)
    await expectAccessible(page)
    // What is being written, also before it is published.
    await page.getByRole('button', { name: 'Escribir' }).click()
    await words(page).press('Control+End')
    await page.keyboard.type(' Buen viaje.')
    await page.getByRole('button', { name: 'Cómo queda' }).click()
    await expect(sheet).toContainText('Buen viaje.')
  })

  test('how each datum is written is chosen on it, and it is read so', async ({ page }) => {
    const form = trips()
    form.team!.blocks[0]!.questions.push({
      id: 'granted',
      type: 'number',
      label: 'Importe concedido',
      unit: '€',
    })
    form.letters![0]!.text = 'El {day}, en {city}: {granted}.'
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, form)
    await page.goto(`/manage/${slug}/edit`)
    await page.getByRole('button', { name: 'Resguardo', exact: true }).click()
    const how = page.getByRole('button', { name: 'Cómo se escribe el dato' })
    const ways = page.getByRole('dialog', { name: 'Cómo se escribe el dato' })
    const datum = (name: string) => words(page).locator('.datum', { hasText: name })
    await expect(how).toBeDisabled()

    // With the mouse, to choose is to finish.
    await datum('Importe concedido').click()
    await expect(ways.getByRole('radio', { name: 'En cifras' })).toBeFocused()
    await expect(ways.getByRole('radio', { name: 'En letra doce euros' })).toBeVisible()
    await expectAccessible(page)
    await ways.getByText('En letra').click()
    await expect(ways).toHaveCount(0)
    await expect(words(page)).toBeFocused()
    await expect(words(page)).toHaveText('El Primer día, en Ciudad: Importe concedido, en letra.')
    // It still is what the next thing is written after.
    await page.keyboard.type(' en total')
    await expect(how).toBeDisabled()

    // With the keyboard: just after it, to the bar, and each one is seen while it is gone through.
    await page.keyboard.press('Control+Home')
    for (let step = 0; step < 4; step++) await page.keyboard.press('ArrowRight')
    await expect(how).toBeEnabled()
    await page.keyboard.press('Alt+F10')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowDown')
    await expect(datum('Primer día, en cifras')).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(words(page)).toBeFocused()
    const all = 'El Primer día, con el día de la semana, en Ciudad: Importe concedido, en letra en total.'
    await expect(words(page)).toHaveText(all)
    await expectAccessible(page)

    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
    await page.reload()
    await page.getByRole('button', { name: 'Resguardo', exact: true }).click()
    await expect(words(page)).toHaveText(all)
    await page.getByRole('button', { name: 'Cómo queda' }).click()
    await expect(page.getByRole('article')).toContainText(
      /El (lunes|martes|miércoles|jueves|viernes|sábado|domingo), \d+ de .*: doce euros en total\./,
    )
  })

  test('a sentence is only read with some answers, and it is said on it', async ({ page, browser }) => {
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, abroad())
    await page.goto(`/manage/${slug}/edit`)
    await page.getByRole('button', { name: 'Permiso', exact: true }).click()
    await expect(only(page)).toBeDisabled()

    // With the mouse. Who presses three times chooses the line, and not the next one.
    await words(page).getByText('Pide el visado').click({ clickCount: 3 })
    await only(page).click()
    await expect(condition(page).getByLabel('La pregunta')).toBeFocused()
    await expectAccessible(page)
    await condition(page).getByText('Otro').click()
    await expect(passages(page)).toHaveText(['Pide el visado.'])
    await expect(passages(page)).toHaveAttribute('data-when', 'Sólo si País es Otro')
    await condition(page).getByRole('button', { name: 'Hecho' }).click()
    await expect(words(page)).toBeFocused()

    // With the keyboard, and without choosing anything: the line where the cursor is.
    await page.keyboard.press('Control+End')
    await expect(only(page)).not.toHaveClass(/format__button--on/)
    await page.keyboard.press('Alt+F10')
    for (let step = 0; step < 2; step++) await page.keyboard.press('ArrowRight')
    await expect(only(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await condition(page).getByLabel('La pregunta').selectOption({ label: 'Noches' })
    await condition(page).getByLabel('Mínimo').fill('3')
    await page.keyboard.press('Escape')
    await expect(words(page)).toBeFocused()
    await expect(passages(page)).toHaveText(['Pide el visado.', 'Lleva ropa.'])
    await expect(passages(page).last()).toHaveAttribute('data-when', 'Sólo si Noches es 3 o más')
    await expectAccessible(page)

    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
    await page.reload()
    await page.getByRole('button', { name: 'Permiso', exact: true }).click()
    await expect(passages(page)).toHaveText(['Pide el visado.', 'Lleva ropa.'])
    await page.getByRole('link', { name: 'Publicar' }).click()
    await page.getByRole('button', { name: 'Publicar' }).click()
    await expect(page.getByRole('heading', { name: /publicad/i })).toBeVisible()
    const sheetOf = async (country: string, nights: string) => {
      const other = await open(browser, `/${slug}`)
      await other.getByText(country, { exact: true }).click()
      await other.getByLabel('Noches').fill(nights)
      await send(other)
      await other.getByRole('link', { name: 'Permiso' }).click()
      return other.getByRole('main')
    }
    const short = await sheetOf('Portugal', '1')
    await expect(short).toContainText('Puedes ir.')
    await expect(short).not.toContainText(/visado|ropa/)
    await expect(await sheetOf('Otro', '4')).toContainText(/Puedes ir\.\s*Pide el visado\.\s*Lleva ropa\./)
  })

  test('what is written in the middle of it is of it, and at its edges is not', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const form = abroad('Puedes ir. Pide el visado en {country} ya.')
    form.letters![0]!.format = { text: [{ from: 11, to: 42, passage: 'visa' }] }
    form.letters![0]!.passages = [{ id: 'visa', showIf: { question: 'country', answers: ['other'] } }]
    const slug = await createForm(page, form)
    await page.goto(`/manage/${slug}/edit`)
    await page.getByRole('button', { name: 'Permiso', exact: true }).click()
    await expect(passages(page)).toHaveText(['Pide el visado en País ya.'])
    await words(page).press('Control+End')
    await page.keyboard.type(' Buen viaje.')
    await expect(passages(page)).toHaveText(['Pide el visado en País ya.'])
    await expect(words(page)).toHaveText('Puedes ir. Pide el visado en País ya. Buen viaje.')

    await press(page, 'Control+Home')
    await press(page, 'ArrowRight', 15)
    await page.keyboard.type(' pronto')
    await expect(passages(page)).toHaveText(['Pide pronto el visado en País ya.'])
    await put(page).click()
    await page.getByRole('button', { name: 'Noches' }).click()
    await expect(passages(page)).toHaveText(['Pide prontoNoches el visado en País ya.'])
    // Its line is divided: what goes to the next one still is of it.
    await page.keyboard.press('Enter')
    await expect(passages(page)).toHaveText(['Pide prontoNoches', ' el visado en País ya.'])
    await expect(words(page).locator('p')).toHaveCount(2)
    await page.keyboard.press('Backspace')
    await expect(passages(page)).toHaveText(['Pide prontoNoches el visado en País ya.'])

    // Only what is chosen is always read. A datum is one piece, also if only a part of it is chosen.
    await press(page, 'Control+End')
    await press(page, 'ArrowLeft', 18)
    await press(page, 'Shift+ArrowRight', 6)
    await only(page).click()
    await condition(page).getByRole('button', { name: 'Que salga siempre' }).click()
    await expect(passages(page)).toHaveText(['Pide prontoNoches el visado en '])
    await expect(words(page)).toHaveText('Puedes ir. Pide prontoNoches el visado en País ya. Buen viaje.')
    await expect(words(page)).toBeFocused()
    await page.keyboard.press('Control+z')
    await expect(passages(page)).toHaveText(['Pide prontoNoches el visado en País ya.'])

    // With more around it, it is the same one and it is longer.
    await words(page).press('Control+a')
    await only(page).click()
    await expect(condition(page).getByRole('checkbox', { name: 'Otro' })).toBeChecked()
    await expect(passages(page)).toHaveText([
      'Puedes ir. Pide prontoNoches el visado en País ya. Buen viaje.',
    ])
    await condition(page).getByRole('button', { name: 'Que salga siempre' }).click()
    await expect(passages(page)).toHaveCount(0)
  })

  test('with a condition that cannot be, or another one in a language, it is not published', async ({
    page,
  }) => {
    await openAs(page, 'ines', '/manage')
    const form = abroad()
    form.letters![0]!.format = { text: [{ from: 12, to: 27, passage: 'visa' }] }
    form.letters![0]!.passages = [{ id: 'visa', showIf: { question: 'country', answers: [] } }]
    form.translations = {
      en: { offered: true, texts: { 'letters.permit.text': { text: 'You can go.\n\nAsk for a visa.' } } },
    }
    const slug = await createForm(page, form)
    await page.goto(`/manage/${slug}/edit`)
    await page.getByRole('link', { name: 'Publicar' }).click()
    const wrong = page.getByRole('listitem').filter({ hasText: '«Permiso»' })
    await expect(wrong).toContainText([
      'Una de sus frases no dice con qué respuestas sale',
      'En inglés no salen las mismas frases sólo con algunas respuestas',
    ])
    await wrong.first().getByRole('link').click()
    await expect(words(page)).toBeFocused()
    await expect(words(page).locator('.passage--wrong')).toHaveAttribute('data-when', /falta decir/)
    await words(page).getByText('Pide el visado').click()
    await only(page).click()
    await condition(page).getByText('Otro').click()
    await page.getByRole('link', { name: 'Publicar' }).click()
    await expect(wrong).toHaveCount(1)
    await wrong.getByRole('link').click()

    // In the other language it is said which one of the original it is.
    const row = page.locator('.text', { hasText: 'Pide el visado.' })
    await expect(row).toContainText('[Sólo si País es Otro: Pide el visado.]')
    const english = row.getByRole('textbox')
    await expect(english).toBeFocused()
    await english.getByText('Ask for').click()
    await row.getByRole('button', { name: 'Que salga sólo si…' }).click()
    await expect(condition(page).getByRole('radio', { name: 'Siempre' })).toBeChecked()
    await expectAccessible(page)
    await condition(page).getByText('Sólo si País es Otro').click()
    await expect(condition(page)).toHaveCount(0)
    await expect(english.locator('.passage')).toHaveText(['Ask for a visa.'])
    await page.getByRole('link', { name: 'Publicar' }).click()
    await expect(page.getByRole('button', { name: 'Publicar' })).toBeEnabled()
  })

  test('a long list of what the form has moves on its own, and the page does not', async ({ page }) => {
    const form = trips()
    form.pages[0]!.blocks.push(
      ...Array.from({ length: 40 }, (_, index) => ({ id: `more-${index}`, title: 'Otro', questions: [] })),
    )
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, form)
    await page.goto(`/manage/${slug}/edit`)
    await expect(page.getByRole('button', { name: 'Documentos', exact: true })).toBeAttached()
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(720)
  })

  test('without the question that it says, it cannot be published', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, trips())
    await page.goto(`/manage/${slug}/edit`)
    await page.locator('#pick-city').click()
    await page.getByRole('button', { name: 'Eliminar', exact: true }).click()
    await page.getByRole('button', { name: 'Resguardo' }).click()
    await expect(words(page).locator('.datum--gone')).toHaveText('Un dato que ya no está')
    await page.getByRole('link', { name: 'Publicar' }).click()
    await page.getByRole('listitem').filter({ hasText: '«Resguardo»' }).getByRole('link').click()
    await expect(words(page)).toBeFocused()
    await expect(words(page)).toContainText('Ha pedido ir a Un dato que ya no está el Primer día.')
  })

  test('it can be translated, and it is removed and comes back', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, { ...trips(), translations: { en: { offered: true, texts: {} } } })
    await page.goto(`/manage/${slug}/edit`)
    await page
      .getByRole('button', { name: /^Inglés/ })
      .first()
      .click()
    const row = page.locator('.text', { hasText: 'Puede ir a «Ciudad», según el expediente' })
    await row.getByRole('button', { name: /^Copiar el original/ }).click()
    await expect(row.locator('.datum')).toHaveText(['Ciudad', 'Número de expediente'])
    // Each language has its own way.
    await row.locator('.datum').first().click()
    await page.getByRole('dialog', { name: 'Cómo se escribe el dato' }).getByText('En mayúsculas').click()
    await expect(row.locator('.datum').first()).toHaveText('Ciudad, en mayúsculas')
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
    await page.reload()
    await page
      .getByRole('button', { name: /^Inglés/ })
      .first()
      .click()
    await expect(row.locator('.datum').first()).toHaveText('Ciudad, en mayúsculas')
    await expectAccessible(page)

    await page.getByRole('button', { name: 'Autorización', exact: true }).click()
    await expect(page.getByText('es de la unidad y en ningún otro sitio lee')).toBeVisible()
    // In any other field it is only what it is called.
    await words(page).press('Control+a')
    await page.keyboard.press('Control+c')
    await page.getByRole('button', { name: 'Datos del formulario' }).click()
    await page.getByRole('textbox', { name: 'Descripción' }).click()
    await page.keyboard.press('Control+v')
    await expect(page.getByRole('textbox', { name: 'Descripción' })).toHaveText(
      'Puede ir a Ciudad, según el expediente Número de expediente.',
    )
    await expect(page.locator('.datum')).toHaveCount(0)
    await page.getByRole('button', { name: 'Autorización', exact: true }).click()
    await page.getByRole('button', { name: 'Eliminar documento' }).click()
    await expect(page.getByRole('button', { name: 'Autorización' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Deshacer' }).click()
    await expect(page.getByRole('heading', { name: 'Autorización' })).toBeVisible()
  })
})

test('who has sent it reads each one in its time, and not the one of the unit', async ({ page, browser }) => {
  const slug = await publish(page)
  await page.goto(`/manage/${slug}/settings`)
  await askForAccount(page)
  const other = await openAsMarcos(browser, slug)
  const { number } = await sendAs(other, slug, '198.51.195.1')
  await other.goto(`/sent/${number}`)
  await expect(documents(other).getByRole('link')).toHaveText(['Resguardo'])
  await expectAccessible(other)
  await documents(other).getByRole('link').click()
  await expect(other.getByText('Ha pedido ir a Lisboa el 15 de marzo de 2027.')).toBeVisible()
  await expect(other.getByRole('row')).toHaveText(['ConceptoImporte', /Tren\s*60/, /Hotel\s*210/])
  await expectAccessible(other)

  // Who sees the submissions reads all of them, and what each one is.
  await page.goto(`/manage/${slug}/submissions/${number}`)
  await expect(documents(page).getByRole('listitem')).toHaveText([
    'Resguardo',
    'Autorización borrador',
    'Nota para la comisión sólo para quien la recibe',
  ])
  await expectAccessible(page)
  await documents(page).getByRole('link', { name: 'Nota' }).click()
  await expect(page.getByText('quien la envió no sabe que existe')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Volver a la respuesta' }).click()

  await page.getByRole('region', { name: 'Para la unidad' }).getByLabel('Número de expediente').fill('27/15')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await page.getByRole('group', { name: 'En qué está' }).getByRole('button', { name: 'Aceptar' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Aceptar' }).click()
  await expect(documents(page).getByRole('link', { name: 'Autorización' })).toBeVisible()
  await expect(documents(page)).not.toContainText('borrador')

  await other.goto(`/sent/${number}`)
  await documents(other).getByRole('link', { name: 'Autorización' }).click()
  await expect(other.getByText('Puede ir a Lisboa, según el expediente 27/15.')).toBeVisible()
  await expect(other.locator('.letter strong')).toHaveText('Lisboa')
})

test('without an account, with its link', async ({ page, browser }) => {
  const form = trips()
  const slug = await publish(page, {
    ...form,
    request: undefined as never,
    letters: form.letters!.slice(0, 1),
  })
  const other = await open(browser, `/${slug}`)
  const { code, number } = await sendAs(other, slug, '198.51.195.2')
  await other.goto(`/reply/${code}/letters/receipt`)
  await expect(other.getByText('Ha pedido ir a Lisboa')).toBeVisible()
  await expect(other.getByText(`Número ${number}`)).toBeVisible()
  await other.getByRole('link', { name: 'Volver a tu envío' }).click()
  await expect(other).toHaveURL(`/reply/${code}`)
  await other.goto(`/reply/${code}/letters/none`)
  await expect(other.getByRole('heading', { name: 'Ahora no se puede leer este documento' })).toBeVisible()
  await expectAccessible(other)

  // Inside another web it opens apart: there, no other page can be.
  await other.goto(`/embed/${slug}`)
  await other.getByLabel('Ciudad').fill('Lisboa')
  await send(other)
  await expectAccessible(other)
  const [apart] = await Promise.all([
    other.waitForEvent('popup'),
    other.getByRole('link', { name: 'Resguardo (en otra pestaña)' }).click(),
  ])
  await expect(apart.getByText('Ha pedido ir a Lisboa')).toBeVisible()
})

test('only what it says is printed', async ({ page, isMobile }) => {
  test.skip(isMobile, 'It is the same sheet.')
  const slug = await publish(page)
  const { number } = await sendAs(page, slug, '198.51.195.3')
  await page.goto(`/manage/${slug}/submissions/${number}/letters/permit`)
  await expect(page.getByText('todavía no lo puede leer')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByText('todavía no lo puede leer')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Imprimir' })).toBeHidden()
  await expect(page.getByText('Puede ir a Lisboa')).toBeVisible()
})
