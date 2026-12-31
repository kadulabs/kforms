import { expect, type Page, test } from '@playwright/test'
import { type Form, newForm, type Question } from '../packages/core/src/index.ts'
import { expectAccessible } from './accessible.ts'
import { aTitle, createForm, origin } from './new-form.ts'
import { openAs } from './sign-in.ts'

const items = (...labels: string[]) => labels.map((label, index) => ({ id: `o${index + 1}`, label }))

const about: Question[] = [
  {
    id: 'role',
    type: 'choice',
    label: '¿Qué haces en la universidad?',
    options: [
      ...items('Estudio un grado', 'Estudio un máster', 'Doy clase o investigo'),
      { id: 'other', label: 'Otro', asksWhich: true },
    ],
  },
  {
    id: 'studies',
    type: 'choice',
    label: '¿Qué estudias?',
    options: items(...Array.from({ length: 16 }, (_, index) => `Grado ${index + 1}`)),
  },
]
const use: Question[] = [
  { id: 'why', type: 'choices', label: '¿Para qué sueles ir?', options: items('Estudiar', 'Sacar libros') },
  { id: 'hours', type: 'number', label: '¿Cuántas horas pasas en ella a la semana?' },
  { id: 'last', type: 'date', label: '¿Cuándo fuiste por última vez?' },
  { id: 'room', type: 'yes-no', label: '¿Has reservado una sala?' },
]
const opinion: Question[] = [
  { id: 'rating', type: 'rating', label: '¿Cómo la valoras?', lowLabel: 'Muy mala', highLabel: 'Muy buena' },
  { id: 'nps', type: 'nps', label: '¿La recomendarías?' },
  {
    id: 'agree',
    type: 'matrix',
    label: '¿Hasta qué punto estás de acuerdo?',
    rows: items('Encuentro sitio cuando lo necesito', 'El silencio se respeta'),
    options: items('Nada', 'Algo', 'Mucho'),
  },
  {
    id: 'first',
    type: 'ranking',
    label: '¿Qué mejorarías primero?',
    options: items('Los enchufes', 'El horario', 'Las sillas'),
  },
  { id: 'change', type: 'text', label: '¿Qué cambiarías?' },
  { id: 'nobody', type: 'text', label: '¿Algo más?' },
]

const library = (): Form => ({
  ...newForm(aTitle()),
  pages: [
    { id: 'p1', title: 'Sobre ti', blocks: [{ id: 'b1', questions: about }] },
    { id: 'p2', title: 'Cómo la usas', blocks: [{ id: 'b2', questions: use }] },
    { id: 'p3', title: 'Tu opinión', blocks: [{ id: 'b3', questions: opinion }] },
  ],
})

/** Publish it, and answer it as many times as answers there are. */
async function publish(page: Page, form: Form, answers: object[]): Promise<string> {
  const slug = await createForm(page, form)
  const headers = origin(page)
  await page.request.post(`/api/manage/forms/${slug}/versions`, { data: { revision: 1 }, headers })
  await send(page, slug, answers)
  return slug
}
async function send(page: Page, slug: string, answers: object[], version = 1) {
  for (const each of answers) {
    const data = { version, key: crypto.randomUUID(), answers: each, seconds: 300 }
    const response = await page.request.post(`/api/forms/${slug}/submissions`, {
      data,
      headers: origin(page),
    })
    expect(response.status()).toBe(201)
  }
}

const answersOf = (index: number) => ({
  role: index % 7 === 6 ? { option: 'other', text: `Otra cosa ${index}` } : { option: `o${(index % 3) + 1}` },
  studies: { option: `o${((index * index) % 16) + 1}` },
  why: index % 2 ? [{ option: 'o1' }] : [{ option: 'o1' }, { option: 'o2' }],
  hours: (index * 7) % 30,
  last: `2026-1${index % 3}-${10 + (index % 18)}`,
  room: index % 3 === 0,
  rating: 5 - (index % 4),
  nps: 10 - ((index * index) % 11),
  agree: { o1: `o${(index % 3) + 1}`, ...(index % 4 && { o2: 'o3' }) },
  first: index % 2 ? ['o1', 'o2', 'o3'] : ['o2', 'o1', 'o3'],
  change: `Más enchufes en la planta ${index}`,
})

const part = (page: Page, name: string) => page.getByRole('article', { name, exact: true })
const row = (page: Page, question: string, name: string) =>
  part(page, question).getByRole('row').filter({ hasText: name })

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

  await expect(row(page, '¿Qué haces en la universidad?', 'Estudio un grado')).toContainText(/3\s*25 %/)
  await expect(part(page, '¿Qué haces en la universidad?').getByText('Otra cosa 6')).toBeVisible()
  await expect(row(page, '¿Para qué sueles ir?', 'Sacar libros')).toContainText(/6\s*50 %/)
  await expect(part(page, '¿Cuántas horas pasas en ella a la semana?')).toContainText(/de media.*Máximo28/)
  await expect(part(page, '¿Cuándo fuiste por última vez?')).toContainText('Cada columna es una semana')
  await expect(part(page, '¿Cómo la valoras?')).toContainText(/de 5, de media\s*3,5/)
  await expect(row(page, '¿La recomendarías?', 'Promotores')).toContainText('9 y 10')
  await expect(row(page, '¿Hasta qué punto estás de acuerdo?', 'El silencio')).toContainText('100 %')
  await expect(row(page, '¿Qué mejorarías primero?', 'Las sillas')).toContainText('3,0')
  await expect(part(page, '¿Algo más?')).toContainText('Nadie la ha respondido')

  // Only the last ones, and the way to all of them.
  const change = part(page, '¿Qué cambiarías?')
  await expect(change.getByRole('listitem')).toHaveCount(5)
  await change.getByRole('link', { name: 'Ver las 12' }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('¿Qué cambiarías?')
  await expect(page.getByRole('listitem')).toHaveCount(12)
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
