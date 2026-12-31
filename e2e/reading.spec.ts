import { expect, type Page, test } from '@playwright/test'
import { expectAccessible } from './accessible.ts'

const example = '/material-audiovisual'
const button = (page: Page) => page.getByRole('button', { name: 'Ayudas de lectura' })
const panel = (page: Page) => page.getByRole('region', { name: 'Ayudas de lectura' })
const backgroundOf = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor.replaceAll(' ', ''))
const light = 'rgb(242,243,246)'
const cream = 'rgb(241,232,211)'
const dark = 'rgb(20,22,27)'

test('what is chosen is seen at once, and also in the other forms', async ({ page }) => {
  const sent: string[] = []
  await page.goto(example)
  await page.getByLabel('Nombre y apellidos').fill('Inés Robledo')
  await button(page).click()
  await expectAccessible(page)
  page.on('request', (request) => void sent.push(request.url()))
  const letter = () => page.evaluate(() => getComputedStyle(document.documentElement).fontSize)
  await panel(page).getByText('A', { exact: true }).nth(1).click()
  await expect(panel(page).getByRole('radio', { name: 'Grande', exact: true })).toBeChecked()
  expect(await letter()).toBe('20px')
  await panel(page).getByText('Crema', { exact: true }).click()
  await panel(page)
    .getByRole('checkbox', { name: /^Más separación/ })
    .check()
  expect(await backgroundOf(page)).toBe(cream)
  await expectAccessible(page)
  // Nobody else knows it.
  expect(sent).toEqual([])

  await page.keyboard.press('Escape')
  await expect(panel(page)).toBeHidden()
  await expect(button(page)).toBeFocused()

  await page.goto('/encuesta-comedor')
  await expect(button(page)).toBeVisible()
  expect(await letter()).toBe('20px')
  expect(await backgroundOf(page)).toBe(cream)
  // The other pages are as always.
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await backgroundOf(page)).toBe(light)

  await page.goto(example)
  await button(page).click()
  await panel(page).getByRole('button', { name: 'Volver a como estaba' }).click()
  await expect(panel(page).getByRole('radio', { name: 'Normal' })).toBeChecked()
  await expect(panel(page).getByRole('checkbox', { checked: true })).toHaveCount(0)
  expect(await letter()).toBe('16px')
  expect(await backgroundOf(page)).toBe(light)
  await expect(page.getByLabel('Nombre y apellidos')).toHaveValue('Inés Robledo')
  await page.reload()
  await expect(button(page)).toBeVisible()
  expect(await letter()).toBe('16px')
})

const kept = (choice: object) => ({ name: 'kaduforms.reading', value: JSON.stringify(choice) })
/** As if it had been chosen another day. */
const choose = (page: Page, choice: object) =>
  page.addInitScript(({ name, value }) => localStorage.setItem(name, value), kept(choice))

test('with the biggest letter, everything fits in the narrowest phone', async ({ page }) => {
  test.skip(test.info().project.name === 'computer', 'It is the narrow window what is tested')
  await page.setViewportSize({ width: 320, height: 640 })
  await choose(page, { size: 'larger', isSpaced: true, ground: 'cream' })
  for (const address of [example, '/encuesta-comedor', '/carrera-popular']) {
    await page.goto(address)
    await expect(button(page)).toBeVisible()
    await page.getByRole('button', { name: /^(Siguiente|Enviar|Revisar)/ }).click()
    await expect(page.locator('.error-summary')).toBeVisible()
    await expectAccessible(page)
  }
  await button(page).click()
  await expectAccessible(page)
})

for (const brand of ['#0b1f3a', '#ffd400', '#c8102e', '#8a8f98'])
  test(`a university of colour ${brand} can be read on cream and on dark`, async ({ page }) => {
    await page.route('**/brand/style.css', (route) =>
      route.fulfill({ contentType: 'text/css', body: `:root{--brand:${brand}}` }),
    )
    for (const [ground, colour] of [
      ['cream', cream],
      ['dark', dark],
    ]) {
      await choose(page, { ground, hasVoice: true })
      await page.goto(example)
      await page.getByRole('radio', { name: 'Estudio' }).check()
      await page.getByRole('button', { name: 'Siguiente' }).click()
      await expect(page.locator('.error-summary')).toBeVisible()
      expect(await backgroundOf(page)).toBe(colour)
      await button(page).click()
      await expectAccessible(page)
    }
    // On paper it is black on white.
    await page.emulateMedia({ media: 'print' })
    expect(await page.evaluate(() => getComputedStyle(document.body).color)).toBe('rgb(26, 28, 34)')
  })

