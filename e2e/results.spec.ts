import { expect, type Page, test } from '@playwright/test'
import type { Progress, SubmissionTable } from '../packages/api/src/index.ts'
import { type Form, newForm, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'
import { answersOf, items, library, publish, send } from './survey.ts'

const part = (page: Page, name: string) => page.getByRole('article', { name, exact: true })
const row = (page: Page, question: string, name: string) =>
  part(page, question).getByRole('row').filter({ hasText: name })
const change = (page: Page) => part(page, '¿Qué cambiarías?')

test('what all of them say, question by question', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(
    page,
    library(),
    Array.from({ length: 12 }, (_, index) => answersOf(index)),
  )
  await page.goto(`/manage/${slug}`)
  await page.getByRole('link', { name: 'Resumen' }).click()
  await expect(page).toHaveURL(`/manage/${slug}/results`)
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('12 respuestas')
  await expect(page.getByText('Suelen tardar 5 min')).toBeVisible()
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(['Sobre ti', 'Cómo la usas', 'Tu opinión'])
  await expectAccessible(page)

  await expect(row(page, '¿Qué haces en la universidad?', 'Estudio un grado')).toContainText(/3\s*25\s%/)
  await expect(part(page, '¿Qué haces en la universidad?').getByText('Otra cosa 6')).toBeVisible()
  await expect(row(page, '¿Para qué sueles ir?', 'Sacar libros')).toContainText(/6\s*50\s%/)
  await expect(part(page, '¿Cuántas horas pasas en ella a la semana?')).toContainText(/de media.*Máximo28/)
  await expect(part(page, '¿Cuándo fuiste por última vez?')).toContainText('Cada columna es una semana')
  await expect(part(page, '¿Cómo la valoras?')).toContainText(/de 5, de media\s*3,5/)
  await expect(row(page, '¿La recomendarías?', 'Promotores')).toContainText('9 y 10')
  await expect(row(page, '¿Hasta qué punto estás de acuerdo?', 'El silencio')).toContainText('100 %')
  await expect(row(page, '¿Qué mejorarías primero?', 'Las sillas')).toContainText('3,0')
  await expect(part(page, '¿Algo más?')).toContainText('Nadie la ha respondido')

  // Only the last ones, and the way to all of them.
  await expect(change(page).getByRole('listitem')).toHaveCount(5)
  await change(page).getByRole('link', { name: 'Ver las 12' }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('¿Qué cambiarías?')
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(12)
  await expectAccessible(page)
  const link = page.getByRole('link', { name: /^Respuesta / }).first()
  const number = (await link.textContent())!
  await link.click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(number)
  await expect(page.getByText('Más enchufes en la planta 11')).toBeVisible()
})

test('what is no longer in the form, or is answered in another way, goes on its own', async ({ page }) => {
  const form = newForm(aTitle())
  const [block] = form.pages[0]!.blocks
  block!.questions = [
    { id: 'where', type: 'choice', label: '¿Dónde?', options: items('En el norte', 'En el sur') },
    { id: 'phone', type: 'text', label: 'Teléfono' },
    { id: 'rating', type: 'rating', label: 'Valóralo', levels: 5 },
  ] as Question[]
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, form, [{ where: { option: 'o1' }, phone: '600 000 000', rating: 5 }])
  block!.questions = [
    {
      id: 'where',
      type: 'choice',
      label: '¿Dónde lo recoges?',
      options: items('En el norte', 'En el sur').slice(1),
    },
    { id: 'rating', type: 'rating', label: 'Valóralo', levels: 10 },
  ] as Question[]
  const headers = origin(page)
  const saved = await page.request.put(`/api/manage/forms/${slug}/draft`, {
    data: { form, revision: 1 },
    headers,
  })
  expect(saved.status()).toBe(200)
  const { revision } = await saved.json()
  await page.request.post(`/api/manage/forms/${slug}/versions`, { data: { revision }, headers })
  await send(page, slug, [{ where: { option: 'o2' }, rating: 9 }], 2)

  await page.goto(`/manage/${slug}/results`)
  await expect(page.getByRole('heading', { level: 4 })).toHaveText([
    '¿Dónde lo recoges?',
    'Valóralo',
    'Teléfono',
    'Valóralo',
  ])
  await expect(row(page, '¿Dónde lo recoges?', 'En el norte')).toContainText('(ya no está)')
  const gone = page.getByRole('region', { name: 'Ya no están en el formulario' })
  await expect(gone.getByText('de 5')).toBeVisible()
  await expect(gone.getByText('600 000 000')).toBeVisible()
  await expectAccessible(page)
})

