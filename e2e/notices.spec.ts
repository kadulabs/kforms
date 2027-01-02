// What is said to somebody because of what they have answered, and what does not let them go on.
import { expect, type Page, test } from '@playwright/test'
import { type Block, newForm, newQuestion, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const warning: Block = {
  id: 'quotes',
  title: 'Hacen falta tres presupuestos',
  description: 'Adjúntalos al final.',
  notice: 'warning',
  showIf: { question: 'cost', min: 1000 },
  questions: [],
}
const stop: Block = {
  id: 'staff-only',
  title: 'Estas ayudas son para el personal',
  description: 'Mira las becas de tu facultad.',
  notice: 'stop',
  showIf: { question: 'staff', answers: ['no'] },
  questions: [],
}

function grants(...notices: Block[]) {
  const form = newForm(aTitle())
  const [page] = form.pages
  page!.title = 'El viaje'
  page!.blocks[0]!.questions = [
    { ...newQuestion('yes-no'), id: 'staff', label: '¿Trabajas en la universidad?' },
    { ...newQuestion('number'), id: 'cost', label: '¿Cuánto cuesta?', unit: '€' },
  ] as Question[]
  page!.blocks.push(...notices)
  form.pages.push({
    id: 'reasons',
    title: 'Los motivos',
    blocks: [
      { id: 'why', questions: [{ ...newQuestion('text'), id: 'reason', label: '¿Por qué?' } as Question] },
    ],
  })
  return form
}

test('it warns, and does not let somebody go on until the answer is another one', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, grants(warning, stop), [])
  await page.goto(`/${slug}`)
  const quotes = page.getByRole('region', { name: 'Aviso Hacen falta tres presupuestos' })
  const wall = page.getByRole('region', { name: 'Así no se puede enviar Estas ayudas son para el personal' })
  const next = page.getByRole('button', { name: 'Siguiente' })
  await page.getByLabel('¿Cuánto cuesta?').fill('1200')
  await expect(quotes).toBeVisible()
  await expect(wall).toHaveCount(0)
  // All of it is said, and not only that there is something else.
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Aviso. Hacen falta tres presupuestos. Adjúntalos al final.' }),
  ).toHaveCount(1)
  await page.getByRole('radio', { name: 'No' }).check()
  await expect(wall).toBeVisible()
  await expectAccessible(page)
  await next.click()
  await expect(wall).toBeFocused()
  await expect(page).not.toHaveURL(/step=2/)
  await page.goto(`/${slug}?step=2`)
  await expect(page.getByRole('heading', { name: 'El viaje' })).toBeVisible()

  await page.getByRole('radio', { name: 'Sí' }).check()
  await expect(wall).toHaveCount(0)
  await expect(quotes).toBeVisible()
  await next.click()
  await expect(page.getByLabel('¿Por qué?')).toBeVisible()

  await page.goto(`/manage/${slug}/share/paper`)
  await expect(page.getByText('Lee esto sólo si en la 1 has marcado «No».')).toBeVisible()
  await expect(page.getByText('Así no se puede enviar')).toBeVisible()
})

test('it is not let in by the API either', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, grants(stop), [])
  const send = async (isStaff: boolean) => {
    const response = await page.request.post(`/api/forms/${slug}/submissions`, {
      headers: { ...origin(page), 'x-forwarded-for': '198.51.100.166' },
      data: { version: 1, key: crypto.randomUUID(), answers: { staff: isStaff } },
    })
    return response.status()
  }
  expect([await send(false), await send(true)]).toEqual([422, 201])
})

const properties = (page: Page) => page.getByRole('main').locator('#properties')

test.describe('in a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'It is edited in a computer')

  test('to make a block say that something cannot be sent', async ({ page }) => {
    await openAs(page, 'ines', '/manage')
    const slug = await createForm(page, grants({ id: 'staff-only', questions: [] }))
    await page.goto(`/manage/${slug}/edit`)
    const form = page.getByRole('region', { name: /^Página: / })
    await form.getByRole('button', { name: 'Bloque: Bloque sin título' }).last().click()
    const fields = properties(page)
    await fields.getByLabel('Qué es').selectOption('Un aviso que no deja enviar')
    await expect(form.getByText('Así no se puede enviar')).toBeVisible()
    await expect(form.getByText('No deja enviar a nadie: di con qué respuestas aparece')).toBeVisible()
    await expectAccessible(page)
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()

    // Until it says something, and to whom, it cannot be published.
    await page.goto(`/manage/${slug}/publish`)
    await expect(page.getByText('Es un aviso y no dice nada: ponle un título')).toBeVisible()
    await page
      .getByRole('link')
      .filter({ hasText: 'No deja enviar a nadie' })
      .or(page.getByRole('listitem').filter({ hasText: 'No deja enviar a nadie' }).getByRole('link'))
      .first()
      .click()
    await expect(fields.getByLabel('Qué es')).toBeFocused()
    await fields.getByLabel('Título').fill('Son para el personal')
    await fields.getByRole('checkbox', { name: 'Aparece sólo si…' }).check()
    await fields.getByLabel('La pregunta').selectOption('¿Trabajas en la universidad?')
    await fields.getByRole('checkbox', { name: 'No', exact: true }).check()
    await expect(form.getByText('Sólo si ¿Trabajas en la universidad? es No')).toBeVisible()
    await expect(form.getByText('No deja enviar a nadie')).toHaveCount(0)
    await expectAccessible(page)
  })
})
