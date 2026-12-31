import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { heading, send } from './settings.ts'
import { openAs } from './sign-in.ts'

const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
/** A form of eight questions in a block, that is published when the test wants. */
async function openEditor(page: Page) {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.title = 'La prueba'
  form.pages[0]!.blocks[0]!.questions = letters.map((label) => ({ ...newQuestion('text'), label }))
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  return slug
}
async function openAsAnyone(page: Page, slug: string) {
  const other = await (await page.context().browser()!.newContext()).newPage()
  await other.goto(`/${slug}`)
  return other
}
const orderIn = async (page: Page) => {
  await expect(page.locator('.questions .question__label')).toHaveCount(letters.length)
  return (await page.locator('.questions .question__label').allTextContents()).join('')
}

test('each person sees the questions in another order', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'It is edited in a computer')
  const slug = await openEditor(page)
  await page.getByRole('button', { name: 'Bloque: La prueba' }).click()
  await page.getByRole('checkbox', { name: /^Preguntas en orden aleatorio/ }).check()
  await expect(page.locator('.block__order')).toHaveText('En orden aleatorio')
  await page.getByRole('button', { name: /^A\. / }).click()
  await page.getByRole('checkbox', { name: /^Siempre en su sitio/ }).check()
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
  expect(await orderIn(page)).toBe(letters.join(''))
  await expectAccessible(page)
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByText('Publicada la versión 1')).toBeVisible()

  const orders = new Set<string>()
  for (let people = 0; people < 4; people += 1) {
    const other = await openAsAnyone(page, slug)
    const order = await orderIn(other)
    expect(order[0]).toBe('A')
    expect([...order].toSorted()).toEqual(letters)
    await other.reload()
    expect(await orderIn(other)).toBe(order)
    orders.add(order)
    if (people > 0) continue
    // What is written goes with its question, and comes back with it.
    for (const letter of letters) await other.getByRole('textbox', { name: letter }).fill(`La ${letter}`)
    await other.reload()
    expect(await orderIn(other)).toBe(order)
    await expect(other.getByRole('textbox', { name: 'F' })).toHaveValue('La F')
    await expectAccessible(other)
    await send(other)
    await expect(heading(other)).toHaveText('Hemos recibido tu respuesta')
  }
  expect(orders.size).toBeGreaterThan(1)

  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('row').nth(1)).toContainText(letters.map((letter) => `La ${letter}`).join(''))
})

test('with a time limit, it is the same one in another browser', async ({ page, browser }) => {
  const form = newForm(aTitle())
  Object.assign(form.pages[0]!.blocks[0]!, {
    shuffle: true,
    questions: letters.map((label) => ({ ...newQuestion('text'), label })),
  })
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const headers = origin(page)
  await page.request.post(`/api/manage/forms/${slug}/versions`, { data: { revision: 1 }, headers })
  const data = { timeLimit: 30, needsAccount: true }
  await page.request.patch(`/api/manage/forms/${slug}`, { data, headers })
  await page.goto(`/${slug}`)
  await page.getByRole('button', { name: 'Empezar' }).click()
  const order = await orderIn(page)
  const another = await (await browser.newContext()).newPage()
  await openAs(another, 'ines', '/manage')
  await expect(another.getByRole('heading', { name: 'Mis formularios' })).toBeVisible()
  await another.goto(`/${slug}`)
  expect(await orderIn(another)).toBe(order)
})