test('without answers, how to get them', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, library(), [])
  await page.goto(`/manage/${slug}/results`)
  await expect(page.getByRole('heading', { name: 'Todavía no ha llegado ninguna respuesta' })).toBeVisible()
  await expectAccessible(page)
  // An old link to a question that does not exist.
  await page.goto(`/manage/${slug}/results/nothing`)
  await expect(page).toHaveURL(`/manage/${slug}/results`)
})

/** As if they had arrived on other days. The rest of what it says is real. */
async function pretendProgress(page: Page, slug: string, progress: Progress) {
  await page.route(`**/api/manage/forms/${slug}/results`, async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, json: { ...(await response.json()), progress } })
  })
}
const day = (index: number) => `2027-01-${11 + index}`
const daysFrom = (counts: number[]): Progress['arrivals'] => ({
  kind: 'days',
  min: day(0),
  max: day(counts.length - 1),
  unit: 'day',
  groups: counts.map((count, index) => ({ from: day(index), to: day(index), count })),
})

test('when they have arrived, after the questions', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, library(), [answersOf(1), answersOf(2), answersOf(3)])
  await page.goto(`/manage/${slug}/results`)
  const arrivals = page.getByRole('region', { name: 'Cuándo han llegado' })
  await expect(page.getByRole('heading', { level: 3 })).toHaveCount(3)
  // All of them on the same day: it is already said above.
  await expect(arrivals).toHaveCount(0)
  await pretendProgress(page, slug, { arrivals: daysFrom([2, 0, 1]) })
  await page.reload()
  await expect(page.getByRole('heading', { level: 3 })).toHaveText([
    'Sobre ti',
    'Cómo la usas',
    'Tu opinión',
    'Cuándo han llegado',
  ])
  await expect(arrivals.getByRole('row').filter({ hasText: '11 ene' })).toContainText('2')
  await expectAccessible(page)
})

test('how the requests go, before what they say', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const form: Form = {
    ...newForm(aTitle()),
    request: true,
    requestStates: [
      { id: 'committee', kind: 'reviewing', label: 'En la comisión' },
      { id: 'accepted', kind: 'accepted', label: 'Concedida' },
    ],
  }
  form.pages[0]!.blocks[0]!.questions = [{ id: 'why', type: 'text', label: 'Para qué' } as Question]
  const slug = await publish(
    page,
    form,
    ['Un congreso', 'Un curso', 'Un viaje'].map((why) => ({ why })),
  )
  await page.goto(`/manage/${slug}/results`)
  const progress = page.getByRole('region', { name: 'Cómo van' })
  const box = (name: string) => progress.getByRole('article', { name })
  await expect(box('En qué estado están').getByRole('row').filter({ hasText: 'Recibida' })).toContainText('3')
  await expect(box('En qué estado están')).toContainText('Faltan 3 por revisar.')
  await expect(box('Cuánto se tarda en resolver')).toContainText(
    'Todavía no se ha aceptado ni denegado ninguna.',
  )
  await expect(box('Si se resuelven al ritmo al que llegan')).toHaveCount(0)
  await expectAccessible(page)

  await box('En qué estado están').getByRole('link', { name: 'Revisarlas' }).click()
  await expect(page).toHaveURL(`/to-review?form=${slug}`)
  const { submissions } = (await (
    await page.request.get(`/api/manage/forms/${slug}/submissions`)
  ).json()) as SubmissionTable
  const accept = await page.request.put(
    `/api/manage/forms/${slug}/submissions/${submissions[0]!.number}/state`,
    { headers: origin(page), data: { from: 'received', state: 'accepted' } },
  )
  expect(accept.ok()).toBe(true)
  await page.goto(`/manage/${slug}/results`)
  await expect(box('En qué estado están').getByRole('row').filter({ hasText: 'Concedida' })).toContainText(
    '1',
  )
  await expect(box('En qué estado están')).toContainText('Faltan 2 por revisar.')
  await expect(box('Cuánto se tarda en resolver')).toContainText('Se resolvió el mismo día.')
  await expectAccessible(page)

  await pretendProgress(page, slug, {
    arrivals: daysFrom([2, 1, ...Array<number>(12).fill(0)]),
    requests: {
      states: [
        { id: 'received', kind: 'received', count: 1 },
        { id: 'accepted', kind: 'accepted', label: 'Concedida', count: 2 },
      ],
      toReview: 1,
      waiting: 3,
      resolved: {
        total: 2,
        groups: [0, 1, 1, ...Array<number>(11).fill(0)],
        days: {
          kind: 'numbers',
          average: 1.5,
          median: 1.5,
          min: 1,
          max: 2,
          groups: [
            { from: 1, to: 1, count: 1 },
            { from: 2, to: 2, count: 1 },
          ],
        },
      },
    },
  })
  await page.reload()
  await expect(box('En qué estado están')).toContainText('Falta 1 por revisar. Llegó hace 3 días laborables.')
  await expect(box('Cuánto se tarda en resolver')).toContainText(/días laborables de media\s*1,5/)
  // With the most columns that there can be, they still fit in a phone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  const pace = box('Si se resuelven al ritmo al que llegan')
  await expect(pace.getByRole('heading', { level: 5 })).toHaveText(['Llegan', 'Se resuelven'])
  await expect(pace.getByRole('table', { name: 'Se resuelven' }).getByRole('row').nth(3)).toContainText('1')
  await expectAccessible(page)
})

