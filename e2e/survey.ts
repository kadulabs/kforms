// A survey about a library with its answers, to see its results.
import { expect, type Page } from '@playwright/test'
import { type Form, newForm, type Question } from '../packages/core/src/index.ts'
import { aTitle, createForm, origin } from './new-form.ts'

export const items = (...labels: string[]) => labels.map((label, index) => ({ id: `o${index + 1}`, label }))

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

/** With a question of each kind. */
export const library = (): Form => ({
  ...newForm(aTitle()),
  pages: [
    { id: 'p1', title: 'Sobre ti', blocks: [{ id: 'b1', questions: about }] },
    { id: 'p2', title: 'Cómo la usas', blocks: [{ id: 'b2', questions: use }] },
    { id: 'p3', title: 'Tu opinión', blocks: [{ id: 'b3', questions: opinion }] },
  ],
})

/** Publish it, and answer it as many times as answers there are. */
export async function publish(page: Page, form: Form, answers: object[]): Promise<string> {
  const slug = await createForm(page, form)
  const headers = origin(page)
  await page.request.post(`/api/manage/forms/${slug}/versions`, { data: { revision: 1 }, headers })
  await send(page, slug, answers)
  return slug
}
/** From a different place each one, as if they were different people: from the same one there is a limit. */
export async function send(page: Page, slug: string, answers: object[], version = 1) {
  for (const each of answers) {
    const place = `198.51.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`
    const data = { version, key: crypto.randomUUID(), answers: each, seconds: 300 }
    const response = await page.request.post(`/api/forms/${slug}/submissions`, {
      data,
      headers: { ...origin(page), 'x-forwarded-for': place },
    })
    expect(response.status()).toBe(201)
  }
}

/** Different ones for each person. */
export const answersOf = (index: number) => ({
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
