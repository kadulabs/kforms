import { expect, type Page, test } from '@playwright/test'
import { newForm, newQuestion } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { emailTo } from './mailbox.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

const publishOne = async (page: Page) => {
  const form = newForm(aTitle())
  form.contact = 'aulas@example.org'
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), label: 'Aula' }]
  const slug = await createForm(page, form)
  const headers = origin(page)
  await page.request.post(`/api/manage/forms/${slug}/versions`, { data: { revision: 1 }, headers })
  return { slug, title: form.title }
}
const said = (page: Page, text: string | RegExp) => page.getByRole('group', { name: text })
const people = (page: Page) => page.getByRole('list', { name: /^Quién puede entrar/ }).getByRole('listitem')

test('to hand over a form to somebody, that accepts it', async ({ page, browser }) => {
  await openAs(page, 'ines', '/manage')
  const { slug, title } = await publishOne(page)
  await page.goto(`/manage/${slug}/members`)
  await page.getByRole('link', { name: 'Pasarlo a otra persona' }).click()
  await expect(page.getByRole('heading', { name: 'Pasar el formulario' })).toBeVisible()
  await expectAccessible(page)
  const to = page.getByRole('combobox', { name: 'A quién' })
  const ask = page.getByRole('button', { name: 'Pedir que lo acepte' })
  for (const [written, problem] of [
    ['', /Escribe el correo de una persona, o el nombre de un grupo/],
    ['Marcos', /No ha entrado nadie de un grupo que se llame «Marcos»/],
    ['marcos@', /Escribe un correo completo/],
    ['Ines@example.org', /El formulario ya es tuyo/],
  ] as const) {
    await to.fill(written)
    await ask.click()
    await expect(to).toHaveAccessibleDescription(problem)
    await expect(to).toBeFocused()
  }
  await expectAccessible(page)
  await to.fill('marcos@example.org')
  await page.getByRole('radio', { name: /^Ver las respuestas/ }).check()
  await to.press('Enter')
  await expect(said(page, /Se lo has pedido a marcos@example.org. Le llegará un correo/)).toBeFocused()
  await expect(page.getByText(/^Has pedido a .+ que se quede con el formulario/)).toBeVisible()
  await expectAccessible(page)

  const { Text } = await emailTo('marcos@example.org', title)
  expect(Text).toContain('Inés Robledo quiere que te quedes con')
  const { pathname } = new URL(/https?:\/\/\S+/.exec(Text)![0])
  const other = await (await browser.newContext()).newPage()
  await openAs(other, 'marcos', pathname)
  await expect(other.getByRole('heading', { name: '¿Te quedas con este formulario?' })).toBeVisible()
  await expect(other.getByText('Inés Robledo podrá seguir viendo las respuestas')).toBeVisible()
  await expect(other.getByText('aulas@example.org')).toBeVisible()
  await expectAccessible(other)
  await other.getByRole('link', { name: 'Mis formularios' }).first().click()
  await other.getByRole('link', { name: `Verlo «${title}»` }).click()
  await other.getByRole('button', { name: 'Quedármelo' }).click()
  await expect(said(other, `«${title}» ya es tuyo. Mira quién puede entrar`)).toBeFocused()
  await expectAccessible(other)
  await other.getByRole('link', { name: 'Ver quién entra' }).click()
  await expect(people(other).first()).toContainText('Marcos Vidal')
  await expect(people(other).first()).toContainText('Es tuyo')

  await page.reload()
  await expect(page.getByText(/^Es de Marcos Vidal/)).toBeVisible()
  await expect(
    page.getByRole('navigation', { name: 'Este formulario' }).getByRole('link', { name: 'Ajustes' }),
  ).toHaveCount(0)
  await other.goto(pathname)
  await expect(other.getByRole('heading', { name: 'Ya no se puede aceptar' })).toBeVisible()
  await expectAccessible(other)
})

test('who is asked can say no, and who asks can cancel it', async ({ page, browser }) => {
  await openAs(page, 'ines', '/manage')
  const { slug, title } = await publishOne(page)
  const handOver = () =>
    page.request.put(`/api/manage/forms/${slug}/handover`, {
      data: { email: 'marcos@example.org', roleAfter: 'editor' },
      headers: origin(page),
    })
  await handOver()
  const other = await (await browser.newContext()).newPage()
  await openAs(other, 'marcos', `/handover/${slug}`)
  await other.getByRole('button', { name: 'No, gracias' }).click()
  await expect(said(other, `Has dicho que no. «${title}» sigue siendo de Inés Robledo.`)).toBeFocused()
  await page.goto(`/manage/${slug}/members`)
  await expect(page.getByText(/ha dicho que no se queda con el formulario. Sigue siendo tuyo/)).toBeVisible()
  await expectAccessible(page)

  await handOver()
  await page.reload()
  await page.getByRole('button', { name: 'Cancelar la petición' }).click()
  await expect(said(page, /Has cancelado la petición/)).toBeFocused()
  await expect(page.getByRole('link', { name: 'Pasarlo a otra persona' })).toBeVisible()
  await other.goto(`/handover/${slug}`)
  await expect(other.getByRole('heading', { name: 'Ya no se puede aceptar' })).toBeVisible()
})

test('to its own group, nobody has to accept it, but it is asked', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const { slug, title } = await publishOne(page)
  await page.goto(`/manage/${slug}/members/handover`)
  const to = page.getByRole('combobox', { name: 'A quién' })
  await to.fill('Form-Creators')
  await expect(to).toHaveAccessibleDescription(/Tú estás en él, así que nadie lo tiene que aceptar/)
  await expect(page.getByRole('radio')).toHaveCount(0)
  await page.getByRole('button', { name: 'Pasarlo' }).click()
  const asked = page.getByRole('alertdialog', { name: '¿Pasar el formulario a «form-creators»?' })
  await expect(asked.getByRole('button', { name: 'Cancelar' })).toBeFocused()
  await expectAccessible(page)
  await asked.getByRole('button', { name: 'Pasarlo' }).click()
  await expect(said(page, `«${title}» ya es de «form-creators».`)).toBeFocused()
  await expect(people(page)).toHaveText([/form-creators.*Es de tu grupo/])
  await expect(page.getByText(/Cualquiera que esté en ese grupo, como tú/)).toBeVisible()
  await expectAccessible(page)
  await page.goto('/manage')
  const row = page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: title }) })
  await expect(row).toContainText('Tu grupo')

  // And back, for itself.
  await page.goto(`/manage/${slug}/members/handover`)
  await to.fill('ines@example.org')
  await page.getByRole('button', { name: 'Pasarlo' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Pasarlo' }).click()
  await expect(said(page, `«${title}» ya es sólo tuyo.`)).toBeFocused()
  await expect(people(page)).toHaveText([/Inés Robledo.*Es tuyo/])
})