test('only the ones that say something, that is pressed in the charts', async ({ page, isMobile }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(
    page,
    library(),
    Array.from({ length: 12 }, (_, index) => answersOf(index)),
  )
  await page.goto(`/manage/${slug}/results`)
  const title = page.getByRole('heading', { level: 2 })
  const narrow = page.getByRole('region', { name: 'Qué respuestas se cuentan' })
  const role = part(page, '¿Qué haces en la universidad?')
  await expect(narrow.getByText(/^Pulsa una opción de un gráfico/)).toBeVisible()
  await expectAccessible(page)

  const degree = role.getByRole('button', { name: 'Estudio un grado' })
  await expect(degree).toHaveAttribute('aria-pressed', 'false')
  await degree.click()
  await expect(title).toHaveText('3 de 12 respuestas')
  await expect(degree).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/\?only=role\.o1$/)
  // In the question itself, the rest is still there to be compared and to be chosen.
  await expect(row(page, '¿Qué haces en la universidad?', 'Estudio un grado')).toContainText(/3\s*25\s%/)
  await expect(change(page).getByRole('listitem')).toHaveCount(3)
  // What is seen in them is not what would be presented or published.
  await expect(page.getByRole('link', { name: 'Presentar' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Publicar los resultados' })).toHaveCount(0)
  await expectAccessible(page)

  // Somebody who would not recommend it, and why.
  await part(page, '¿La recomendarías?').getByRole('button', { name: 'Detractores' }).click()
  await expect(narrow.getByRole('button', { name: /^Quitar ¿La recomendarías\?: Detractores/ })).toBeVisible()
  await expect(title).toHaveText('2 de 12 respuestas')
  await expect(change(page).getByRole('listitem')).toHaveCount(2)
  // At the end of the page, what is counted is still said.
  await page.getByText('Hecho con Kadu Forms').scrollIntoViewIfNeeded()
  await expect(page.getByRole('button', { name: 'Quitar filtros' })).toBeInViewport()
  await expectAccessible(page)
  await page.goBack()
  await expect(title).toHaveText('3 de 12 respuestas')
  await narrow.getByRole('button', { name: /^Quitar ¿Qué haces/ }).click()
  await expect(title).toHaveText('12 respuestas')
  await expect(narrow.getByRole('combobox', { name: 'Fechas' })).toBeFocused()

  // One just after the other, without waiting until they are counted.
  await part(page, '¿Cómo la valoras?').getByRole('button', { name: '2', exact: true }).click()
  await part(page, '¿Cómo la valoras?').getByRole('button', { name: '3', exact: true }).click()
  await expect(narrow.getByRole('button', { name: 'Quitar ¿Cómo la valoras?: 2 y 3' })).toBeVisible()
  await expect(title).toHaveText('6 de 12 respuestas')
  await change(page).getByRole('link', { name: 'Ver las 6' }).click()
  await expect(page.getByText(/^Sólo lo que han escrito quienes cumplen/)).toBeVisible()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(6)
  await page.getByRole('link', { name: 'Volver al resumen' }).click()
  await expect(title).toHaveText('6 de 12 respuestas')
  await page.getByRole('button', { name: 'Quitar filtros' }).click()
  await expect(title).toHaveText('12 respuestas')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  // With the keyboard, and it stays where it was.
  test.skip(isMobile, 'It has no keyboard')
  await degree.focus()
  await page.keyboard.press('Space')
  await expect(title).toHaveText('3 de 12 respuestas')
  await expect(degree).toBeFocused()
})

test('only the ones of some days', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(page, library(), [answersOf(1), answersOf(2)])
  await page.goto(`/manage/${slug}/results`)
  const title = page.getByRole('heading', { level: 2 })
  const narrow = page.getByRole('region', { name: 'Qué respuestas se cuentan' })
  const when = narrow.getByRole('combobox', { name: 'Fechas' })
  await when.selectOption('Últimos 7 días')
  await expect(title).toHaveText('2 de 2 respuestas')
  await page.reload()
  await expect(when).toHaveValue('7')
  await when.selectOption('Entre dos fechas')
  await narrow.getByLabel('Desde').fill('2026-01-01')
  await narrow.getByLabel('Hasta').fill('2026-02-28')
  await expect(title).toHaveText('0 de 2 respuestas')
  await expect(page).toHaveURL(/\?from=2026-01-01&to=2026-02-28$/)
  await expect(change(page)).toContainText('Nadie la ha respondido')
  await expectAccessible(page)
  await page.reload()
  await expect(narrow.getByLabel('Hasta')).toHaveValue('2026-02-28')
  await narrow.getByLabel('Hasta').fill('')
  await expect(title).toHaveText('2 de 2 respuestas')
  await when.selectOption('Todas')
  await expect(title).toHaveText('2 respuestas')
  await expect(narrow.getByLabel('Desde')).toHaveCount(0)
})

test('what each group says, one beside the other', async ({ page }) => {
  await openAs(page, 'ines', '/manage')
  const slug = await publish(
    page,
    library(),
    Array.from({ length: 12 }, (_, index) => answersOf(index)),
  )
  await page.goto(`/manage/${slug}/results`)
  const title = page.getByRole('heading', { level: 2 })
  const narrow = page.getByRole('region', { name: 'Qué respuestas se cuentan' })
  const by = narrow.getByRole('combobox', { name: 'Comparar según' })
  await by.selectOption('¿Qué haces en la universidad?')
  await expect(page).toHaveURL(/\?by=role$/)
  await expect(title).toHaveText('12 respuestas')
  await expect(page.getByRole('link', { name: 'Presentar' })).toHaveCount(0)

  const rating = part(page, '¿Cómo la valoras?')
  await expect(rating.getByRole('columnheader')).toHaveText([
    '¿Qué haces en la universidad?',
    '1',
    '2',
    '3',
    '4',
    '5',
    'Media',
    'Personas',
  ])
  // A 5, a 2 and a 4.
  const degree = row(page, '¿Cómo la valoras?', 'Estudio un grado')
  await expect(degree.getByRole('cell')).toHaveText(
    [/^0\s%/, /^33\s%/, /^0\s%/, /^33\s%/, /^33\s%/, /^3,7/, /^3/],
    { useInnerText: false },
  )
  await expect(row(page, '¿La recomendarías?', 'Estudio un grado')).toContainText('−33')
  await expect(part(page, '¿Para qué sueles ir?')).toContainText('Se podían marcar varias')
  const hours = part(page, '¿Cuántas horas pasas en ella a la semana?')
  await expect(hours.getByRole('columnheader')).toHaveText([
    '¿Qué haces en la universidad?',
    'Media',
    'En total',
    'Personas',
  ])
  // The same question, and what cannot be compared, are as always.
  await expect(row(page, '¿Qué haces en la universidad?', 'Estudio un grado')).toContainText(/3\s*25\s%/)
  await expect(change(page).getByRole('listitem')).toHaveCount(5)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await expectAccessible(page)

  // Together with a filter, that can be taken away without stopping to compare.
  await part(page, '¿Qué haces en la universidad?').getByRole('button', { name: 'Estudio un grado' }).click()
  await expect(title).toHaveText('3 de 12 respuestas')
  await expect(rating.getByRole('rowheader')).toHaveCount(1)
  await page.getByRole('button', { name: 'Quitar filtros' }).click()
  await expect(title).toHaveText('12 respuestas')
  await expect(rating.getByRole('rowheader')).toHaveCount(4)
  await by.selectOption('Nada')
  await expect(page).toHaveURL(/\/results$/)
  await expect(page.getByRole('link', { name: 'Presentar' })).toBeVisible()
})
