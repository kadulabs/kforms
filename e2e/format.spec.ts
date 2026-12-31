import { expect, type Locator, type Page, test } from '@playwright/test'
import { type Form, newForm, newOption, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'

/** With one question to choose from two colours. */
function aForm(changes: Partial<Form> = {}): Form {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [
    {
      ...newQuestion('choice'),
      id: 'colour',
      label: 'Elige un color',
      options: ['Rojo', 'Verde'].map(newOption),
    },
  ] as Form['pages'][0]['blocks'][0]['questions']
  return { ...form, ...changes }
}

async function edit(page: Page, form = aForm()): Promise<string> {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  return slug
}

/** And to open it, as who answers. */
async function publish(page: Page, slug: string) {
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByText('Publicada la versión 1')).toBeVisible()
  await page.goto(`/${slug}`)
}

const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true })
const bar = (page: Page, name: string) => page.getByRole('toolbar', { name: `Formato de «${name}»` })
const tool = (page: Page, name: string) =>
  page.getByRole('toolbar').getByRole('button', { name, exact: true })

const paste = (into: Locator, html: string, text: string) =>
  into.evaluate(
    (target, each) => {
      const clipboardData = new DataTransfer()
      clipboardData.setData('text/html', each.html)
      clipboardData.setData('text/plain', each.text)
      target.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    },
    { html, text },
  )