test('line by line, with the keyboard and by pressing', async ({ page }) => {
  await choose(page, { hasLine: true })
  await page.goto(example)
  const band = page.locator('.reading-line__band')
  /** Whether all of something is in the band. */
  const isInside = async (label: string) => {
    const [line, field] = [await band.boundingBox(), await page.getByLabel(label).boundingBox()]
    return line!.y <= field!.y && field!.y + field!.height <= line!.y + line!.height
  }
  await page.getByLabel('Nombre y apellidos').focus()
  await expect.poll(() => isInside('Nombre y apellidos')).toBe(true)
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Correo')).toBeFocused()
  await expect.poll(() => isInside('Correo')).toBe(true)

  // It is dimmed, and it can be pressed.
  await page.getByRole('radio', { name: 'Doy clase o investigo' }).click()
  await expect(page.getByRole('radio', { name: 'Doy clase o investigo' })).toBeChecked()
  await expect.poll(() => isInside('Doy clase o investigo')).toBe(true)

  const handle = page.getByRole('slider', { name: 'Mover la línea de lectura' })
  await handle.focus()
  await page.keyboard.press('Home')
  await expect(handle).toHaveAttribute('aria-valuenow', '0')
  await page.keyboard.press('ArrowDown')
  await expect(handle).not.toHaveAttribute('aria-valuenow', '0')
  await button(page).click()
  await panel(page)
    .getByRole('checkbox', { name: /^Línea a línea/ })
    .uncheck()
  await expect(band).toHaveCount(0)
})

/** A browser with these voices, that says each thing when the test wants. */
const withVoices = (page: Page, isLocal: boolean) =>
  page.addInitScript((localService) => {
    const queue: SpeechSynthesisUtterance[] = []
    const voices = [{ lang: 'es-ES', localService, default: true, name: 'Voz', voiceURI: 'voz' }]
    Object.assign(globalThis, { queue })
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      value: class extends EventTarget {
        text: string
        constructor(text: string) {
          super()
          this.text = text
        }
      },
    })
    Object.defineProperty(globalThis, 'speechSynthesis', {
      value: Object.assign(new EventTarget(), {
        getVoices: () => voices,
        cancel: () => void (queue.length = 0),
        speak: (utterance: SpeechSynthesisUtterance) => {
          queue.push(utterance)
          if (queue.length === 1) utterance.dispatchEvent(new Event('start'))
        },
      }),
    })
  }, isLocal)
const queued = (page: Page) =>
  page.evaluate(() => (globalThis as unknown as { queue: { text: string }[] }).queue.map(({ text }) => text))
/** It ends what it is saying, and goes on with the next one. */
const goOn = (page: Page) =>
  page.evaluate(() => {
    const { queue } = globalThis as unknown as { queue: EventTarget[] }
    queue.shift()!.dispatchEvent(new Event('end'))
    queue[0]?.dispatchEvent(new Event('start'))
  })

test('a block is heard, and one sees what is being said', async ({ page }) => {
  await withVoices(page, true)
  await page.goto(example)
  await button(page).click()
  await panel(page)
    .getByRole('checkbox', { name: /^Escuchar/ })
    .check()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Escuchar «Quién lo pide»' }).click()
  const said = await queued(page)
  expect(said[0]).toMatch(/^Préstamo de material audiovisual\. .*Tus datos\.$/)
  expect(said.slice(1, 4)).toEqual([
    'Quién lo pide.',
    'Nombre y apellidos. Obligatoria.',
    'Correo. Obligatoria. Te avisaremos aquí.',
  ])
  const aloud = page.locator('.question--aloud')
  await expect(aloud).toHaveCount(0)
  await goOn(page)
  await goOn(page)
  await expect(aloud).toContainText('Nombre y apellidos')
  await expectAccessible(page)
  await goOn(page)
  await expect(aloud).toContainText('Correo')
  await page.getByRole('button', { name: 'Parar «Quién lo pide»' }).click()
  await expect(aloud).toHaveCount(0)
  expect(await queued(page)).toEqual([])

  // To the end, and to go to another page stops it.
  const listen = page.getByRole('button', { name: 'Escuchar «Quién lo pide»' })
  await listen.click()
  for (const _ of said) await goOn(page)
  await expect(listen).toBeVisible()
  await listen.click()
  await page.getByRole('link', { name: 'Universidad de Ejemplo' }).click()
  await expect(page.getByRole('heading', { name: 'Formularios' })).toBeVisible()
  expect(await queued(page)).toEqual([])
})

test('a voice that sends the text to another company is not offered', async ({ page }) => {
  await withVoices(page, false)
  await choose(page, { hasVoice: true })
  await page.goto(example)
  await button(page).click()
  await expect(panel(page).getByRole('checkbox', { name: /^Línea a línea/ })).toBeVisible()
  await expect(page.getByText('Escuchar')).toHaveCount(0)
})
