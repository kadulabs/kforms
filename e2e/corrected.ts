import { expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { type Form, newForm } from '../packages/core/src/index.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

export const guide = 'Un punto por el agua y otro por avisar'
const burns = (asksEmail: boolean): Form => ({
  ...newForm(aTitle()),
  quiz: true,
  pages: [
    {
      id: 'page',
      title: 'Las quemaduras',
      blocks: [
        {
          id: 'block',
          questions: [
            {
              id: 'first',
              type: 'choice',
              label: '¿Qué va primero?',
              options: [
                { id: 'water', label: 'El agua' },
                { id: 'cream', label: 'La crema' },
              ],
              points: 1,
              answerKey: { right: ['water'], messages: { cream: 'La crema guarda el calor' } },
            },
            {
              id: 'burn',
              type: 'text',
              label: 'Alguien se quema',
              multiline: true,
              points: 2,
              answerKey: { guide },
            },
            ...(asksEmail ? [{ id: 'email', type: 'email' as const, label: 'Tu correo' }] : []),
          ],
        },
      ],
    },
  ],
})

/**
 * With an answer for each text, the last one first. Only the ones that say «agua» have the first question right. If it is
 * told, it also asks for an email, that nobody has written in these answers.
 */
export async function receive(page: Page, texts: string[], { asksEmail = false } = {}) {
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, burns(asksEmail))
  const headers = origin(page)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers,
    data: { revision: 1 },
  })
  expect(published.status()).toBe(201)
  for (const burn of texts) {
    const first = { option: burn.includes('agua') ? 'water' : 'cream' }
    // oxlint-disable-next-line no-await-in-loop -- One after another: their order is what is seen.
    const sent = await page.request.post(`/api/forms/${slug}/submissions`, {
      headers: { ...headers, 'x-forwarded-for': '198.51.125.1' },
      data: { version: 1, key: randomUUID(), answers: { first, burn } },
    })
    expect(sent.status()).toBe(201)
  }
  await page.goto(`/manage/${slug}`)
  return slug
}

export const pointsOf = (page: Page, question: string) =>
  page.getByRole('textbox', { name: `Puntos de «${question}»` })
export const scoreIn = (page: Page) => page.getByRole('group', { name: 'La nota' })
/** In the order in which they are seen, that begins in 0. */
export const openOne = async (page: Page, index: number) => {
  await page
    .getByRole('link', { name: /^\w{4}-\w{4}$/ })
    .nth(index)
    .click()
  await expect(scoreIn(page)).toBeVisible()
}
