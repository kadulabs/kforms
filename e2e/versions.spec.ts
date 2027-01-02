// What has been published of a form: what changed each time, and how to go back.
import { type APIResponse, expect, type Page, test } from '@playwright/test'
import { type Form, newForm, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

const room: Question = { id: 'room', type: 'text', label: 'Sala' }
const people: Question = { id: 'people', type: 'number', label: 'Personas' }
const formWith = (title: string, questions: Question[]): Form => ({
  ...newForm(title),
  pages: [{ id: 'p1', title: '', blocks: [{ id: 'b1', questions }] }],
})

async function done(response: Promise<APIResponse>) {
  const answered = await response
  expect(answered.ok()).toBe(true)
  return answered.json()
}
/** What the editor does when something is changed. */
async function change(page: Page, slug: string, form: Form): Promise<number> {
  const address = `/api/manage/forms/${slug}/draft`
  const { revision } = await done(page.request.get(address))
  const saved = page.request.put(address, { data: { form, revision }, headers: origin(page) })
  return (await done(saved)).revision
}
async function publishAgain(page: Page, slug: string, form: Form, note?: string) {
  const revision = await change(page, slug, form)
  const data = { revision, note }
  await done(page.request.post(`/api/manage/forms/${slug}/versions`, { data, headers: origin(page) }))
}
const changeHelp = (page: Page, slug: string, version: number, text: string) =>
  done(
    page.request.post(`/api/manage/forms/${slug}/help`, {
      data: { version, texts: [{ place: 'people.moreHelp', text }] },
      headers: origin(page),
    }),
  )
const version = (page: Page, number: number) => page.getByRole('region', { name: `Versión ${number}` })

test('a version is recovered in the editor, and nobody sees it until it is published', async ({ page }) => {
  const title = aTitle()
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, formWith(title, [room]), [])

  // What is said of it is written when it is published.
  await change(page, slug, formWith(title, [people]))
  await page.goto(`/manage/${slug}/publish`)
  await page.getByLabel('Nota sobre esta versión').fill('Ya no se elige la sala')
  await page.getByRole('button', { name: 'Publicar la versión 2' }).click()
  await expect(page.getByRole('heading', { name: 'Publicada la versión 2' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Ver las versiones' }).click()
  await expect(version(page, 2)).toContainText('En uso')
  await expect(version(page, 2)).toContainText('Ya no se elige la sala')
  await expect(version(page, 2)).toContainText('Nueva«Personas»')
  await expect(version(page, 2)).toContainText('Se quita«Sala»')
  await expect(version(page, 1)).toContainText('La primera, con una pregunta.')
  await expect(page.getByRole('button', { name: 'Recuperar la versión 2' })).toHaveCount(0)
  await expectAccessible(page)

  await page.getByRole('link', { name: 'Ver la versión 1' }).click()
  await expect(page.getByRole('heading', { name: 'Versión 1' })).toBeVisible()
  const frame = page.frameLocator('iframe')
  await frame.getByLabel('Sala').fill('La grande')
  await frame.getByRole('button', { name: 'Enviar' }).click()
  await expect(frame.getByRole('heading', { name: 'Hemos recibido tu respuesta' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Versiones' }).click()

  // Nothing is lost, so nothing is asked.
  await page.getByRole('button', { name: 'Recuperar la versión 1' }).click()
  await expect(page.getByText('El editor tiene ahora lo que decía la versión 1.')).toBeVisible()
  await expect(version(page, 1)).toContainText('En el editor')
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Deshacer', exact: true }).click()
  await expect(page.getByText('El editor vuelve a estar como antes.')).toBeVisible()
  await expect(page.getByText('sin publicar')).toHaveCount(0)

  await page.getByRole('button', { name: 'Recuperar la versión 1' }).click()
  await page.goto(`/${slug}`)
  await expect(page.getByLabel('Personas')).toBeVisible()
  await page.goto(`/manage/${slug}/versions`)
  await page.getByRole('link', { name: 'Ver qué cambia y publicar' }).click()
  await page.getByRole('button', { name: 'Publicar la versión 3' }).click()
  await expect(page.getByRole('heading', { name: 'Publicada la versión 3' })).toBeVisible()
  await page.goto(`/${slug}`)
  await expect(page.getByLabel('Sala')).toBeVisible()
})

test('what is not published is not lost without knowing it', async ({ page }) => {
  const title = aTitle()
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, formWith(title, [room]), [])
  await change(page, slug, formWith(title, [room, people]))
  await page.goto(`/manage/${slug}/versions`)
  await expect(page.getByText('En el editor hay un cambio sin publicar.')).toBeVisible()
  await page.getByRole('button', { name: 'Recuperar la versión 1' }).click()
  const question = page.getByRole('alertdialog', { name: '¿Recuperar la versión 1?' })
  await expect(question).toContainText('En el editor hay un cambio sin publicar, y se pierde.')
  await expectAccessible(page)
  await question.getByRole('button', { name: 'Recuperar' }).click()
  await expect(page.getByText('El editor vuelve a estar como la versión 1')).toBeVisible()
  await expect(question).toHaveCount(0)

  // Somebody else goes on with it.
  await change(page, slug, formWith(title, [people]))
  await page.getByRole('button', { name: 'Deshacer', exact: true }).click()
  await expect(page.getByText('No se ha deshecho: alguien ha cambiado el formulario')).toBeVisible()
  await expect(page.getByText('En el editor hay 2 cambios sin publicar.')).toBeVisible()
  await change(page, slug, formWith(title, [people, room]))
  await page.getByRole('button', { name: 'Recuperar la versión 1' }).click()
  await question.getByRole('button', { name: 'Recuperar' }).click()
  await expect(page.getByText('No se ha recuperado: alguien ha cambiado el formulario')).toBeVisible()
})

test('a change of the help is undone, and nothing else with it', async ({ page }) => {
  const title = aTitle()
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, formWith(title, [room, people]), [])
  await changeHelp(page, slug, 1, 'Sin contar a quien reserva.')
  await changeHelp(page, slug, 2, 'Sin contar a quien reserva.\n\nLos bebés tampoco cuentan.')
  await publishAgain(page, slug, {
    ...formWith(title, [
      { ...room, label: '¿Qué sala?' },
      { ...people, moreHelp: 'Sin contar a quien reserva.\n\nLos bebés tampoco cuentan.' },
    ]),
  })
  await page.goto(`/manage/${slug}/versions`)
  await expect(version(page, 2)).toContainText('AntesNo decía nada de esto')
  await expect(version(page, 2)).toContainText('Después se ha vuelto a cambiar.')
  await expect(page.getByRole('button', { name: 'Deshacer el cambio de la versión 2' })).toHaveCount(0)
  await expect(version(page, 3)).toContainText('Ahora… Los bebés tampoco cuentan.')
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Deshacer el cambio de la versión 3' }).click()
  await expect(page.getByText('La ayuda vuelve a decir lo de antes, y ya está publicada.')).toBeVisible()
  await expect(version(page, 5)).toContainText('AhoraYa no lo dice')
  await expect(version(page, 5)).toContainText('En uso')
  await page.goto(`/${slug}`)
  await expect(page.getByLabel('¿Qué sala?')).toBeVisible()
  await page.locator('summary').filter({ hasText: 'Más ayuda' }).click()
  await expect(page.getByText('Sin contar a quien reserva.')).toBeVisible()
  await expect(page.getByText('Los bebés')).toHaveCount(0)
})

test('there are pages when there are many, and each answer says which one it is of', async ({ page }) => {
  const title = aTitle()
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, formWith(title, [room]), [])
  const key = crypto.randomUUID()
  const answers = { room: 'La grande' }
  const { number } = await done(
    page.request.post(`/api/forms/${slug}/submissions`, {
      data: { version: 1, key, answers, isAnonymous: false },
      headers: { ...origin(page), 'x-forwarded-for': '198.51.100.217' },
    }),
  )
  for (let each = 2; each <= 12; each++) {
    // oxlint-disable-next-line no-await-in-loop -- Each one goes after the other.
    await publishAgain(page, slug, formWith(title, [{ ...room, label: `Sala ${each}` }]))
  }
  await page.goto(`/manage/${slug}/versions`)
  await expect(page.getByRole('heading', { name: 'Versiones 12' })).toBeVisible()
  await expect(version(page, 3)).toContainText('«Sala 3» antes decía «Sala 2».')
  const pages = page.getByRole('navigation', { name: 'Páginas de versiones' })
  await pages.getByRole('link').last().click()
  await expect(version(page, 2)).toContainText('«Sala 2» antes decía «Sala».')
  await expect(version(page, 3)).toHaveCount(0)
  await expectAccessible(page)

  await page.goto(`/manage/${slug}/submissions/${number}`)
  await expect(page.getByText('Con la versión 1 del formulario, que ya no es la de ahora.')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Ver cómo era' }).click()
  await expect(page.frameLocator('iframe').getByLabel('Sala')).toBeVisible()
  // It can be in an old link.
  await page.goto(`/manage/${slug}/versions/99`)
  await expect(page).toHaveURL(`/manage/${slug}/versions`)
})
