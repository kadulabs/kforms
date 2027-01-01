import { expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

/** Two submissions of a form of Inés, with the page of the first one open. */
async function receive(page: Page) {
  const form = newForm(aTitle())
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'room', label: 'Aula' }]
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const headers = origin(page)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers,
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  const send = async (room: string) => {
    const sent = await page.request.post(`/api/forms/${slug}/submissions`, {
      headers: { ...headers, 'x-forwarded-for': '198.51.182.2' },
      data: { version: 1, key: randomUUID(), answers: { room }, isAnonymous: false },
    })
    expect(sent.status()).toBe(201)
    return ((await sent.json()) as { number: string }).number
  }
  const [number, other] = [await send('Aula 1'), await send('Aula 2')]
  const open = (which: string) => page.goto(`/manage/${slug}/submissions/${which}`)
  await open(number)
  return { slug, number, other, open }
}
const notes = (page: Page) => page.getByRole('region', { name: 'Notas internas' })

test('something is written down of a submission, and it is found in the table', async ({ page }) => {
  const { slug, number, other } = await receive(page)
  await notes(page).getByRole('button', { name: 'Añadir una nota' }).click()
  await expect(notes(page).getByLabel('Nota')).toBeFocused()
  await expectAccessible(page)
  await notes(page).getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(page.getByText('Escribe la nota.')).toBeVisible()
  await expect(notes(page).getByLabel('Nota')).toBeFocused()
  await notes(page).getByLabel('Nota').fill('He llamado: viene el martes.')
  await notes(page).getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(notes(page).getByRole('listitem')).toContainText(['He llamado: viene el martes.'])
  await expect(notes(page).getByRole('listitem')).toContainText(['Tú'])
  await expect(notes(page).getByRole('button', { name: 'Añadir una nota' })).toBeFocused()
  await expectAccessible(page)

  await page.goto(`/manage/${slug}`)
  await expect(page.getByRole('row').filter({ hasText: number })).toContainText('1 nota interna')
  await expect(page.getByRole('row').filter({ hasText: other })).not.toContainText('nota interna')
  await expectAccessible(page)
})

test('what has been begun is there when somebody comes back', async ({ page }) => {
  await receive(page)
  await notes(page).getByRole('button', { name: 'Añadir una nota' }).click()
  await notes(page).getByLabel('Nota').fill('Preguntar a')
  const others = page.getByRole('navigation', { name: 'Otras respuestas' })
  await others.getByRole('link', { name: 'Anterior' }).click()
  await expect(page.getByText('Aula 2')).toBeVisible()
  await expect(notes(page).getByLabel('Nota')).toBeHidden()
  await others.getByRole('link', { name: 'Siguiente' }).click()
  await expect(notes(page).getByLabel('Nota')).toHaveValue('Preguntar a')
  await notes(page).getByRole('button', { name: 'Cancelar' }).click()
  await expect(notes(page).getByRole('button', { name: 'Añadir una nota' })).toBeFocused()
  await notes(page).getByRole('button', { name: 'Añadir una nota' }).click()
  await expect(notes(page).getByLabel('Nota')).toHaveValue('')
})

test('a note that is not right is removed', async ({ page }) => {
  await receive(page)
  for (const text of ['La primera', 'La de otra persona']) {
    await notes(page).getByRole('button', { name: 'Añadir una nota' }).click()
    await notes(page).getByLabel('Nota').fill(text)
    await notes(page).getByRole('button', { name: 'Añadir', exact: true }).click()
    await expect(notes(page).getByText(text)).toBeVisible()
  }
  // The last one goes first.
  await expect(notes(page).getByRole('listitem')).toContainText(['La de otra persona', 'La primera'])
  await notes(page)
    .getByRole('listitem')
    .filter({ hasText: 'La de otra persona' })
    .getByRole('button', { name: 'Quitar' })
    .click()
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toContainText('¿Quitar esta nota?')
  await expect(dialog).toContainText('La de otra persona')
  await expectAccessible(page)
  await dialog.getByRole('button', { name: 'Quitar' }).click()
  await expect(notes(page).getByRole('listitem')).toHaveCount(1)
  await expect(notes(page).getByRole('button', { name: 'Añadir una nota' })).toBeFocused()
})