test.describe('in the editor', () => {
  test.skip(({ isMobile }) => isMobile)

  test('a description with bold, a list, a colour and a link, as it is seen by who answers', async ({
    page,
  }) => {
    const slug = await edit(page)
    const description = field(page, 'Descripción')
    await expect(bar(page, 'Descripción')).toBeHidden()
    await description.click()
    await expect(bar(page, 'Descripción')).toBeVisible()
    await page.keyboard.type('Ten ')
    await tool(page, 'Negrita').click()
    await page.keyboard.type('a mano')
    await expect(tool(page, 'Negrita')).toHaveAttribute('aria-pressed', 'true')
    await tool(page, 'Negrita').click()
    await page.keyboard.type(':\n')
    await tool(page, 'Lista').click()
    await expectAccessible(page)
    await page.getByRole('menuitemradio', { name: 'Con puntos' }).click()
    await page.keyboard.type('papel\nla hoja de fórmulas')
    await page.keyboard.press('Control+Shift+ArrowLeft')
    await tool(page, 'Color y tamaño').click()
    await expectAccessible(page)
    await page.getByRole('dialog').getByText('Morado').click()
    // What is selected still is, to go on with it.
    await page.keyboard.press('Control+k')
    const link = page.getByRole('dialog', { name: 'Enlace' })
    await expect(link.getByLabel('Texto')).toHaveValue('fórmulas')
    await expect(link.getByLabel('Dirección')).toBeFocused()
    await page.keyboard.type('la de siempre\n')
    await expect(link.getByText('Escribe una como example.org')).toBeVisible()
    await expect(link.getByLabel('Dirección')).toBeFocused()
    await expectAccessible(page)
    await link.getByLabel('Dirección').fill('example.org/hoja')
    await link.getByRole('button', { name: 'Poner el enlace' }).click()
    await expect(description).toBeFocused()

    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
    await publish(page, slug)
    const seen = page.getByRole('banner')
    await expect(seen.locator('strong')).toHaveText('a mano')
    await expect(seen.getByRole('listitem')).toHaveText(['papel', 'la hoja de fórmulas'])
    await expect(seen.locator('.ink--purple')).toHaveText('fórmulas')
    await expect(seen.getByRole('link', { name: 'fórmulas' })).toHaveAttribute(
      'href',
      'https://example.org/hoja',
    )
    await expectAccessible(page)
  })

  test('a link is changed and removed, and its text stays', async ({ page }) => {
    await edit(
      page,
      aForm({
        description: 'Lee las bases antes.',
        format: { description: [{ from: 4, to: 13, bold: true, link: 'https://example.org/bases' }] },
      }),
    )
    const description = field(page, 'Descripción')
    await description.getByText('las bases').click()
    await tool(page, 'Enlace').click()
    const link = page.getByRole('dialog', { name: 'Enlace' })
    await expect(link.getByLabel('Texto')).toHaveValue('las bases')
    await expect(link.getByLabel('Dirección')).toHaveValue('https://example.org/bases')
    await link.getByLabel('Texto').fill('el folleto')
    await link.getByLabel('Dirección').fill('ayuda@example.org')
    await link.getByRole('button', { name: 'Cambiarlo' }).click()
    await expect(description).toHaveText('Lee el folleto antes.')
    await expect(description.locator('a')).toHaveAttribute('href', 'mailto:ayuda@example.org')
    await expect(description.locator('a strong')).toHaveText('el folleto')
    await tool(page, 'Enlace').click()
    await link.getByRole('button', { name: 'Quitar' }).click()
    await expect(description.locator('a')).toHaveCount(0)
    await expect(description.locator('strong')).toHaveText('el folleto')

    // The buttons of the page undo at once what has been done without a pause, and the field shows it.
    await page.getByRole('button', { name: 'Deshacer' }).click()
    await expect(description.locator('a')).toHaveText('las bases')
  })

  test('only with the keyboard', async ({ page }) => {
    await edit(page)
    await page.getByRole('button', { name: /^Elige un color\. / }).click()
    const question = field(page, 'Pregunta')
    await question.focus()
    await page.keyboard.press('Control+a')
    await page.keyboard.press('Shift+Tab')
    await expect(tool(page, 'Negrita')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(question.locator('em')).toHaveText('Elige un color')
    // It is still where it was, to press another one.
    await expect(tool(page, 'Cursiva')).toBeFocused()
    await page.keyboard.press('End')
    await expect(tool(page, 'Fórmula')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(tool(page, 'Negrita')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(question).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(field(page, 'Ayuda')).toBeFocused()
    await expect(bar(page, 'Pregunta')).toBeHidden()

    // In an option, the bar is only there when it is asked for.
    const option = field(page, 'Opción 2')
    await option.focus()
    await expect(bar(page, 'Verde')).toBeHidden()
    await page.keyboard.press('Control+a')
    await page.keyboard.press('Alt+F10')
    await page.keyboard.press('End')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Enter')
    const colours = page.getByRole('dialog', { name: 'Color' })
    await expect(colours.getByRole('radio', { name: 'Normal' })).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(colours.getByRole('radio', { name: 'Morado' })).toBeChecked()
    await expect(page.locator('.option__name .ink--purple')).toHaveText('Verde')
    await page.keyboard.press('Enter')
    await expect(colours).toBeHidden()
    await expect(option).toBeFocused()
    await expectAccessible(page)
  })

  test('what comes from another program leaves out what cannot be in a form', async ({ page }) => {
    const slug = await edit(page)
    const description = field(page, 'Descripción')
    await description.click()
    await paste(
      description,
      `<h1 style="color: red; font-size: 40px">Bases</h1><p>De <s>este</s> <b>curso</b>, <a href="javascript:alert(1)">aquí</a>
      o <a href="https://example.org/a">allí</a>.</p><ol><li>Uno</li><li>Dos<ul><li>Dentro</li></ul></li></ol><img src="https://example.org/i.png">`,
      'Bases',
    )
    await expect(description.locator('strong')).toHaveText('curso')
    await expect(description.locator('a')).toHaveText('allí')
    await expect(description.locator('img, h1, s, [style*="40px"]')).toHaveCount(0)
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
    const { form } = await (await page.request.get(`/api/manage/forms/${slug}/draft`)).json()
    expect(form.description).toBe('Bases\nDe este curso, aquí o allí.\n1. Uno\n2. Dos\n3. Dentro')

    // In one line, all of it is in one line.
    await page.getByRole('button', { name: /^Elige un color\. / }).click()
    await field(page, 'Pregunta').click()
    await page.keyboard.press('Control+a')
    await paste(field(page, 'Pregunta'), '<p>¿Qué <i>color</i></p><p>te gusta?</p>', '¿Qué color\nte gusta?')
    await expect(
      page.getByRole('main').locator('.question__label', { hasText: '¿Qué color te gusta?' }),
    ).toBeVisible()
  })
})

test('what has its own look is seen in the form, and is only text in what is received', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const form = aForm({
    description:
      'Todo está en https://example.org/un-camino/muy-largo/que-no-cabe-en-una-linea/de-un-telefono.',
  })
  const [question] = form.pages[0]!.blocks[0]!.questions
  Object.assign(question!, {
    label: 'Elige un color',
    help: '1. Míralos.\n2. Elige.',
    format: {
      label: [{ from: 6, to: 14, ink: 'blue', bold: true }],
      help: [{ from: 3, to: 10, size: 'large' }],
    },
    options: [
      { ...newOption('Rojo'), format: { label: [{ from: 0, to: 4, ink: 'red' }] } },
      newOption('Verde'),
    ],
  })
  const link = 'https://example.org/bases'
  form.pages[0]!.blocks[0]!.description = 'Lee las bases.'
  form.pages[0]!.blocks[0]!.format = {
    description: [
      { from: 4, to: 7, bold: true, link },
      { from: 7, to: 13, link },
    ],
  }
  const slug = await createForm(page, form)
  await publish(page, slug)
  // With two looks, it is still only one.
  await expect(page.getByRole('link', { name: 'las bases' })).toHaveAttribute('href', link)
  await expect(page.getByRole('link', { name: /^https:/ })).toHaveAttribute('href', /telefono$/)
  const group = page.getByRole('group', { name: 'Elige un color' })
  await expect(group.locator('.question__label .ink--blue')).toHaveText('un color')
  await expect(group.getByRole('listitem')).toHaveText(['Míralos.', 'Elige.'])
  await expectAccessible(page)
  const width = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(width).toBeLessThanOrEqual(0)
  await group.getByText('Rojo').click()
  await page.getByRole('button', { name: 'Enviar' }).click()
  const number = await page.locator('.receipt__number').textContent()

  await page.goto(`/manage/${slug}`)
  await page.getByRole('link', { name: number! }).click()
  await expect(page.getByText('Elige un color', { exact: true })).toBeVisible()
  await expect(page.getByText('Rojo', { exact: true })).toBeVisible()
  const file = await page.request.get(`/api/manage/forms/${slug}/submissions.csv`)
  expect(await file.text()).toContain('Elige un color')
})
