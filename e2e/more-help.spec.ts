import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { publish } from './survey.ts'

/** With some of it in a page, in a block and in two questions, and another question that has nothing. */
function aForm(): Form {
  const form = newForm(aTitle())
  const [page] = form.pages
  return {
    ...form,
    pages: [
      {
        ...page!,
        title: 'La estancia',
        moreHelp: 'Las dos partes se envían juntas.',
        blocks: [
          {
            id: 'where',
            title: 'Dónde',
            moreHelp: 'Vale cualquier universidad.',
            questions: [
              {
                id: 'centre',
                type: 'text',
                label: 'Centro',
                help: 'El nombre oficial.',
                moreHelp:
                  '¿Y si son dos?\nEscribe los dos:\n- El primero\n- El segundo\n\nLo dicen las bases.',
                format: {
                  moreHelp: [
                    { from: 0, to: 14, bold: true },
                    { from: 72, to: 77, link: 'https://example.org/bases' },
                  ],
                },
              },
              { id: 'country', type: 'text', label: 'País' },
            ],
          },
          {
            id: 'rules',
            questions: [
              {
                id: 'accepted',
                type: 'consent',
                label: 'Las acepto',
                help: 'Hay que volver.',
                moreHelp: 'Como muy tarde en junio.',
              },
            ],
          },
        ],
      },
    ],
  }
}

const more = (page: Page, of: string) => page.locator('summary').filter({ hasText: `Más ayuda: ${of}` })

test('who needs it opens it without leaving the form', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, aForm(), [])
  await page.goto(`/${slug}`)
  await page.getByLabel('Centro').fill('Muestra')
  const text = page.getByText('Escribe los dos:')
  await expect(text).toBeHidden()
  const before = await more(page, 'Centro').boundingBox()
  await more(page, 'Centro').click()
  await expect(text).toBeVisible()
  // What has been pressed is still there, to close it.
  expect(await more(page, 'Centro').boundingBox()).toEqual(before)
  await expect(page.locator('.more-help strong')).toHaveText('¿Y si son dos?')
  await expect(page.getByRole('listitem').filter({ hasText: 'El segundo' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'bases' })).toHaveAttribute('href', 'https://example.org/bases')
  await expect(more(page, 'País')).toHaveCount(0)
  for (const [of, says] of [
    ['La estancia', 'Las dos partes se envían juntas.'],
    ['Dónde', 'Vale cualquier universidad.'],
    ['Las acepto', 'Como muy tarde en junio.'],
  ] as const) {
    await expect(page.getByText(says)).toBeHidden()
    await more(page, of).press('Enter')
    await expect(page.getByText(says)).toBeVisible()
  }
  await expectAccessible(page)
  await more(page, 'Centro').click()
  await expect(text).toBeHidden()
  await expect(page.getByLabel('Centro')).toHaveValue('Muestra')

  // On paper there is nothing to open.
  await page.goto(`/manage/${slug}/share/paper`)
  for (const says of ['juntas.', 'cualquier universidad.', 'Escribe los dos:', 'en junio.'])
    await expect(page.getByRole('main').getByText(says)).toBeVisible()
})

test('it is written in the editor, closed until it is needed', async ({ page, isMobile }) => {
  test.skip(isMobile, 'There is no editor.')
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, aForm())
  await page.goto(`/manage/${slug}/edit`)
  const canvas = page.getByRole('region', { name: /^Página: / })
  const properties = page.locator('#properties')
  const fold = properties.locator('summary').filter({ hasText: 'Más ayuda' })
  await canvas.getByRole('button', { name: 'País. Texto' }).click()
  await expect(fold).toContainText('Sin escribir')
  await fold.click()
  const field = properties.getByRole('textbox', { name: 'Más ayuda' })
  await field.click()
  await page.keyboard.type('El país en el que está.')
  await expect(fold).toContainText('Escrita')
  await expect(canvas.locator('summary').filter({ hasText: 'Más ayuda: País' })).toBeVisible()
  await expectAccessible(page)
  await canvas.getByRole('button', { name: 'Bloque: Dónde' }).click()
  await expect(field).toBeHidden()
  await fold.click()
  await expect(field).toHaveText('Vale cualquier universidad.')
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()

  // It is another text to translate, and it is part of what changes.
  const { form } = await (await page.request.get(`/api/manage/forms/${slug}/draft`)).json()
  expect(form.pages[0].blocks[0].questions[1].moreHelp).toBe('El país en el que está.')
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByText('Publicada la versión 1')).toBeVisible()
  await page.goto(`/${slug}`)
  await more(page, 'País').click()
  await expect(page.getByText('El país en el que está.')).toBeVisible()
})
