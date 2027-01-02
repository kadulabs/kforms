// The pictures of the documentation, taken from the application itself: pnpm build && node scripts/screenshots.ts
// It starts the server of the browser tests, so not at the same time, and fills it with people that do not exist.
import { type ChildProcess, spawn } from 'node:child_process'
import { once } from 'node:events'
import { Buffer } from 'node:buffer'
import { readFileSync } from 'node:fs'
import { chromium, type Locator, type Page } from '@playwright/test'
import type { Draft, TrashedForm } from '../packages/api/src/index.ts'
import { change, type Form, newForm, newQuestion, type Question } from '../packages/core/src/index.ts'
import { writeTo } from '../e2e/inbox.ts'
import { createForm, origin } from '../e2e/new-form.ts'
import { openAs } from '../e2e/sign-in.ts'
import { openDatabase } from '../packages/server/src/database.ts'
import { readDraft, saveDraft } from '../packages/server/src/editing.ts'
import { leaveEditor, stayInEditor } from '../packages/server/src/editing-now.ts'
import { keepLogo, readLogo } from '../packages/server/src/logo.ts'
import { addressOf } from '../packages/server/test/database.ts'
import { aWord, paragraph, table } from '../packages/web/test/a-document.ts'
import { aWorkbook, rowsOf } from '../packages/web/test/a-workbook.ts'
import room from '../packages/web/src/templates/room.json' with { type: 'json' }
import grants from '../packages/web/src/templates/grants.json' with { type: 'json' }
import travelExpenses from '../packages/web/src/templates/travel-expenses.json' with { type: 'json' }

const port = 3101
const baseURL = `http://127.0.0.1:${port}`
const directory = 'docs/images'

const names = [
  'Lucía Marín',
  'Óscar Beltrán',
  'Ana García',
  'Hugo Santamaría',
  'Nuria Ferrer',
  'Pablo Quintana',
  'Irene Lozano',
  'Samuel Ortega',
  'Clara Benito',
  'Diego Rivas',
  'Marta Ibáñez',
]
const activities = [
  'Muestra de cortos',
  'Jornada de puertas abiertas',
  'Grabación de una entrevista',
  'Seminario de arqueología',
  'Festival de teatro',
]
const pick = <T>(from: T[], index: number): T => from[index % from.length]!

/** Different ones each time that they are asked for, and always the same ones. */
const answersOf = (index: number) => {
  const name = pick(names, index)
  const user = name.split(' ')[0]!.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  return {
    name,
    email: `${user}@example.org`,
    role: { option: pick(['student', 'teacher', 'staff'], index) },
    'activity-name': pick(activities, index),
    people: 12 + ((index * 17) % 60),
    items: [{ option: pick(['camera', 'microphone', 'projector'], index) }],
    'off-campus': index % 3 === 0,
    day: `2027-03-${10 + index}`,
    time: { option: pick(['morning', 'afternoon'], index) },
    desk: { option: pick(['central', 'north', 'media'], index) },
    accepted: [{ option: 'yes' }],
  }
}

const agreed = ['strongly-disagree', 'disagree', 'neither', 'agree', 'strongly-agree']
const toImprove = [
  ['equipment', 'groups', 'hours', 'guides'],
  ['groups', 'equipment', 'hours', 'guides'],
  ['hours', 'equipment', 'guides', 'groups'],
]
const changes = [
  'Que el guion llegue unos días antes, para poder leerlo con calma.',
  'Nada, han estado muy bien.',
  'Más tiempo para recoger: siempre salimos corriendo a la siguiente clase.',
  'Una práctica menos y más despacio.',
  'Que haya balanzas para todos los grupos.',
  'Me gustaría repetir la de valoraciones.',
]
/** Of the survey of the labs. The ones of each question do not go at the same pace as the ones of the others. */
const opinionOf = (index: number) => ({
  clear: pick([4, 5, 3, 4, 5, 2, 4], index),
  hard: pick([4, 5, 6, 3, 5, 4, 7, 5, 2], index),
  opinions: {
    guide: pick(agreed, [3, 4, 2, 3, 1, 4, 3][index % 7]!),
    material: pick(agreed, [0, 1, 1, 2, 3, 0][index % 6]!),
    time: pick(agreed, [1, 2, 3, 0, 2][index % 5]!),
    doubts: pick(agreed, [4, 4, 3, 4, 2, 3, 4, 4][index % 8]!),
  },
  first: pick(toImprove, (index * 5) % 7),
  ...(index % 2 && { change: pick(changes, (index - 1) / 2) }),
})

async function send(slug: string, answers: object, seconds = 240) {
  const response = await fetch(`${baseURL}/api/forms/${slug}/submissions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ version: 1, key: crypto.randomUUID(), answers, seconds }),
  })
  if (response.status !== 201) throw new Error(`${slug}: ${response.status} ${await response.text()}`)
}

/** Forms in every state, besides the examples. */
async function prepare(page: Page) {
  for (const index of names.keys())
    await send('material-audiovisual', answersOf(index), 150 + ((index * 53) % 240))
  for (let index = 0; index < 32; index++)
    await send('practicas-laboratorio', opinionOf(index), 95 + index * 3)
  for (const option of ['never', 'one-two', 'three-five', 'one-two'])
    await send('encuesta-comedor', { 'how-often': { option } })
  await createForm(page, newForm('Reserva de aulas para exámenes'))
  const visit = newForm('Visita al jardín botánico')
  visit.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), label: 'Nombre' }]
  const slug = await createForm(page, visit)
  await page.goto(`/manage/${slug}/publish`)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await page.getByText('Publicada la versión 1').waitFor()
  await page.goto(`/manage/${slug}/settings`)
  await page.getByRole('button', { name: 'Dejar de recibir respuestas' }).click()
  await page.getByRole('button', { name: 'Volver a recibir respuestas' }).waitFor()
}

/** The list, and then what is in one of them. */
async function ofCollections(page: Page) {
  const collections = {
    'Biblioteca y salas': ['encuesta-comedor', 'visita-al-jardin-botanico'],
    'Curso 2026-27': ['material-audiovisual', 'practicas-laboratorio', 'encuesta-comedor'],
    'Para revisar en enero': ['reserva-de-aulas-para-examenes'],
  }
  const headers = origin(page)
  const ids: string[] = []
  for (const [name, forms] of Object.entries(collections)) {
    const response = await page.request.post('/api/manage/collections', { data: { name, forms }, headers })
    ids.push((await response.json()).id)
  }
  const usual = page.viewportSize()!
  // With room for the collections at the side of the list.
  await page.setViewportSize({ ...usual, width: 1240 })
  await page.goto('/manage')
  await page.getByRole('rowheader', { name: 'Visita al jardín botánico' }).waitFor()
  await take(page, 'my-forms', 458)
  await page.goto(`/manage?collection=${ids[1]}`)
  await page.getByRole('heading', { name: 'Curso 2026-27' }).waitFor()
  await take(page, 'collection', 400)
  await page.setViewportSize(usual)
}

/** As if they had arrived in the last days, and not all of them now. */
async function spreadInTime() {
  await database.query(
    `update submissions set submitted_at = arrived, started_at = arrived - (submitted_at - started_at)
    from (select id as which, now() - row_number() over (order by submitted_at desc) * interval '5 hours 37 minutes' as arrived
      from submissions) places
    where id = which`,
  )
}

/** A survey that somebody has written with Word. */
const canteen = Buffer.from(
  aWord(
    paragraph('Encuesta sobre el comedor', { style: 'Ttulo' }),
    paragraph('Es anónima y se tarda tres minutos. Los resultados se publicarán en febrero.'),
    paragraph('Sobre ti', { style: 'Ttulo1' }),
    paragraph('¿Qué haces en la universidad? *', { list: [1, 0] }),
    ...['○ Estudio', '○ Doy clase o investigo', '○ Trabajo en los servicios'].map((text) => paragraph(text)),
    paragraph('¿Cuántos días comes aquí cada semana? (del 0 al 5)', { list: [1, 0] }),
    paragraph('El comedor', { style: 'Ttulo1' }),
    paragraph('¿Qué sueles pedir?', { list: [1, 0] }),
    ...['Menú del día', 'Plato único', 'Bocadillo'].map((text) => paragraph(text, { list: [2, 0] })),
    paragraph('¿Hasta qué punto estás de acuerdo?', { list: [1, 0] }),
    table([
      ['', 'Nada', 'Poco', 'Bastante', 'Mucho'],
      ['La comida llega caliente', '', '', '', ''],
      ['Hay variedad', '', '', '', ''],
      ['El precio me parece justo', '', '', '', ''],
    ]),
    paragraph('¿Cómo valoras el comedor, del 1 al 5?', { list: [1, 0] }),
    paragraph('Para terminar', { style: 'Ttulo1' }),
    paragraph('¿Se lo recomendarías a alguien?  Sí / No', { list: [1, 0] }),
    paragraph('¿Qué mejorarías?', { list: [1, 0] }),
    paragraph('Tu correo, si quieres que te contestemos: __________', { list: [1, 0] }),
  ),
)

/** Only as high as what there is to see. */
async function take(page: Page, name: string, height: number) {
  const { width } = page.viewportSize()!
  await page.setViewportSize({ width, height })
  await page.evaluate(() => document.fonts.ready)
  await page.mouse.move(0, 0)
  await page.screenshot({ path: `${directory}/${name}.png`, animations: 'disabled', caret: 'hide' })
}

/** Only a part of a page. */
async function takePart(part: Locator, name: string) {
  await part.page().evaluate(() => document.fonts.ready)
  await part.screenshot({ path: `${directory}/${name}.png`, animations: 'disabled', caret: 'hide' })
}

const takeGroup = (page: Page, name: string, file: string) =>
  takePart(page.getByRole('region', { name }), file)

/** Two of them in the submission that is open, written by two people. */
async function ofNotes(page: Page) {
  const number = new URL(page.url()).pathname.split('/').at(-1)
  await database.query(
    `with others as (
      insert into users (subject, name, email) values ('nuria', 'Nuria Ferrer', 'nuria@example.org')
      on conflict (subject) do update set name = excluded.name returning id, subject
    ), writers as (select id, subject from others union all select id, subject from users where email = 'ines@example.org')
    insert into submission_notes (submission_id, written_by, written_at, text)
    select submissions.id, writers.id, submitted_at + said.later, said.text from submissions, writers
      join (values ('nuria', interval '2 hours 10 minutes', 'La cámara que pide está en reparación hasta el lunes.'),
        (null, interval '3 hours 25 minutes', 'He llamado: le sirve la pequeña. Viene a por ella el viernes.')) said (subject, later, text)
        on said.subject = writers.subject or (said.subject is null and writers.subject <> 'nuria')
    where number = $1`,
    [number],
  )
  await page.reload()
  await page.getByText('He llamado').waitFor()
  await take(page, 'notes', 480)
}

async function ofWhoManages(page: Page) {
  await openAs(page, 'ines', '/manage')
  await prepare(page)
  await spreadInTime()

  await ofCollections(page)

  await page.goto('/manage/new')
  await page.getByText('Encuesta de satisfacción').waitFor()
  await take(page, 'new-form', 946)
  await page.goto('/manage/new/certificate')
  await page.getByText('certifica que').waitFor()
  await take(page, 'certificate', 760)
  await ofFirstForm(page)
  await page.goto('/manage/new')
  await page.setInputFiles('#document', { name: 'encuesta-comedor.docx', mimeType: '', buffer: canteen })
  await page.getByText('Ir a la siguiente').waitFor()
  await take(page, 'from-document', 760)

  await page.goto('/manage/material-audiovisual')
  await page.getByText('Lucía Marín').waitFor()
  await take(page, 'submissions', 560)
  await page.getByRole('button', { name: 'Columnas' }).click()
  await page.getByRole('dialog').getByRole('checkbox').nth(1).uncheck()
  await page.setViewportSize({ ...page.viewportSize()!, height: 760 })
  await page.mouse.move(0, 0)
  await takePart(page.getByRole('dialog'), 'columns')
  await page.getByRole('button', { name: 'Cancelar' }).click()
  await page.locator('tbody a').first().click()
  await page.getByText('Imprimir').waitFor()
  await take(page, 'submission', 640)
  await ofNotes(page)
  await page.goto('/manage/material-audiovisual/settings')
  await page.getByRole('button', { name: /^Eliminar las/ }).click()
  await takePart(page.getByRole('alertdialog'), 'remove')
  await page.goto('/manage/practicas-laboratorio/results')
  await page.getByText('Quien da la práctica resuelve las dudas').waitFor()
  await take(page, 'summary', 682)
  await ofNarrowed(page)
  await ofCompared(page)
  await ofPublicResults(page)

  await ofMembers(page)

  await shorten()
  await ofShare(page)
  await ofInvitations(page)
  await ofPresentation(page)
  await ofSettings(page)
  await ofSent(page)

  await page.goto('/manage/material-audiovisual/edit')
  await page.getByRole('button', { name: /^2 / }).click()
  await page.getByRole('button', { name: /^¿Qué necesitas\?/ }).click()
  await take(page, 'editor', 690)

  await page.goto('/manage/visita-observatorio/edit')
  await page.getByRole('button', { name: /^¿Vas a venir\?/ }).click()
  await page
    .locator('.props .fold')
    .last()
    .evaluate((fold) => fold.scrollIntoView({ block: 'end' }))
  await page.getByText('¿Por qué no puedes?').first().scrollIntoViewIfNeeded()
  await take(page, 'branching', 690)
  await page.goto('/manage/material-audiovisual/edit')
  await page.getByRole('button', { name: /^2 / }).click()
  await page.getByRole('button', { name: /^¿Qué necesitas\?/ }).click()

  // What is changed here is seen in the page to publish.
  await ofTogether(page)
  await page.getByText('Guardado', { exact: true }).waitFor()
  await page.goto('/manage/material-audiovisual/publish')
  await page.getByText('¿Qué material necesitas?').waitFor()
  await take(page, 'publish', 604)

  await ofConditions(page)
  await ofLimits(page)
  await ofOffered(page)
  await ofPlaces(page)
  await ofMissing(page)
  await ofLongList(page)
  await ofTable(page)
  await ofMerits(page)
  await ofSchedule(page)
  await ofRowCalculation(page)
  await ofCalculation(page)
  await ofNotices(page)
  await ofVideos(page)
  await ofFormat(page)
  await ofDocuments(page)
  await ofFormula(page)
  await ofQuiz(page)
  await ofLook(page)
  await ofLanguages(page)

  await ofTrash(page)

  await page.goto('/manage/material-audiovisual/preview')
  await page.getByText('Móvil', { exact: true }).click()
  await page.frameLocator('iframe').getByRole('button', { name: 'Siguiente' }).waitFor()
  await take(page, 'preview', 700)
}

/** The one of docs/guide/first-form.md, before and after it is published. */
async function ofFirstForm(page: Page) {
  const form = newForm('Taller de encuadernación')
  const day = {
    ...newQuestion('choice'),
    label: '¿Qué día te viene mejor?',
    options: [
      { id: 'tuesday', label: 'Martes 9 de marzo' },
      { id: 'thursday', label: 'Jueves 11 de marzo' },
    ],
  }
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('text'), label: 'Nombre y apellidos', required: true },
    { ...newQuestion('email'), label: 'Tu correo', required: true },
    day,
  ]
  await page.goto('/manage')
  const address = `/manage/${await createForm(page, form)}`
  await page.goto(`${address}/edit`)
  await page.getByRole('button', { name: /^¿Qué día te viene mejor\?/ }).click()
  await take(page, 'first-form', 520)
  await page.goto(`${address}/publish`)
  await page.getByRole('main').getByRole('button', { name: 'Publicar' }).click()
  await page.getByText('Publicada la versión 1').waitFor()
  await take(page, 'first-published', 448)
  // It is not one of the pictures that come after this one.
  const headers = origin(page)
  const { id } = (await (
    await page.request.delete(`/api${address.replace('/manage', '/manage/forms')}`, { headers })
  ).json()) as TrashedForm
  await page.request.delete(`/api/manage/trash/${id}`, { headers })
}

/** They are published, and taken away again: the summary is seen without them. */
async function ofPublicResults(page: Page) {
  const address = '/practicas-laboratorio'
  await page.goto(`/manage${address}/public-results`)
  await page
    .getByLabel('Texto del principio')
    .fill(
      'Gracias a quienes habéis respondido. En febrero habrá más tiempo para cada práctica, y balanzas para todos los grupos.',
    )
  await page.frameLocator('iframe').getByText('Gracias a quienes').waitFor()
  await page.mouse.click(0, 0)
  await take(page, 'publish-results', 690)
  await page.getByRole('main').getByRole('button', { name: 'Publicar los resultados' }).click()
  await page.getByText('Ya los puede ver cualquiera').waitFor()
  await page.goto(`${address}/results`)
  await page.getByText('Quien da la práctica resuelve las dudas').waitFor()
  await take(page, 'public-results', 860)
  await page.request.patch(`/api/manage/forms${address}/public-results`, {
    data: { isRetired: true },
    headers: origin(page),
  })
}

/** One that is in another web, in a block. */
async function ofVideos(page: Page) {
  const form = newForm('El edificio nuevo')
  Object.assign(form.pages[0]!.blocks[0]!, {
    title: 'Cómo será',
    video: {
      url: 'https://video.example.org/edificio.mp4',
      title: 'Un paseo por el edificio',
      transcript:
        'El edificio nuevo abre en septiembre. En la planta baja están la biblioteca, dos aulas y la cafetería.',
    },
    questions: [{ ...newQuestion('text'), label: '¿Qué echas en falta?', multiline: true }],
  })
  await page.goto('/manage')
  await page.goto(`/manage/${await createForm(page, form)}/edit`)
  await page.getByRole('button', { name: 'Bloque: Cómo será' }).click()
  await page.locator('.media__one').evaluate((video) => video.scrollIntoView({ block: 'center' }))
  await take(page, 'video', 690)
}

/** A question that appears with an amount and with an option. */
async function ofConditions(page: Page) {
  const form = newForm('Ayudas para viajar')
  Object.assign(form.pages[0]!, { title: 'El viaje' })
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('number'), id: 'trip', label: '¿Cuánto cuesta?', unit: '€', decimals: 2 },
    {
      ...newQuestion('choice'),
      id: 'how',
      label: '¿Cómo vas?',
      options: [
        { id: 'train', label: 'En tren' },
        { id: 'plane', label: 'En avión' },
      ],
    },
    {
      ...newQuestion('text'),
      id: 'why',
      label: '¿Por qué no hay otro más barato?',
      showIf: {
        all: [
          { question: 'trip', min: 300 },
          { question: 'how', answers: ['plane'] },
        ],
      },
    },
  ] as Question[]
  await page.goto('/manage')
  await page.goto(`/manage/${await createForm(page, form)}/edit`)
  await page.getByRole('button', { name: /^¿Por qué no hay/ }).click()
  await page.mouse.move(0, 0)
  await page.setViewportSize({ width: 1180, height: 840 })
  await page.locator('#properties').evaluate((panel) => panel.scrollTo(0, panel.scrollHeight))
  await take(page, 'conditions', 840)
}

/** The day to go back, that cannot be before the one to go. */
async function ofLimits(page: Page) {
  const form = newForm('Comisión de servicio')
  const [first] = form.pages
  first!.title = 'El viaje'
  first!.blocks[0]!.questions = [
    { ...newQuestion('text'), id: 'where', label: '¿A dónde vas?' },
    { ...newQuestion('date'), id: 'leaves', label: '¿Qué día sales?', required: true },
    {
      ...newQuestion('date'),
      id: 'returns',
      label: '¿Qué día vuelves?',
      required: true,
      min: { question: 'leaves', plus: 1 },
    },
  ] as Question[]
  await page.goto('/manage')
  await page.goto(`/manage/${await createForm(page, form)}/edit`)
  await page.getByRole('button', { name: /^¿Qué día vuelves/ }).click()
  await page.mouse.move(0, 0)
  await page.setViewportSize({ width: 1180, height: 690 })
  await page.locator('#properties').evaluate((panel) => panel.scrollTo(0, panel.scrollHeight))
  await take(page, 'compare', 690)
}

/** The buildings of each campus. */
async function ofOffered(page: Page) {
  const form = newForm('Reserva de una sala')
  form.pages[0]!.title = 'La sala'
  form.pages[0]!.blocks[0]!.questions = [
    {
      ...newQuestion('choice'),
      id: 'campus',
      label: '¿En qué campus?',
      options: [
        { id: 'north', label: 'Campus norte' },
        { id: 'south', label: 'Campus sur' },
      ],
    },
    {
      ...newQuestion('choice'),
      id: 'building',
      label: '¿En qué edificio?',
      optionsBy: 'campus',
      options: [
        { id: 'online', label: 'Por videoconferencia' },
        { id: 'library', label: 'Biblioteca', onlyWith: ['north', 'south'] },
        { id: 'lab', label: 'Laboratorios', onlyWith: ['north'] },
        { id: 'hall', label: 'Aulario', onlyWith: ['south'] },
      ],
    },
  ] as Question[]
  await page.goto('/manage')
  await page.goto(`/manage/${await createForm(page, form)}/edit`)
  await page.getByRole('button', { name: /^¿En qué edificio\?/ }).click()
  await page.mouse.move(0, 0)
  for (const campus of ['norte', 'sur']) await page.getByText(`Con «Campus ${campus}»`).click()
  await page.setViewportSize({ width: 1180, height: 672 })
  await page
    .getByText('No siempre las mismas')
    .evaluate((label) => label.closest('label')!.scrollIntoView({ block: 'start' }))
  await take(page, 'offered', 672)
}

/** The turns of a workshop, for twenty people each. */
async function ofPlaces(page: Page) {
  const form = newForm('Inscripción al taller de fotografía')
  form.pages[0]!.title = 'El turno'
  form.pages[0]!.blocks[0]!.questions = [
    {
      ...newQuestion('choice'),
      id: 'turn',
      label: '¿En qué turno vienes?',
      required: true,
      options: [
        { id: 'monday', label: 'Lunes 11, de 10:00 a 12:00', places: 12 },
        { id: 'wednesday', label: 'Miércoles 13, de 10:00 a 12:00', places: 12 },
        { id: 'evening', label: 'Miércoles 13, de 16:00 a 18:00', places: 8 },
        { id: 'waiting', label: 'En ninguno: avisadme si hay otro' },
      ],
    },
  ] as Question[]
  await page.goto('/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: /^¿En qué turno vienes\?/ }).click()
  await page.mouse.move(0, 0)
  await page.setViewportSize({ width: 1180, height: 560 })
  await page
    .getByText('Limitar las plazas')
    .evaluate((label) => label.closest('label')!.scrollIntoView({ block: 'start' }))
  await take(page, 'places', 560)

  const data = { revision: 1 }
  await page.request.post(`/api/manage/forms/${slug}/versions`, { data, headers: origin(page) })
  const turns = [...Array(12).fill('monday'), ...Array(11).fill('wednesday'), 'evening']
  await Promise.all(turns.map((turn: string) => send(slug, { turn: { option: turn } })))
  await page.goto(`/${slug}`)
  await takePart(page.locator('form section').first(), 'places-left')
}

/** Who represents each group of a centre, with some that have not said it. */
async function ofMissing(page: Page) {
  const degrees = { art: 'Historia del Arte', law: 'Derecho', physics: 'Física' }
  const years = ['primer curso', 'segundo curso', 'tercer curso', 'cuarto curso']
  const groups = Object.entries(degrees).flatMap(([degree, name]) =>
    years.map((year, index) => ({
      id: `${degree}-${index + 1}`,
      label: `${name}, ${year}`,
      onlyWith: [degree],
    })),
  )
  const form = newForm('Representantes de grupo')
  form.pages[0]!.title = 'Quién representa al grupo'
  form.pages[0]!.blocks[0]!.questions = [
    {
      ...newQuestion('choice'),
      id: 'degree',
      label: '¿De qué titulación?',
      required: true,
      options: Object.entries(degrees).map(([id, label]) => ({ id, label })),
    },
    {
      ...newQuestion('choice'),
      id: 'group',
      label: '¿De qué grupo?',
      required: true,
      expected: 'once',
      optionsBy: 'degree',
      options: [...groups, { id: 'other', label: 'Otro', asksWhich: true }],
    },
    { ...newQuestion('text'), id: 'name', label: 'Nombre y apellidos', required: true },
  ] as Question[]
  await page.goto('/manage')
  const slug = await createForm(page, form)
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: /^¿De qué grupo\?/ }).click()
  await page.mouse.move(0, 0)
  await page.setViewportSize({ width: 1180, height: 560 })
  await page
    .getByText('Esperar una respuesta de cada opción')
    .evaluate((label) => label.closest('label')!.scrollIntoView({ block: 'center' }))
  await take(page, 'missing-option', 560)

  const data = { revision: 1 }
  await page.request.post(`/api/manage/forms/${slug}/versions`, { data, headers: origin(page) })
  for (const [group, name] of [
    ['art-1', 'Ana García'],
    ['art-2', 'Bruno Ortiz'],
    ['art-3', 'Carla Peña'],
    ['law-1', 'Daniel Ruiz'],
    ['law-4', 'Elsa Martín'],
    ['physics-2', 'Fátima Soler'],
  ] as const)
    await send(slug, { degree: { option: group.split('-')[0]! }, group: { option: group }, name })
  await send(slug, {
    degree: { option: 'physics' },
    group: { option: 'other', text: 'Doble grado con Matemáticas' },
    name: 'Gael Prieto',
  })
  await page.request.put(`/api/manage/forms/${slug}/expected/group/not-needed`, {
    data: { options: ['art-4'], reason: 'Este año no hay cuarto' },
    headers: origin(page),
  })
  await page.goto(`/manage/${slug}/missing`)
  await page.getByRole('heading', { name: 'Qué falta' }).waitFor()
  await take(page, 'missing', 620)

  await page.goto(`/manage/${slug}/missing/in-charge`)
  await page
    .getByLabel('Pega aquí los nombres y los correos')
    .fill(
      [
        'Grupo\tCorreo',
        'Derecho, segundo curso\tdaniel.ruiz@example.org',
        'Derecho, tercer curso\tdaniel.ruiz@example.org',
        'Física, primer curso\tfatima.soler@example.org',
        'Física, tercer curso\tgael.prieto@example.org, hugo.vidal@example.org',
        'Física, quinto curso\tirene.campos@example.org',
      ].join('\n'),
    )
  await page.getByRole('button', { name: 'Guardar 4 cambios' }).waitFor()
  await take(page, 'in-charge', 610)

  await page.getByRole('button', { name: 'Guardar 4 cambios' }).click()
  await page.getByRole('link', { name: 'Recordar lo que falta' }).click()
  await page.frameLocator('iframe').getByText('Derecho, tercer curso').waitFor()
  await take(page, 'remind-missing', 850)
}

/** The expenses of a trip, with one in each row. */
async function ofTable(page: Page) {
  const form = newForm('Gastos de un viaje')
  const [first] = form.pages
  first!.title = 'Los gastos'
  first!.blocks[0]!.questions = [
    {
      id: 'costs',
      type: 'table',
      label: '¿En qué se ha gastado?',
      help: 'Una fila por factura.',
      required: true,
      rowName: 'gasto',
      maxRows: 20,
      columns: [
        { id: 'what', type: 'text', label: 'Concepto', required: true },
        { id: 'day', type: 'date', label: 'Fecha', required: true },
        { id: 'amount', type: 'number', label: 'Importe', decimals: 2, unit: '€', required: true },
        {
          id: 'kind',
          type: 'choice',
          label: 'Tipo',
          options: [
            { id: 'travel', label: 'Transporte' },
            { id: 'hotel', label: 'Alojamiento' },
            { id: 'food', label: 'Comidas' },
          ],
        },
      ],
    },
  ]
  await page.goto('/manage')
  await page.goto(`/manage/${await createForm(page, form)}/preview/form`)
  const costs = [
    ['Tren de ida y vuelta', '2027-03-09', '91,40', 'travel'],
    ['Dos noches de hotel', '2027-03-11', '168', 'hotel'],
    ['Taxi a la estación', '2027-03-11', '14,25', 'travel'],
  ] as const
  for (const [index, [what, day, amount, kind]] of costs.entries()) {
    if (index > 0) await page.getByRole('button', { name: 'Añadir gasto' }).click()
    const row = page.getByRole('group', { name: `Gasto ${index + 1}` })
    await row.getByLabel('Concepto').fill(what)
    await row.getByLabel('Fecha').fill(day)
    await row.getByLabel('Importe').fill(amount)
    await row.getByLabel('Tipo').selectOption(kind)
  }
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.fonts.ready)
  await page.locator('.block').screenshot({ path: `${directory}/table.png` })
}

/** What gives points in a call, with one thing that is too old to count. */
async function ofMerits(page: Page) {
  const form = newForm('Convocatoria de ayudas')
  const [first] = form.pages
  const merits = (grants as Form).pages.find(({ id }) => id === 'merits')!
  first!.title = merits.title
  first!.blocks = merits.blocks.slice(0, 1)
  await page.goto('/manage')
  await page.goto(`/manage/${await createForm(page, form)}/preview/form`)
  const publications = [
    ['Aprender a enseñar en grupos grandes', '2025', 'book'],
    ['La evaluación entre estudiantes', '2024', 'article'],
    ['Historia de una asignatura', '2019', 'chapter'],
  ] as const
  for (const [index, [title, year, kind]] of publications.entries()) {
    if (index > 0) await page.getByRole('button', { name: 'Añadir publicación' }).click()
    const row = page.getByRole('group', { name: `Publicación ${index + 1}` })
    await row.getByLabel('Título').fill(title)
    await row.getByLabel('Año').fill(year)
    await row.getByLabel('Qué es').selectOption(kind)
  }
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.fonts.ready)
  await page.locator('.block').screenshot({ path: `${directory}/merits.png` })
}

/** A room for a course, with the days that do not count. */
async function ofSchedule(page: Page) {
  const form = newForm('Aula para un curso')
  const [first] = form.pages
  first!.title = 'El curso'
  first!.blocks[0]!.questions = [
    {
      id: 'hours',
      type: 'schedule',
      label: 'Días y horas',
      help: 'Cuenta también lo que tardas en preparar el aula.',
      required: true,
      days: [1, 2, 3, 4, 5],
      daysOff: [
        { id: 'easter', label: 'Semana Santa', from: '2027-03-22', to: '2027-03-29' },
        { id: 'book-day', label: 'Día del Libro', from: '2027-04-23' },
      ],
    },
  ]
  await page.goto('/manage')
  await page.goto(`/manage/${await createForm(page, form)}/preview/form`)
  await page.getByLabel('Primer día').fill('2027-02-01')
  await page.getByLabel('Último día').fill('2027-05-28')
  const slots = [
    ['Lunes', '10:00', '12:00'],
    ['Viernes', '16:00', '17:30'],
  ] as const
  for (const [index, [day, start, end]] of slots.entries()) {
    if (index > 0) await page.getByRole('button', { name: 'Añadir franja' }).click()
    const slot = page.getByRole('group', { name: `Franja ${index + 1}` })
    await slot.getByLabel('Día', { exact: true }).selectOption(day)
    await slot.getByLabel('Empieza').fill(start)
    await slot.getByLabel('Termina').fill(end)
  }
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.fonts.ready)
  await page.locator('.block').screenshot({ path: `${directory}/schedule.png` })
}

/** What is paid for each trip, calculated in its row, and the sum of all of them. */
async function ofRowCalculation(page: Page) {
  const money = { type: 'number', decimals: 2, unit: '€' } as const
  const form = newForm('Liquidación de un viaje')
  const [first] = form.pages
  first!.title = 'Los viajes'
  first!.blocks[0]!.questions = [
    {
      id: 'trips',
      type: 'table',
      label: '¿Qué viajes has hecho?',
      rowName: 'viaje',
      columns: [
        { id: 'why', type: 'text', label: 'Motivo' },
        {
          id: 'transport',
          type: 'choice',
          label: 'Transporte',
          options: [
            { id: 'car', label: 'Coche' },
            { id: 'train', label: 'Tren' },
          ],
        },
        { id: 'distance', type: 'number', label: 'Kilómetros' },
        { id: 'ticket', ...money, label: 'Billete' },
        {
          id: 'amount',
          ...money,
          label: 'Importe',
          calculation: { formula: 'if({transport:car}, {distance} * 0.26, {ticket})' },
        },
      ],
    },
    { id: 'total', ...money, label: 'En total', calculation: { formula: 'sum({trips:amount})' } },
  ]
  await page.goto('/manage')
  await page.goto(`/manage/${await createForm(page, form)}/preview/form`)
  const row = (number: number) => page.getByRole('group', { name: `Viaje ${number}`, exact: true })
  await row(1).getByLabel('Motivo').fill('Un tribunal de tesis')
  await row(1).getByLabel('Transporte').selectOption('Coche')
  await row(1).getByLabel('Kilómetros').fill('120')
  await page.getByRole('button', { name: 'Añadir viaje' }).click()
  await row(2).getByLabel('Motivo').fill('Un congreso')
  await row(2).getByLabel('Transporte').selectOption('Tren')
  await row(2).getByLabel('Billete').fill('45,50')
  await page.getByLabel('En total').focus()
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.fonts.ready)
  await page.locator('.block').screenshot({ path: `${directory}/row-calculation.png` })
}

/** Several of a long list, while somebody looks for another one. */
async function ofLongList(page: Page) {
  const subjects =
    'Álgebra lineal, Análisis matemático, Arquitectura de computadores, Bases de datos, Cálculo, Estadística, ' +
    'Estructuras de datos, Física, Ingeniería del software, Lógica, Programación concurrente, ' +
    'Programación orientada a objetos, Redes, Sistemas operativos'
  const form = newForm('Encargo docente')
  const [first] = form.pages
  first!.title = 'Las asignaturas'
  first!.blocks[0]!.questions = [
    {
      ...newQuestion('choices'),
      id: 'subjects',
      label: '¿Qué asignaturas podrías dar?',
      dropdown: true,
      options: subjects.split(', ').map((label, index) => ({ id: `subject-${index}`, label })),
    },
  ] as Question[]
  await page.goto('/manage')
  await page.goto(`/manage/${await createForm(page, form)}/preview/form`)
  const field = page.getByRole('combobox')
  await field.fill('redes')
  await field.press('Enter')
  await field.fill('bases')
  await field.press('Enter')
  await field.fill('progra')
  await field.press('ArrowDown')
  await page.mouse.move(0, 0)
  const { x, y, width } = (await page.locator('.question').boundingBox())!
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({
    path: `${directory}/long-list.png`,
    clip: { x: x - 12, y: y - 12, width: width + 24, height: 160 },
    animations: 'disabled',
    caret: 'hide',
  })
}

/** What a room costs, while it is written and as somebody sees it. */
async function ofCalculation(page: Page) {
  const form = newForm('Ayudas para viajar')
  const [first] = form.pages
  first!.title = 'El viaje'
  first!.blocks[0]!.questions = [
    { ...newQuestion('date'), id: 'from', label: 'Primer día' },
    { ...newQuestion('date'), id: 'to', label: 'Último día' },
    { ...newQuestion('number'), id: 'nights', label: '¿Cuántas noches?' },
    {
      ...newQuestion('choice'),
      id: 'room',
      label: '¿Qué habitación?',
      options: [
        { id: 'single', label: 'Individual' },
        { id: 'double', label: 'Doble' },
      ],
    },
    {
      ...newQuestion('number'),
      id: 'total',
      label: 'Importe del alojamiento',
      unit: '€',
      decimals: 2,
      calculation: { formula: 'if({room:double}, 60.5, 40) * {nights}' },
    },
    {
      ...newQuestion('date'),
      id: 'until',
      label: 'Entrega las facturas antes del',
      calculation: { formula: '{to} + 30' },
    },
  ] as Question[]
  await page.goto('/manage')
  const address = `/manage/${await createForm(page, form)}`
  await page.goto(`${address}/preview/form`)
  await page.getByLabel('Primer día').fill('2027-03-10')
  await page.getByLabel('Último día').fill('2027-03-13')
  await page.getByLabel('¿Cuántas noches?').fill('3')
  await page.getByRole('radio', { name: 'Doble' }).check()
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await takePart(page.locator('form section').first(), 'calculated')

  await page.goto(`${address}/edit`)
  await page.getByRole('button', { name: /^Importe del alojamiento/ }).click()
  await page.getByText('Pruébalo').click()
  const properties = page.locator('#properties')
  await properties.getByLabel('¿Cuántas noches?').fill('3')
  await properties.getByRole('radio', { name: 'Doble' }).check()
  await page.mouse.move(0, 0)
  await properties
    .getByText('Se calcula', { exact: true })
    .first()
    .evaluate((label) => label.closest('label')!.scrollIntoView({ block: 'start' }))
  await take(page, 'calculation', 720)

  const saved = page.waitForResponse((response) => response.url().endsWith('/draft') && response.ok())
  await properties.getByText('Se puede cambiar', { exact: true }).click()
  await saved
  await page.goto(`${address}/preview/form`)
  await page.getByLabel('Primer día').fill('2027-03-10')
  await page.getByLabel('Último día').fill('2027-03-13')
  await page.getByLabel('¿Cuántas noches?').fill('3')
  await page.getByRole('radio', { name: 'Doble' }).check()
  await page.getByLabel('Importe del alojamiento').fill('200')
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await takePart(page.locator('form section').first(), 'proposed')
}

/** What is said to who answers something, and what does not let them go on. */
async function ofNotices(page: Page) {
  const form = newForm('Ayudas para viajar')
  const [first] = form.pages
  first!.title = 'El viaje'
  first!.blocks[0]!.questions = [
    { ...newQuestion('yes-no'), id: 'staff', label: '¿Trabajas en la universidad?', required: true },
    { ...newQuestion('number'), id: 'cost', label: '¿Cuánto cuesta?', required: true, unit: '€' },
  ] as Question[]
  first!.blocks.push(
    {
      id: 'quotes',
      title: 'Hacen falta tres presupuestos',
      description:
        'Desde 1.000 €, adjunta los tres en la última página. Si sólo hay un proveedor, explica por qué.',
      notice: 'warning',
      showIf: { question: 'cost', min: 1000 },
      questions: [],
    },
    {
      id: 'staff-only',
      title: 'Estas ayudas son para el personal',
      description: 'Si estudias aquí, mira las becas de tu facultad.',
      notice: 'stop',
      showIf: { question: 'staff', answers: ['no'] },
      questions: [],
    },
  )
  await page.goto('/manage')
  await page.goto(`/manage/${await createForm(page, form)}/preview/form`)
  await page.getByRole('radio', { name: 'No' }).check()
  await page.getByLabel('¿Cuánto cuesta?').fill('1200')
  await page.getByText('¿Trabajas en la universidad?').click()
  await take(page, 'notices', 400)
}

/** The bar is only seen in what is being written. */
async function ofFormat(page: Page) {
  await page.goto('/manage/ayudas-estancia/edit')
  const description = page.getByRole('textbox', { name: 'Descripción' })
  await description.getByText('en PDF').click()
  await description.evaluate((field) => field.closest('.prop')!.scrollIntoView({ block: 'center' }))
  await take(page, 'format', 690)
}

/** A question that gives a model to fill in. */
async function ofDocuments(page: Page) {
  await page.goto('/manage/ayudas-estancia/edit')
  await page.locator('#outline-documents').click()
  await page.locator('#pick-letter').click()
  await page.getByLabel('Qué es').waitFor()
  await take(page, 'documents', 620)
}

/** With its box open, that is beside what is being written. */
async function ofFormula(page: Page) {
  await page.goto('/manage/prueba-nivel/edit')
  await page.getByRole('button', { name: /^Las ecuaciones de segundo grado/ }).click()
  await page.getByRole('textbox', { name: 'Pregunta', exact: true }).locator('.formula--line').click()
  await page.getByRole('dialog').locator('.formula-view math').waitFor()
  await take(page, 'formula', 690)
}

async function ofQuiz(page: Page) {
  await page.goto('/manage/seguridad-laboratorio/edit')
  await page.getByRole('button', { name: /^Cuestionario/ }).click()
  await take(page, 'quiz', 690)
  await page.getByRole('button', { name: /^Se derrama un ácido/ }).click()
  await page.getByText('Mensajes y explicación').click()
  await page.setViewportSize({ ...page.viewportSize()!, height: 900 })
  const points = page.getByRole('textbox', { name: 'Puntos' })
  // Only the properties: the page stays where it was.
  await points.evaluate((field) => {
    const panel = field.closest('.editor__props')!
    panel.scrollTop += field.getBoundingClientRect().top - panel.getBoundingClientRect().top - 64
  })
  await take(page, 'quiz-question', 900)
}

/** What is seen in the middle is the form itself, inside another page. */
async function ofLook(page: Page) {
  await page.goto('/manage/ciencia-calle/edit')
  await page.getByRole('button', { name: 'Aspecto', exact: true }).click()
  await page.frameLocator('iframe').getByRole('heading', { level: 1 }).waitFor()
  await take(page, 'look', 690)
}

/** What there is of the example, and then its original has changed and it has more options. */
function halfTranslated(): Form {
  const { images: _, ...example } = JSON.parse(
    readFileSync('examples/ciencia-calle.json', 'utf8'),
  ) as Form & {
    images: unknown
  }
  const { en } = example.translations!
  const texts = { ...en!.texts }
  texts['description'] = {
    text: texts['description']!.text.replace(', but you have to sign up', ''),
    from: example.description!.replace(', pero hay que apuntarse', ''),
  }
  for (const key of Object.keys(texts)) if (key.startsWith('source.options.')) delete texts[key]
  delete texts['summary']
  const { look: _look, ...form } = example
  return { ...form, translations: { ...example.translations, en: { texts } } }
}

/** And then in Spanish, as all the others. */
async function ofLanguages(page: Page) {
  const example = '/ciencia-calle'
  await page.goto('/manage')
  await page.goto(`/manage/${await createForm(page, halfTranslated())}/edit#/languages/en`)
  await page.getByText('El original cambió').first().waitFor()
  await take(page, 'translate', 690)
  await page.goto(`${example}?lang=en`)
  await page.getByRole('heading', { name: 'Street Science Days' }).waitFor()
  await take(page, 'languages', 690)
  await page.goto(`${example}?lang=es`)
  await page.getByRole('heading', { name: 'Jornadas de ciencia en la calle' }).waitFor()
  await ofMessages(page, `/manage${example}/settings`)
}

/** The same message in the languages of a form. */
async function ofMessages(page: Page, settings: string) {
  await page.goto(settings)
  const messages = {
    'Mensaje al terminar': 'Te esperamos. Si llueve, será en el pabellón.',
    'Mensaje al terminar: En inglés': 'See you there. If it rains, it will be in the sports hall.',
  }
  for (const [name, message] of Object.entries(messages)) {
    const field = page.getByRole('textbox', { name, exact: true })
    await field.fill(message)
    await field.press('Tab')
  }
  await page.getByRole('region', { name: 'Al terminar' }).getByText('Guardado').waitFor()
  await page.mouse.click(0, 0)
  await takeGroup(page, 'Al terminar', 'messages')
}

/** As if it were in its server. The short address is another one each time, so here it is always the same. */
/** The short addresses, which are different each time, always the same ones here. */
async function shorten() {
  await database.query(
    `with short as (insert into form_addresses (slug, form_id)
      select which, id from (values ('material-audiovisual', 'k7mqx'), ('practicas-laboratorio', 'p4nzt')) places (form, which)
        join forms on slug = form
      returning slug, form_id)
    update forms set short = short.slug from short where id = form_id`,
  )
}

/** As the wall of a room: wider than the rest. */
async function ofPresentation(page: Page) {
  const before = page.viewportSize()!
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/manage/practicas-laboratorio/present?question=3')
  await page.getByText('Quien da la práctica resuelve las dudas').waitFor()
  await take(page, 'present', 720)
  await page.setViewportSize(before)
}

async function ofShare(page: Page) {
  await page.goto('/manage/material-audiovisual/share')
  await page.getByRole('combobox', { name: /^Pregunta que/ }).selectOption('Mostrador')
  await page.getByRole('button', { name: 'Añadir' }).click()
  await page.getByLabel('Mostrador', { exact: true }).selectOption('Biblioteca del campus norte')
  await page.getByText('Su QR').waitFor()
  await take(page, 'share', 930)
  await page.goto('/manage/visita-observatorio/share/paper')
  await page.getByRole('heading', { name: 'La asistencia' }).waitFor()
  await take(page, 'paper', 880)
}

/** Who the survey of the labs is for. */
async function ofInvitations(page: Page) {
  const students = [...names, 'Tomás Rey', 'Alba Cano', 'Gael Soto', 'Noa Prieto', 'Iker Salas', 'Vera Pardo']
    .map((name) => name.normalize('NFKD').replaceAll(/\p{M}/gu, '').toLowerCase().replace(' ', '.'))
    .map((user) => `${user}@example.org`)
  const address = '/manage/practicas-laboratorio/share'
  await page.goto(`${address}/invite`)
  const written = [...students, 'Grupo de la tarde', students[0]].join('\n')
  await page.getByLabel('Correos').fill(written)
  await page.getByText('1 no es un correo').waitFor()
  await page.frameLocator('iframe').getByRole('heading').waitFor()
  await take(page, 'invite', 700)

  await database.query(
    `with mailing as (
      insert into mailings (form_id, subject, message, is_reminder, sent_by)
      select form_id, '', '', false, user_id from form_addresses join form_members using (form_id)
      where slug = 'practicas-laboratorio' and role = 'owner' returning id, form_id, sent_by)
    insert into invitees (form_id, email, code, mailing_id, send_at, invited_at, reminded_at, has_answered, has_opted_out, failure)
    select form_id, email, email, id, null, case when nth <> 5 then now() - interval '6 days' end,
      case when nth % 3 = 1 then now() - interval '2 days 3 hours' end, nth % 3 <> 1 and nth <> 5, nth = 7,
      case when nth = 5 then 'unknown' end
    from mailing, unnest($1::text[]) with ordinality as asked (email, nth)`,
    [students.toSorted()],
  )
  await page.goto(`${address}/invitations`)
  await page.getByText('Esa dirección no existe').waitFor()
  await take(page, 'invitations', 620)
}

/** Somebody of each kind: who has entered, a group, and who has not entered yet. */
async function ofMembers(page: Page) {
  await database.query(
    `insert into users (subject, name, email, is_email_verified, groups)
    select 'person-' || nth, case nth when 1 then 'Nuria Casal' else 'Persona ' || nth end,
      case nth when 1 then 'nuria' else 'person-' || nth end || '@example.org', true,
      case when nth > 1 then array['Servicio de Audiovisuales'] else '{}' end
    from generate_series(1, 15) as nth`,
  )
  await page.goto('/manage/material-audiovisual/members')
  for (const [who, role] of [
    ['nuria@example.org', 'editor'],
    ['Servicio de Audiovisuales', 'viewer'],
    ['marcos@example.org', 'viewer'],
  ] as const) {
    await page.getByLabel('Añadir a una persona o a un grupo').fill(who)
    await page.getByRole('combobox', { name: 'Qué podrá hacer' }).selectOption(role)
    await page.getByRole('button', { name: 'Añadir' }).click()
    await page.getByRole('group', { name: /pued|podrá/ }).waitFor()
  }
  await page.goto('/manage/material-audiovisual/members')
  await page.getByRole('checkbox').first().click()
  await page.getByRole('button', { name: 'Crear el enlace' }).click()
  await page.getByRole('textbox', { name: /^Enlace para/ }).waitFor()
  // It is another one each time.
  await database.query("update forms set member_code = '8KQ4-TM2P-XW3D' where member_code is not null")
  await page.goto('/manage/material-audiovisual/members')
  await page.getByRole('textbox', { name: /^Enlace para/ }).waitFor()
  await take(page, 'members', 610)

  await page.goto('/manage/material-audiovisual/members/handover')
  await page.getByRole('combobox', { name: 'A quién' }).fill('nuria@example.org')
  await page.getByRole('radio').first().focus()
  await take(page, 'hand-over', 650)
}

/** Two more people in the editor, one of them writing the same as who looks. */
async function ofTogether(page: Page) {
  const { rows } = await database.query<{ id: string; nuria: string; leo: string }>(
    `with leo as (
      insert into users (subject, name, email, is_email_verified, groups)
      values ('leo', 'Leo Barrios', 'leo@example.org', true, '{}') returning id
    )
    select forms.id, users.id as nuria, leo.id as leo from forms, users, leo
    where slug = 'material-audiovisual' and email = 'nuria@example.org'`,
  )
  const { id, nuria, leo } = rows[0]!
  const isThere = { isActive: true, isInFront: true }
  await stayInEditor(database, id, nuria, { ...isThere, place: 'items', writing: 'property-first' })
  await stayInEditor(database, id, leo, { ...isThere, place: 'name' })
  await page.route('**/draft', async (route) => {
    // It gets there before.
    const { form, revision } = await readDraft(database, id)
    await saveDraft(database, id, change(form, 'items', { label: '¿Qué equipo necesitas?' }), revision, nuria)
    await route.continue()
  })
  await page.getByLabel('Pregunta', { exact: true }).fill('¿Qué material necesitas?')
  await page.getByRole('button', { name: 'Poner el mío' }).waitFor()
  await page.unroute('**/draft')
  await take(page, 'together', 690)
  await page.getByRole('button', { name: 'Poner el mío' }).click()
  await leaveEditor(database, id, nuria)
  await leaveEditor(database, id, leo)
}

/** Three that were removed on different days. */
async function ofTrash(page: Page) {
  await page.goto('/manage')
  for (const [title, answers] of [
    ['Torneo de ajedrez', 14],
    ['Menú de Navidad (prueba)', 1],
    ['Reserva de taquillas', 0],
  ] as const) {
    const form = newForm(title)
    form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'name', label: 'Nombre' }]
    const slug = await createForm(page, form)
    const address = `/api/manage/forms/${slug}`
    await page.request.post(`${address}/versions`, { data: { revision: 1 }, headers: origin(page) })
    for (let index = 0; index < answers; index++) await send(slug, { name: pick(names, index) })
    await page.request.delete(address, { headers: origin(page) })
  }
  await database.query(
    `update forms set trashed_at = now() - days * interval '1 day' - days * interval '37 minutes'
    from (values ('torneo-de-ajedrez', 28), ('menu-de-navidad-prueba', 11), ('reserva-de-taquillas', 1)) places (which, days)
    where slug = which`,
  )
  await page.goto('/manage/trash')
  await page.getByText('Torneo de ajedrez').waitFor()
  await take(page, 'trash', 300)
}

/** Then the form is again for anybody. */
async function ofSettings(page: Page) {
  const set = async (role: 'radio' | 'checkbox', name: string | RegExp) => {
    await page.getByRole(role, { name }).click()
    await page.getByText('Guardado', { exact: true }).waitFor()
  }
  const settings = '/manage/material-audiovisual/settings'
  await page.goto(settings)
  await set('radio', 'Quien entre con su cuenta')
  await set('checkbox', /^Una respuesta por persona/)
  await take(page, 'settings', 696)
  await page.goto('/material-audiovisual')
  await page.getByText('Respondes como').waitFor()
  await take(page, 'fill-account', 540)
  await page.goto(settings)
  await set('radio', 'Sólo las personas y grupos que digas')
  const add = async (label: string, text: string) => {
    const form = page.locator('form').filter({ has: page.getByLabel(label) })
    await form.getByLabel(label).fill(text)
    await form.getByRole('button', { name: 'Añadir' }).click()
  }
  await add('Añadir un grupo', 'Profesorado de Química')
  await page.getByText('Un grupo más en la lista').waitFor()
  await add('Añadir personas por su correo', 'marcos@example.org, ines@example.org')
  await page.getByText('2 personas más en la lista').waitFor()
  await page.goto(settings)
  await page.getByText('1 grupo y 2 personas').waitFor()
  await takeGroup(page, 'Quién puede responder', 'allowlist')
  await ofDates(page)
  await ofTimeLimit(page)
  await set('radio', 'Cualquiera que tenga la dirección')
}

/** Always the same days of the next year: they have to be to come. */
async function ofDates(page: Page) {
  const year = new Date().getFullYear() + 1
  const group = page.getByRole('region', { name: 'Cuándo' })
  const saved = () => group.getByText('Guardado', { exact: true }).waitFor()
  await page.getByLabel('Se abre').fill(`${year}-02-08T09:00`)
  await page.getByLabel('Se cierra').fill(`${year}-02-26T14:00`)
  await page
    .getByLabel('Mensaje para cuando esté cerrado')
    .fill('La próxima convocatoria será en septiembre.')
  await group.getByText('Programado').waitFor()
  await page.mouse.click(0, 0)
  await saved()
  await takeGroup(page, 'Cuándo', 'dates')
  await page.getByLabel('Se abre').fill('')
  await page.getByLabel('Se cierra').fill('')
  await page.getByLabel('Mensaje para cuando esté cerrado').fill('')
  await page.mouse.click(0, 0)
  await group.getByText('Hasta que lo cierres.').waitFor()
  await saved()
}

async function ofTimeLimit(page: Page) {
  const setLimit = async (minutes: string) => {
    await page.goto('/manage/material-audiovisual/settings')
    await page.getByLabel('Tiempo máximo para responder, en minutos').fill(minutes)
    const group = page.getByRole('region', { name: 'Cuándo' })
    await group.getByText('Guardado', { exact: true }).waitFor()
  }
  await setLimit('30')
  await page.goto('/material-audiovisual')
  await page.getByText('Tienes 30 minutos para responder').waitFor()
  await take(page, 'time-limit', 400)
  await setLimit('')
}

/** After sending a form that has only one page. */
async function ofSent(page: Page) {
  const settings = '/manage/encuesta-comedor/settings'
  await page.goto(settings)
  await page
    .getByLabel('Mensaje al terminar')
    .fill('Gracias. En febrero publicaremos los resultados en la web del comedor.')
  await page.getByRole('checkbox', { name: 'Ofrecer enviar otra respuesta' }).click()
  await page.getByText('Guardado', { exact: true }).waitFor()
  await page.goto('/encuesta-comedor')
  await page.getByRole('radio', { name: 'Uno o dos' }).check()
  await page.getByRole('group', { name: '¿Qué te parece la comida?' }).locator('label').nth(3).click()
  await page.getByRole('group', { name: '¿Se lo recomendarías' }).locator('label').nth(8).click()
  await page.mouse.move(0, 0)
  await takePart(page.locator('form section').first(), 'rating')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await page.getByText('Enviar otra respuesta').waitFor()
  await take(page, 'sent', 360)
}

/** Some of what has already arrived, as if Marcos had sent it. */
async function ofOwnSubmissions(page: Page) {
  await send('carrera-popular', {
    name: 'Marcos Vidal',
    birth: '2003-05-14',
    email: 'marcos@example.org',
    distance: { option: 'five' },
    shirt: { option: 'm' },
  })
  await openAs(page, 'marcos', '/sent')
  await page.getByText('Todavía no has enviado nada').waitFor()
  await database.query(
    `update submissions set person_id = users.id, submitted_at = now() - place * interval '2 days 3 hours 41 minutes'
    from users, (select id as which, row_number() over (partition by form_id order by id) as nth,
      row_number() over (order by form_id, id) as place
      from submissions where form_id not in
        (select id from forms where trashed_at is not null or slug = 'practicas-laboratorio')) places
    where submissions.id = which and nth <= 2 and email = 'marcos@example.org'`,
  )
  await database.query(
    `update forms set needs_account = true, allows_changes = true,
      closes_at = case when slug = 'carrera-popular' then '2027-01-29T13:00Z'::timestamptz end,
      closed_at = case when slug = 'encuesta-comedor' then now() end
    where slug in ('carrera-popular', 'encuesta-comedor')`,
  )
  await page.reload()
  await page.getByText('Inscripción en la carrera popular').waitFor()
  await take(page, 'own-submissions', 344)
  await page.locator('summary').filter({ hasText: 'Descargar' }).click()
  await take(page, 'own-download', 344)
  await page.keyboard.press('Escape')
  await database.query(
    `update submissions set answers = answers || '{"name": "Marcos Vidal", "email": "marcos@example.org"}' from users, forms
    where person_id = users.id and users.email = 'marcos@example.org' and form_id = forms.id and slug = 'material-audiovisual'`,
  )
  await page.getByRole('link', { name: 'Ver Préstamo de material audiovisual' }).first().click()
  await page.getByRole('button', { name: 'Hacer otra parecida' }).click()
  await page.getByText('son las de la otra vez').waitFor()
  await take(page, 'send-again', 420)

  // What is missing of his. The other pictures are without it.
  const slug = 'representantes-de-grupo'
  await database.query(
    `insert into in_charge (form_id, question, option, email)
    select id, 'group', option, 'marcos@example.org' from forms, unnest('{physics-1,physics-3}'::text[]) as option where slug = $1`,
    [slug],
  )
  await database.query(`update forms set closes_at = '2027-01-29T13:00Z' where slug = $1`, [slug])
  await page.goto('/sent')
  await page.getByText('Te falta por enviar').waitFor()
  await take(page, 'own-missing', 420)
  await database.query(`delete from in_charge where email = 'marcos@example.org'`)
}

/** A scale by rows, and something to put in order. */
async function ofMatrix(page: Page) {
  await page.goto('/practicas-laboratorio')
  const choose = (row: string, option: string) =>
    page.getByRole('radiogroup', { name: row }).getByRole('radio', { name: option, exact: true }).check()
  await choose('El guion', 'De acuerdo')
  await choose('Hay material', 'Muy de acuerdo')
  await choose('Da tiempo', 'En desacuerdo')
  // In the order that each person sees at the beginning there is something of chance.
  for (const [place, label] of [
    'Más tiempo en el laboratorio',
    'Grupos más pequeños',
    'Material más nuevo',
  ].entries()) {
    const up = page.getByRole('button', { name: `Subir «${label}»` })
    const position = async () =>
      (await page.locator('.rank__name').allTextContents()).findIndex((name) => name === label)
    while ((await position()) > place) await up.click()
  }
  await page.mouse.move(0, 0)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await takePart(page.locator('form section').nth(1), 'matrix')
}

/** What is chosen by looking at it. */
async function ofImages(page: Page) {
  await page.goto('/encuesta-edificio')
  await page.getByRole('radio', { name: 'En U' }).check()
  await page.getByRole('checkbox', { name: 'Árboles' }).check()
  // They are asked for when they are about to be seen.
  for (const image of await page.locator('img').all()) {
    await image.scrollIntoViewIfNeeded()
    await image.evaluate((drawing: HTMLImageElement) => drawing.decode())
  }
  await page.evaluate(() => scrollTo(0, 0))
  await take(page, 'images', 930)
}

/** Files that have arrived, one that is still arriving and one that is not of the kind. */
async function ofFiles(page: Page) {
  await page.goto('/ayudas-estancia')
  await page.getByLabel('Universidad o centro de destino').fill('Instituto Superior de Muestra')
  await page.getByLabel('País').fill('Portugal')
  await page.getByLabel('Primer día').fill('2027-03-01')
  await page.getByLabel('¿Cuántas semanas?').fill('6')
  await page.getByLabel('¿Qué vas a hacer allí?').fill('Terminar un artículo.')
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByLabel('Nombre y apellidos').fill('Carmen Vidal Ros')
  await page.getByLabel('DNI, NIE o pasaporte').fill('12345678Z')
  await page.getByLabel('Teléfono').fill('600 123 456')
  await page.getByLabel('¿Cuánto cuesta el viaje?').fill('184,50')
  await page.getByLabel('IBAN').fill('ES91 2100 0418 4502 0005 1332')
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await takePart(page.locator('form section').nth(1), 'amounts')
  await page.getByRole('button', { name: 'Siguiente' }).click()
  const attach = (question: string, name: string, size: number) =>
    page
      .getByRole('group', { name: question })
      .locator('input[type="file"]')
      .setInputFiles({ name, mimeType: 'application/octet-stream', buffer: Buffer.alloc(size, 'a') })
  const letter = page.getByRole('group', { name: 'Carta de aceptación' })
  await takePart(letter, 'to-download')
  await letter.getByText('Más ayuda').click()
  await page.mouse.move(0, 0)
  await takePart(letter, 'more-help')
  await letter.getByText('Más ayuda').click()
  await attach('Carta de aceptación', 'carta-aceptación.pdf', 240_000)
  await attach('Expediente académico', 'expediente.docx', 35_000)
  await attach('Certificados de idiomas', 'inglés-B2.pdf', 1_300_000)
  await page.getByText('Subido,').nth(1).waitFor()
  // One that does not end, as it is seen when it goes by the middle.
  await page.route('**/files?*', () => {})
  await attach('Certificados de idiomas', 'portugués.jpg', 2_100_000)
  await page.getByText('Subiendo, ').waitFor()
  await page.getByRole('progressbar').evaluate((bar: HTMLProgressElement) => (bar.value = bar.max * 0.55))
  await page.getByText('Subiendo, ').evaluate((text) => (text.textContent = 'Subiendo, 55 %'))
  await page.mouse.move(0, 0)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await takePart(page.locator('form section').first(), 'files')
  await takePart(page.locator('form section').nth(2), 'consent')
}

/** What somebody reads when it has sent a questionnaire that says everything. */
async function ofScore(page: Page) {
  await database.query(`update forms set told = 'everything' where slug = 'seguridad-laboratorio'`)
  await page.goto('/seguridad-laboratorio')
  for (const name of ['Grupo B', 'Recogerlo con papel']) await page.getByRole('radio', { name }).check()
  for (const name of ['Bata abrochada', 'Gafas de seguridad'])
    await page.getByRole('checkbox', { name }).check()
  await page.getByRole('radio', { name: 'No', exact: true }).check()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('textbox', { name: '¿Cómo se llama' }).fill('FDS')
  await page.getByRole('textbox', { name: '¿Cuántos mililitros' }).fill('4,2')
  for (const row of await page.getByRole('radiogroup').all()) await row.getByRole('radio').first().check()
  await page.getByRole('button', { name: 'Me vale este orden' }).click()
  await page.getByRole('textbox', { name: 'Alguien se quema' }).fill('Ponerle agua un buen rato y avisar.')
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: 'mesa.png', mimeType: 'image/png', buffer: readFileSync(`${directory}/fill.png`) })
  await page.getByText('Subido,').waitFor()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Enviar' }).click()
  await page.getByText('Tus respuestas').waitFor()
  await take(page, 'score', 762)
}

/** The same questionnaire, when it is to practise. */
async function ofPractice(page: Page) {
  await database.query(
    `update forms set told = 'everything', is_practice = true where slug = 'seguridad-laboratorio'`,
  )
  await page.goto('/seguridad-laboratorio')
  for (const name of ['Grupo B', 'Avisar a quien tengas cerca'])
    await page.getByRole('radio', { name }).check()
  for (const name of ['Bata abrochada', 'Gafas de seguridad', 'Lentillas'])
    await page.getByRole('checkbox', { name }).check()
  await page.getByRole('button', { name: 'Comprobar' }).nth(0).click()
  await page.getByText('Acertada').waitFor()
  await page.getByRole('button', { name: 'Comprobar' }).nth(1).click()
  await page.getByText('En parte').waitFor()
  await take(page, 'practice', 740)
}

/** What several people have answered to a questionnaire, and what is needed to correct it. */
async function ofCorrecting(page: Page) {
  const slug = 'seguridad-laboratorio'
  await database.query('delete from submissions using forms where forms.id = form_id and slug = $1', [slug])
  const said = [
    'Pondría la mano debajo del grifo un buen rato, sin frotar, y luego iría a la enfermería.',
    'Le pondría una crema para quemaduras.',
    'Agua templada quince minutos y avisar al responsable.',
  ]
  for (const [index, name] of names.entries()) {
    const wear = ['coat', 'goggles', 'lenses'].slice(0, pick([2, 1, 2, 3], index))
    const answers = {
      labs: { option: pick(['b', 'c', 'c', 'a'], index) },
      spill: { option: pick(['paper', 'tell', 'tell', 'tell', 'water'], index) },
      wear: wear.map((option) => ({ option })),
      drink: index % 4 === 3,
      sheet: pick(['fds', 'Ficha de seguridad', 'hoja de seguridad', 'La etiqueta'], index),
      acid: pick([4.17, 4.2, 41.7], index),
      bins: { glass: 'glass', gloves: pick(['glass', 'dirty'], index), solvent: 'liquid' },
      alarm: ['stop', 'gas', 'leave', 'meet'],
      burn: pick(said, index),
      photo: [{ id: crypto.randomUUID(), name: `mesa-${index + 3}.jpg`, size: 1_840_000 + index * 91_000 }],
    }
    const number = `${pick(['6WTR', '66H9', '5MRB', 'MFXR'], index)}-${pick(['2KJN', 'QJ6N', '958D'], index)}`
    const { rows } = await database.query<{ id: string }>(
      `with who as (
        insert into users (subject, name, email) values ($1, $1, $2) returning id
      )
      insert into submissions (key, form_id, version, answers, number, person_id, submitted_at)
      select $3, forms.id, published_version, $4, $5, who.id, now() - $6 * interval '9 hours 41 minutes'
      from forms, who where slug = $7 returning id`,
      [name, answersOf(index).email, crypto.randomUUID(), JSON.stringify(answers), number, index + 1, slug],
    )
    // The first ones are still to be corrected.
    if (index < 2 || index % 4 === 0) continue
    await database.query(
      `insert into marks (submission_id, question, points) values ($1, 'burn', $2), ($1, 'photo', 1)`,
      [rows[0]!.id, pick([0.5, 0, 1], index)],
    )
    // And two of them, published.
    if (index !== 5 && index !== 6) continue
    await database.query(
      'update submissions set is_released = true, released_at = submitted_at where id = $1',
      [rows[0]!.id],
    )
  }
  await openAs(page, 'ines', `/manage/${slug}`)
  await page.getByText('Lucía Marín').waitFor()
  await take(page, 'quiz-submissions', 480)
  for (const name of ['Ana García', 'Hugo Santamaría'])
    await page.getByRole('row').filter({ hasText: name }).getByRole('checkbox').check()
  await take(page, 'release-scores', 480)
  await page.getByRole('button', { name: 'Publicar 2 notas' }).click()
  await take(page, 'tell-scores', 480)
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click()
  await page.getByRole('button', { name: 'Cancelar' }).click()
  await page.getByRole('link', { name: '6WTR-2KJN' }).click()
  await page.getByRole('button', { name: 'Faltan 2 por corregir' }).click()
  await page.getByRole('radio', { name: '0,5' }).first().check()
  await page.getByRole('button', { name: 'Añadir comentario a «Alguien se quema' }).click()
  await page.keyboard.type('Bien el agua. Falta avisar al responsable mientras tanto.')
  await page.getByText('Guardado', { exact: true }).waitFor()
  await take(page, 'correcting', 640)
  await page.goto(`${new URL(page.url()).origin}/manage/${slug}/correct`)
  await page.getByRole('radio', { name: '0,5' }).first().check()
  await page.getByText('Guardado', { exact: true }).waitFor()
  await take(page, 'by-question', 560)
  await page.goto(`${new URL(page.url()).origin}/manage/${slug}/correct/sheet`)
  await page.getByRole('button', { name: 'Dar por buena «hoja de seguridad»' }).click()
  await page.getByText('ya vale').waitFor()
  await take(page, 'accept-answer', 640)
  await page.goto(`${new URL(page.url()).origin}/manage/${slug}/results`)
  await page.getByText('Aciertos de cada pregunta').waitFor()
  await take(page, 'quiz-summary', 760)
  const before = page.viewportSize()!
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(`${new URL(page.url()).origin}/manage/${slug}/present?question=2`)
  await page.getByRole('button', { name: 'Enseñar los resultados' }).click()
  await page.getByRole('button', { name: 'Enseñar la correcta' }).click()
  await page.getByText('Correcta', { exact: true }).waitFor()
  await take(page, 'present-quiz', 720)
  await page.setViewportSize(before)
  await database.query(
    `insert into marks (submission_id, question, points)
    select submissions.id, question, 1 from submissions join forms on forms.id = form_id
      cross join (values ('burn'), ('photo')) asked (question)
    where slug = $1 on conflict do nothing`,
    [slug],
  )
  await page.request.put(`${new URL(page.url()).origin}/api/manage/forms/${slug}/public-results`, {
    headers: origin(page),
    data: { questions: ['spill', 'wear', 'drink'], quizParts: ['scores', 'hits', 'right'] },
  })
  await page.goto(`${new URL(page.url()).origin}/${slug}/results`)
  await page.getByText('Aciertos de cada pregunta').waitFor()
  await take(page, 'quiz-public-results', 900)
  // To pick it up with a paper is also right.
  const draft = `${new URL(page.url()).origin}/api/manage/forms/${slug}/draft`
  const { form, revision } = (await (await page.request.get(draft)).json()) as Draft
  const next = JSON.stringify(form).replace('"right":["tell"]', '"right":["tell","paper"]')
  await page.request.put(draft, {
    headers: origin(page),
    data: { form: JSON.parse(next) as Form, revision },
  })
  await database.query('update users set is_email_verified = true')
  await database.query('update submissions set is_released = true')
  await page.goto(`${new URL(page.url()).origin}/manage/${slug}/publish`)
  await page.getByRole('radio', { name: 'Corregirlas otra vez' }).waitFor()
  await take(page, 'regrade', 560)
}

/** The requests of a room: all of them, one that is being reviewed, one as who sent it sees it, and one that is corrected. */
async function ofRequests(page: Page, sender: Page, anyone: Page) {
  const written = JSON.stringify(room)
    .replace('[Salón de actos]', 'Salón de actos')
    .replace('[Sala de reuniones]', 'Sala de reuniones')
    .replace('[Aula 1]', 'Aula 1')
    .replace('[cuántos] días', 'dos días')
  const form = JSON.parse(written) as Form
  // Who sends it has signed in, so nobody has to ask who it is.
  form.pages[0]!.blocks.shift()
  Object.assign(form, {
    title: 'Reserva de salas',
    responsible: 'Servicio de Espacios',
    audience: 'Toda la universidad',
    contact: 'espacios@example.org',
    retention: 'Hasta que acabe el curso.',
  })
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  if (published.status() !== 201) throw new Error(`${slug}: ${published.status()}`)
  await database.query('update forms set needs_account = true where slug = $1', [slug])
  await openAs(sender, 'marcos', '/sent')
  const states = [
    'received',
    'received',
    'reviewing',
    'reviewing',
    'correcting',
    'denied',
    'accepted',
    'accepted',
  ]
  for (const [index, state] of states.entries()) {
    const { name, email } = answersOf(index)
    const isOfMarcos = state === 'denied' || index === 3
    const answers = {
      room: { option: pick(['meeting', 'hall', 'classroom'], index) },
      ...(index === 6
        ? {
            often: { option: 'weekly' },
            weeks: {
              from: '2027-03-08',
              to: '2027-05-28',
              slots: [{ day: 2, start: '17:00', end: '19:00' }],
            },
          }
        : {
            often: { option: 'once' },
            day: `2027-03-${pick([10, 11, 12, 15, 16, 17, 18, 22], index)}`,
            from: pick(['10:00', '16:30', '12:00'], index),
            to: pick(['12:00', '19:00', '13:30'], index),
          }),
      activity: pick(activities, index + 3),
      people: pick([18, 140, 32, 24], index),
      equipment: [{ option: 'projector' }, ...(index % 2 ? [{ option: 'microphones' }] : [])],
    }
    const { rows } = await database.query<{ id: string }>(
      `with who as (
        insert into users (subject, name, email) values ($1, $1, $2)
        on conflict (subject) do update set name = excluded.name returning id
      )
      insert into submissions (key, form_id, version, answers, number, person_id, submitted_at, state, correct_until)
      select $3, forms.id, published_version, $4, $5,
        coalesce((select id from users where $6 and email = 'marcos@example.org'), who.id),
        date_trunc('day', now()) - $7 * interval '23 hours 37 minutes' + interval '8 hours', nullif($8, 'received'),
        case when $8 = 'correcting' then (date_trunc('day', now() at time zone 'Europe/Madrid') + interval '6 days 23 hours 59 minutes') at time zone 'Europe/Madrid' end
      from forms, who where slug = $9 returning id`,
      [
        name,
        email,
        crypto.randomUUID(),
        JSON.stringify(answers),
        `${pick(['R4TW', '7KHM', 'P9XD', '3VFN'], index)}-${pick(['8LQZ', 'C2YB', 'W6RJ'], index)}`,
        isOfMarcos,
        index + 1,
        state,
        slug,
      ],
    )
    if (state === 'received') continue
    await database.query(
      `insert into state_changes (submission_id, state, changed_at, changed_by, message, is_told)
      select $1, moved.state, date_trunc('day', now()) - $2 * interval '23 hours 37 minutes' + interval '8 hours' + moved.later, users.id, moved.message, moved.message is not null
      from users, (values ('reviewing', interval '2 hours 7 minutes', null),
        ($3::text, interval '5 hours 32 minutes', $4::text)) moved (state, later, message)
      where users.email = 'ines@example.org' and ($3::text <> 'reviewing' or moved.later < interval '3 hours')`,
      [
        rows[0]!.id,
        index + 1,
        state,
        state === 'denied'
          ? 'Ese día el aula está ocupada por los exámenes. El martes 23 está libre a la misma hora: si te va bien, vuelve a pedirla.'
          : null,
      ],
    )
  }
  await ofInbox(page)
  await page.goto(`/manage/${slug}`)
  await page.getByText('Lucía Marín').first().waitFor()
  await take(page, 'requests', 560)
  await page.getByRole('link', { name: 'P9XD-W6RJ' }).click()
  await page.getByRole('button', { name: 'Denegar' }).waitFor()
  await take(page, 'review-request', 700)
  await sender.reload()
  await sender.getByRole('row').filter({ hasText: 'Denegada' }).getByRole('link').first().click()
  await sender.getByText('En qué está').waitFor()
  await take(sender, 'own-request', 520)
  await ofAmendment(page, `/manage/${slug}/submissions/R4TW-8LQZ`)
  await ofCorrections(page, sender, `/manage/${slug}/submissions/3VFN-8LQZ`)
  await database.query('update forms set needs_account = false where slug = $1', [slug])
  await anyone.goto(`/${slug}`)
  await anyone.getByLabel('Espacio').selectOption('Sala de reuniones')
  await anyone.getByRole('radio', { name: 'Sólo un día' }).check()
  await anyone.locator('input[type=date]').fill('2027-03-24')
  await anyone.getByLabel('Desde qué hora').fill('10:00')
  await anyone.getByLabel('Hasta qué hora').fill('12:00')
  await anyone.getByLabel('Actividad').fill('Reunión de antiguas alumnas')
  await anyone.getByLabel('¿Cuántas personas irán?').fill('15')
  await anyone.getByRole('button', { name: 'Enviar' }).click()
  await anyone.getByRole('textbox', { name: 'Guarda este enlace' }).waitFor()
  await anyone.getByRole('textbox', { name: 'Guarda este enlace' }).evaluate((field) => {
    ;(field as HTMLInputElement).value = 'https://formularios.example.org/reply/8KQ4-TM2P-XW3D'
  })
  await take(anyone, 'request-link', 420)
  await ofParts(page, slug)
}

/** The summary of only who has rated it low. */
async function ofNarrowed(page: Page) {
  const main = page.getByRole('main')
  await main.getByRole('button', { name: '2', exact: true }).first().click()
  await main.getByRole('button', { name: '3', exact: true }).first().click()
  await main
    .getByText(/^\d+ de \d+ respuestas$/)
    .first()
    .waitFor()
  await page.mouse.move(0, 0)
  await page.evaluate(() => scrollTo(0, 0))
  await take(page, 'narrow', 682)
}

/** What who goes more says, and who goes less. The answers are only for this. */
async function ofCompared(page: Page) {
  const { rows } = await database.query<{ id: string }>(
    `insert into submissions (key, form_id, version, answers, number, submitted_at)
    select gen_random_uuid(), forms.id, published_version, jsonb_build_object(
        'how-often', jsonb_build_object('option', (array['never', 'one-two', 'three-five'])[1 + often]),
        'food', least(5, greatest(1, round(2.4 + often * 0.7 + 1.4 * sin(each * 2.3)))),
        'minutes', 4 + often * 5 + (each * 11) % 9,
        'improve', case when each % 5 < 2 then jsonb_build_array(liked, other) else jsonb_build_array(liked) end,
        'recommend', least(10, 3 + often * 2 + (each * 5) % 5)),
      'C' || lpad(each::text, 3, '0') || '-COME', now() - each * interval '5 hours'
    from forms, generate_series(1, 84) each, lateral (
      select (array[1, 2, 2, 0, 1, 2, 1])[1 + each * 5 % 7] as often
    ) as kind, lateral (
      select jsonb_build_object('option', (array['menu', 'price', 'price', 'menu', 'queue', 'queue', 'queue'])[1 + often + each * 3 % 5]) as liked,
        jsonb_build_object('option', 'hours') as other
    ) as improved
    where slug = 'encuesta-comedor' returning id`,
  )
  await page.goto('/manage/encuesta-comedor/results')
  const main = page.getByRole('main')
  await main.getByLabel('Comparar según').selectOption({ index: 1 })
  await main.getByRole('columnheader', { name: 'Personas' }).first().waitFor()
  await take(page, 'compare-groups', 690)

  const charts = [
    { question: 'food' },
    { question: 'food', by: 'how-often' },
    { question: 'minutes', by: 'how-often' },
  ]
  const address = `${new URL(page.url()).origin}/api/manage/forms/encuesta-comedor/summary-layout`
  const arrange = (parts: unknown[]) => page.request.put(address, { headers: origin(page), data: { parts } })
  await arrange([{ title: 'Satisfacción', charts }])
  await page.goto('/manage/encuesta-comedor/results/arrange')
  await page.getByRole('region', { name: 'Apartado 1' }).waitFor()
  await take(page, 'arrange', 660)
  await arrange([])
  await database.query('delete from submissions where id = any($1)', [rows.map(({ id }) => id)])
}

/** How the requests of a room go, with the ones of two months. */
async function ofProgress(page: Page) {
  await openAs(page, 'ines', '/manage')
  const { rows } = await database.query<{ slug: string }>(
    `with form as (
      select forms.id, slug, published_version from forms
      join form_versions on form_id = forms.id and number = published_version where definition ->> 'title' = 'Reserva de salas'
    ), sent as (
      insert into submissions (key, form_id, version, answers, number, submitted_at, state)
      select gen_random_uuid(), form.id, published_version, jsonb_build_object('room', jsonb_build_object('option',
          (array['meeting', 'hall', 'classroom', 'meeting'])[1 + each % 4]), 'people', 10 + each * 7 % 60),
        'V' || lpad(each::text, 3, '0') || '-SALA', sent_on + interval '9 hours',
        case when resolved_on > current_date then null when each % 6 = 5 then 'denied' else 'accepted' end
      from form, generate_series(1, 96) each,
        lateral (select current_date - 13 - (96 - each) * 50 / 96 + round(5 * sin(each / 5.0))::integer as sent_on) as arrival,
        lateral (select sent_on + 2 + each * 11 % 9 + each / 12 as resolved_on) as resolution
      where extract(isodow from sent_on) < 6
      returning id, state, submitted_at, substr(number, 2, 3)::integer as each
    ), moved as (
      insert into state_changes (submission_id, state, changed_at, is_told)
      select id, state, submitted_at + (2 + each * 11 % 9 + each / 12) * interval '1 day', true from sent where state is not null
    )
    select slug from form`,
  )
  await page.goto(`/manage/${rows[0]!.slug}/results`)
  await page.getByRole('heading', { name: 'Cómo van' }).waitFor()
  await take(page, 'progress', 575)
}

/** The states that a form gives to a request: where they are written, and when one of them is chosen. */
async function ofOwnStates(page: Page) {
  const slug = 'ayudas-estancia'
  const answers = {
    centre: 'Universidade de Aveiro',
    country: 'Portugal',
    start: '2027-04-05',
    weeks: 6,
    last: '2027-05-16',
    plan: 'Terminar el capítulo de mi tesis sobre salinas, en el laboratorio que tiene las muestras.',
    name: 'Carla Peñalver',
    trip: 186,
  }
  const { rows } = await database.query<{ id: string }>(
    `with who as (
      insert into users (subject, name, email, is_email_verified) values ('carla', 'Carla Peñalver', 'carla@example.org', true) returning id
    )
    insert into submissions (key, form_id, version, answers, number, submitted_at, person_id, state, own_state)
    select $1, forms.id, published_version, $2, '6TNB-X4RC', date_trunc('day', now()) - interval '3 days 13 hours', who.id, 'reviewing', 'committee'
    from forms, who where slug = $3 returning id`,
    [crypto.randomUUID(), JSON.stringify(answers), slug],
  )
  await database.query(
    `insert into state_changes (submission_id, state, own_state, changed_at, changed_by, message, is_told)
    select $1, 'reviewing', moved.state, date_trunc('day', now()) - moved.before, users.id, moved.message, false
    from users, (values ('report', interval '2 days 14 hours', null),
      ('committee', interval '13 hours 20 minutes', 'El informe es favorable, pero propone pagar sólo cuatro semanas.')) moved (state, before, message)
    where users.email = 'ines@example.org'`,
    [rows[0]!.id],
  )
  await openAs(page, 'ines', `/manage/${slug}/submissions/6TNB-X4RC`)
  const unit = page.getByRole('region', { name: 'Para la comisión' })
  await unit.getByLabel('Número de expediente').fill('2027/014')
  await unit.getByRole('radio', { name: 'Sí' }).check()
  await unit.getByLabel('Ayuda por semana').fill('150')
  await unit.getByLabel('Importe concedido').fill('600')
  await unit.getByLabel('Motivo de la propuesta').fill('Cuatro semanas, como propone el informe.')
  await unit.evaluate((section) => scrollTo(0, section.getBoundingClientRect().top + scrollY - 110))
  await take(page, 'unit-answers', 720)
  await page.getByRole('button', { name: 'Aceptar' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('Concedida en parte').click()
  await dialog.getByLabel('Comentario').fill('Te pagamos cuatro semanas, del 5 de abril al 2 de mayo.')
  await take(page, 'accept-as', 720)
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: /^Solicitud/ }).click()
  await take(page, 'own-states', 790)
  await page.getByRole('button', { name: /^Para la comisión/ }).click()
  await page
    .getByRole('button', { name: /^Número: Importe concedido|Importe concedido/ })
    .first()
    .click()
  await take(page, 'unit-questions', 790)
  await ofFillingIn(page, slug)
  await ofLetters(page, slug)
  await ofLetterFromDocument(page, slug)
}

/** What the unit has written in a spreadsheet, before it is kept. */
async function ofFillingIn(page: Page, slug: string) {
  await database.query(
    `insert into submissions (key, form_id, version, answers, number, submitted_at, person_id, state, team_answers)
    select gen_random_uuid(), form_id, version, answers, other.number, submitted_at + other.later, person_id, 'received', other.filled
    from submissions, (values ('H4QC-9WLD', interval '5 hours', null), ('2PXK-M7TF', interval '1 day 2 hours', '{"weekly": 120}'::jsonb),
      ('W8JN-3RVA', interval '1 day 7 hours', null)) other (number, later, filled)
    where submissions.number = '6TNB-X4RC'`,
  )
  const sheet = aWorkbook({
    sheets: [
      rowsOf([
        ['Número', 'Número de expediente', '¿Está toda la documentación?', 'Ayuda por semana (€)'],
        ['H4QC-9WLD', '2027/015', 'Sí', 150],
        ['2PXK-M7TF', '2027/016', 'Sí', 150],
        ['W8JN-3RVA', '2027/017', 'No', 90],
      ]),
    ],
  })
  await page.goto(`/manage/${slug}/fill-in`)
  await page.getByLabel('Elegir la hoja').setInputFiles({
    name: 'ayudas-estancia.xlsx',
    mimeType: '',
    buffer: Buffer.from(await sheet.arrayBuffer()),
  })
  await page.getByRole('button', { name: 'Guardar 3 respuestas' }).waitFor()
  await take(page, 'fill-in', 668)
}

/** A form that nobody answers: what the unit has written for each person, and what one of them reads. */
async function ofDeliveries(page: Page, receiver: Page) {
  const form = newForm('Curso de primeros auxilios')
  form.pages[0]!.blocks[0]!.questions = [
    { id: 'name', type: 'text', label: 'Nombre y apellidos', required: true },
    { id: 'hours', type: 'number', label: 'Horas', unit: 'h', required: true },
    { id: 'ends', type: 'date', label: 'Último día' },
  ]
  Object.assign(form, {
    responsible: 'Servicio de Prevención',
    contact: 'prevencion@example.org',
    letters: [
      {
        id: 'certificate',
        title: 'Certificado de asistencia',
        text: '{name} ha asistido al curso de primeros auxilios, de {hours}, que terminó el {ends}.',
      },
    ],
  })
  await openAs(page, 'ines', '/manage')
  const slug = await createForm(page, form)
  await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  await database.query('update forms set is_delivered = true where slug = $1', [slug])
  const sheet = aWorkbook({
    sheets: [
      rowsOf([
        ['Número', 'Correo', 'Nombre y apellidos', 'Horas (h)', 'Último día'],
        ['', 'marcos@example.org', 'Marcos Vidal', 20, '19/03/2027'],
        ['', 'lucia.marin@example.org', 'Lucía Marín Soto', 20, '19/03/2027'],
        ['', 'a.benali@example.org', 'Amina Benali', 15, '18/03/2027'],
        ['', 'jon.etxeberria@example.org', 'Jon Etxeberria', 20, '19/03/2027'],
      ]),
    ],
  })
  await page.goto(`/manage/${slug}/deliver`)
  await page.getByLabel('Elegir la hoja').setInputFiles({
    name: 'curso-primeros-auxilios.xlsx',
    mimeType: '',
    buffer: Buffer.from(await sheet.arrayBuffer()),
  })
  const add = page.getByRole('button', { name: 'Añadir 4' })
  await add.waitFor()
  await take(page, 'deliver', 704)
  await add.click()
  await page.getByText('Guardadas 4 respuestas.').waitFor()
  await page.goto(`/manage/${slug}/deliver/new`)
  await page.getByLabel('Último día').fill('2027-03-19')
  await page.getByLabel('Horas').fill('20')
  await page.getByLabel('Nombre y apellidos').fill('Nora Castro Gil')
  await page.getByRole('textbox', { name: 'Correo' }).fill('nora.castro@example.org')
  await take(page, 'deliver-one', 430)
  await database.query(
    `update submissions set number = 'C7KR-Q2XM', submitted_at = '2027-03-22T09:15:00Z'
    from forms where forms.id = form_id and slug = $1 and delivered_to = 'marcos@example.org'`,
    [slug],
  )
  await openAs(receiver, 'marcos', '/sent/C7KR-Q2XM')
  await receiver.getByText('Lo han rellenado para ti.').waitFor()
  await take(receiver, 'received', 440)
}

/** What the form writes with a submission: where it is written, with what can be put in it, and how it is read. */
async function ofLetters(page: Page, slug: string) {
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: 'Documentos', exact: true }).click()
  await page.getByRole('button', { name: 'Certificado de la ayuda' }).first().click()
  await page.getByRole('button', { name: 'Poner un dato de la respuesta' }).click()
  await take(page, 'letter-editor', 690)
  await page.keyboard.press('Escape')
  await page.locator('.datum', { hasText: 'en letra' }).click()
  await page.getByRole('dialog', { name: 'Cómo se escribe el dato' }).waitFor()
  await take(page, 'letter-ways', 440)
  await page.keyboard.press('Escape')
  await page.locator('.passage').click()
  await page.getByRole('button', { name: 'Que salga sólo si…' }).click()
  await page.getByRole('dialog', { name: 'Que salga sólo si…' }).waitFor()
  await take(page, 'letter-passage', 690)
  await page.keyboard.press('Escape')
  await database.query(
    `with accepted as (
      update submissions set state = 'accepted', own_state = 'in-part', answers = answers || '{"identity": "12345678Z"}',
        team_answers = '{"file-number": "2027/014", "weekly": 150, "granted": 600}'
      where number = '6TNB-X4RC' returning id
    )
    insert into state_changes (submission_id, state, own_state, changed_at, is_told)
    select id, 'accepted', 'in-part', date_trunc('day', now()) + interval '9 hours', false from accepted`,
  )
  await page.getByRole('button', { name: 'Cómo queda' }).click()
  await page.getByLabel('Con qué datos').selectOption('6TNB-X4RC')
  await page.getByText('tiene concedida una ayuda de 600').waitFor()
  await take(page, 'letter-preview', 690)
  await page.goto(`/manage/${slug}/submissions/6TNB-X4RC/letters/certificate`)
  await page.getByRole('heading', { name: 'Certificado de la ayuda' }).waitFor()
  await take(page, 'letter', 560)
}

/** One that somebody already had, with what is left to put in it. It is not kept in the form. */
async function ofLetterFromDocument(page: Page, slug: string) {
  await page.goto(`/manage/${slug}/edit`)
  await page.getByRole('button', { name: 'Documentos', exact: true }).click()
  const permit = aWord(
    paragraph('Autorización para la estancia', { style: 'Ttulo' }),
    paragraph('[Nombre de quien firma], como responsable del Servicio de Relaciones Internacionales,'),
    paragraph('AUTORIZA', { isBold: true }),
    paragraph(
      'a D./Dña. ____________________, con DNI ______________, a pasar en ____________________ (centro de destino) desde el __ de ________ de 20__ hasta el __ de ________ de 20__, con una ayuda de ________ euros.',
    ),
    paragraph('Teléfono durante la estancia: ______________'),
    paragraph('Persona de contacto en el centro: ______________'),
    paragraph('En Madrid, a __ de ________ de 20__'),
  )
  await page
    .getByRole('button', { name: 'Desde un documento' })
    .setInputFiles({ name: 'autorizacion.docx', mimeType: '', buffer: Buffer.from(permit) })
  await page.getByRole('button', { name: /huecos: poner/ }).click()
  await page.getByRole('button', { name: /huecos: poner/ }).click()
  await page.getByRole('dialog', { name: 'Qué va en el hueco' }).waitFor()
  await take(page, 'letter-from-document', 600)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await page.getByText('Guardado', { exact: true }).waitFor()
}

/** Which submissions a group sees. */
async function ofParts(page: Page, slug: string) {
  await database.query(
    `insert into users (subject, name, email, groups)
    select 'caretaker-' || nth, 'Conserje ' || nth, 'caretaker-' || nth || '@example.org', array['Conserjería del aulario']
    from generate_series(1, 4) as nth`,
  )
  await page.goto(`/manage/${slug}/members`)
  await page.getByLabel('Añadir a una persona o a un grupo').fill('Conserjería del aulario')
  await page.getByRole('combobox', { name: 'Qué podrá hacer' }).selectOption('partial')
  const dialog = page.getByRole('dialog')
  for (const space of ['Aula 1', 'Salón de actos'])
    await dialog.getByRole('checkbox', { name: space }).click()
  await dialog.getByRole('button', { name: 'Elegir' }).click()
  await page.getByRole('button', { name: 'Añadir' }).click()
  await page
    .getByRole('button', { name: /^Cambiar lo que ve/ })
    .first()
    .click()
  await dialog.waitFor()
  await take(page, 'share-out', 560)
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
}

/** What waits in several requests, with what has arrived to another one. */
async function ofInbox(page: Page) {
  const form: Form = { ...newForm('Préstamo de portátiles'), request: true }
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), id: 'what', label: 'Para qué' }]
  const slug = await createForm(page, form)
  const published = await page.request.post(`/api/manage/forms/${slug}/versions`, {
    headers: origin(page),
    data: { revision: 1 },
  })
  if (published.status() !== 201) throw new Error(`${slug}: ${published.status()}`)
  await database.query(
    `with others as (
      insert into users (subject, name, email) values ('nuria', 'Nuria Ferrer', 'nuria@example.org')
      on conflict (subject) do update set name = excluded.name returning id
    ), sent as (
      insert into submissions (key, form_id, version, answers, number, person_id, submitted_at, state)
      select gen_random_uuid(), forms.id, 1, '{"what": "Un examen"}', arrived.number, people.id,
        date_trunc('day', now()) - arrived.ago + interval '9 hours 12 minutes', arrived.state
      from forms, (values ('K8ZR-2MWT', 3, interval '5 days 47 minutes', 'reviewing'), ('T6NB-9QHC', 5, interval '3 days 2 hours', 'reviewing'),
        ('X4JD-7RVL', 6, interval '26 hours', null)) arrived (number, place, ago, state)
        join (select id, row_number() over (order by email) as place from users where email like '%@example.org') people using (place)
      where slug = $1 returning id, number, submitted_at
    )
    insert into state_changes (submission_id, state, changed_at, changed_by, is_told, corrected)
    select sent.id, 'reviewing', submitted_at + interval '1 day', case when number = 'K8ZR-2MWT' then others.id end, false,
      case when number = 'T6NB-9QHC' then '{}'::jsonb end
    from sent, others where number <> 'X4JD-7RVL'`,
    [slug],
  )
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 1280, height: 700 })
  await page.goto('/to-review')
  await page.getByText('K8ZR-2MWT').waitFor()
  await take(page, 'to-review', 440)

  // The doubts of two forms go over them.
  await database.query(
    `insert into doubts (id, form_id, version, part, text, email, asked_at)
    select gen_random_uuid(), forms.id, 1, 'what', 'No lo entiendo', 'laia@example.org', now() - interval '2 days' * (places.total - place)
    from forms, (values ('ayudas-estancia', 3), ($1, 1)) places (slug, total), generate_series(1, places.total) place
    where forms.slug = places.slug`,
    [slug],
  )
  await page.goto('/to-review')
  await page.getByRole('region', { name: 'Dudas sin responder' }).waitFor()
  await take(page, 'to-answer', 480)
  await database.query('delete from doubts')
  await page.setViewportSize(size)
}

/** Who reviews it corrects something that it has been told. Nothing is kept: the others are as they were. */
async function ofAmendment(page: Page, address: string) {
  await page.goto(address)
  await page.getByRole('button', { name: 'Corregir algún dato' }).click()
  await page.getByLabel('Cuántas personas').fill('12')
  await page.getByRole('button', { name: 'Seguir' }).click()
  await page.getByLabel('Por qué').fill('Por teléfono nos has dicho que sois 12, y no 18.')
  await take(page, 'amend-request', 620)
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click()
  await page.getByRole('button', { name: 'Cancelar' }).click()
}

/** What is asked for, as who has sent it reads it, and what it has changed. */
async function ofCorrections(page: Page, sender: Page, address: string) {
  await page.goto(address)
  await page.getByRole('button', { name: 'Pedir que la corrija' }).click()
  const ask = async (question: string, why: string) => {
    await page.getByRole('button', { name: `Pedir que la corrija «${question}»` }).click()
    await page.getByLabel(`Qué hay que corregir «${question}»`).fill(why)
  }
  await ask('Espacio', 'En la sala de reuniones caben 12 personas. Elige el aula 1 o el salón de actos.')
  await ask('Hasta qué hora', 'A las 11:30 hay otra reserva. ¿Os da tiempo a acabar antes?')
  await take(page, 'ask-correction', 760)
  await page.getByRole('button', { name: 'Seguir' }).click()
  await page.getByRole('button', { name: 'Pedírselo' }).click()
  await page.getByText('Qué se ha hecho').waitFor()
  await sender.goto('/sent/3VFN-8LQZ')
  await sender.getByRole('link', { name: 'Corregir' }).click()
  await sender.getByLabel('Espacio').selectOption('Aula 1')
  await sender.getByLabel('Si quieres explicar algo').fill('Necesitamos las dos horas: nos vale otro día.')
  await sender.getByRole('heading', { name: 'Qué hay que corregir' }).scrollIntoViewIfNeeded()
  await take(sender, 'correct-request', 700)
  await sender.getByRole('button', { name: 'Enviar' }).click()
  await sender.getByText('Hemos recibido lo que has corregido').waitFor()
  await page.reload()
  await page.getByText('Ha cambiado: Espacio').click()
  await page.evaluate(() => scrollTo(0, 0))
  await take(page, 'corrected-request', 720)
  await ofWithdrawal(page, sender)
}

/** Who has just corrected it no longer wants it. */
async function ofWithdrawal(page: Page, sender: Page) {
  await sender.getByRole('button', { name: 'Retirar la solicitud' }).click()
  const dialog = sender.getByRole('dialog')
  await dialog.getByRole('textbox').fill('Hemos encontrado sala en otro edificio.')
  await take(sender, 'withdraw-request', 560)
  await dialog.getByRole('button', { name: 'Retirar la solicitud' }).click()
  await sender.getByText('Has retirado la solicitud').waitFor()
  await page.reload()
  await page.getByText('Hemos encontrado sala').waitFor()
  await page.evaluate(() => scrollTo(0, 0))
  await take(page, 'withdrawn-request', 660)
}

async function ofWhoAnswers(page: Page, name: string, height: number) {
  await page.goto('/material-audiovisual')
  await page.getByLabel('Nombre y apellidos').fill('Lucía Marín')
  await page.getByLabel('Correo').fill('lucia@example.org')
  await page.getByText('Estudio', { exact: true }).click()
  await take(page, name, height)
}

/** With one of its voices, that this browser does not have. */
async function ofReadingAids(page: Page) {
  await page.addInitScript(() => {
    const voices = [{ lang: 'es-ES', localService: true, default: true }]
    Object.defineProperty(globalThis, 'speechSynthesis', { value: { getVoices: () => voices, cancel() {} } })
  })
  await page.goto('/encuesta-comedor')
  await page.getByRole('button', { name: 'Ayudas de lectura' }).click()
  await page.getByText('Crema', { exact: true }).click()
  await page.getByText('Más separación', { exact: true }).click()
  await take(page, 'reading-aids', 700)
}

/** The same page, of a university that has said its colour and its logo. */
async function ofAnotherUniversity(page: Page) {
  const shield = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#7b1e3a"/>
    <path fill="#fff" d="M13 19c7.5-1 13 .5 17.5 4.5v24C26 43.5 20.5 42 13 43z"/>
    <path fill="#e9c3cf" d="M51 19c-7.5-1-13 .5-17.5 4.5v24C38 43.5 43.5 42 51 43z"/></svg>`,
  )
  const file = readLogo(shield)
  if (typeof file === 'string') throw new Error(file)
  await keepLogo(database, file, shield, false)
  await page.route('/brand/style.css', (route) =>
    route.fulfill({ contentType: 'text/css', body: ':root:root { --brand: #7b1e3a; }' }),
  )
  await ofWhoAnswers(page, 'brand', 580)
}
/** What is not understood of a form: who asks it, and who answers several at once. */
async function ofDoubts(creator: Page, visitor: Page) {
  await openAs(creator, 'ines', '/manage')
  await creator.getByRole('heading', { name: 'Mis formularios' }).waitFor()
  const slug = 'ayudas-estancia'
  const letAsk = (takesDoubts: boolean) =>
    creator.request.patch(`/api/manage/forms/${slug}`, { data: { takesDoubts }, headers: origin(creator) })
  await letAsk(true)
  const asked = [
    [
      'letter',
      'hugo@example.org',
      'Me han dicho que sí por correo. ¿Vale eso como carta?',
      '2027-01-11T09:12Z',
    ],
    [
      'letter',
      'nuria@example.org',
      '¿Tiene que llevar sello? En el centro me dicen que ya no lo ponen.',
      '2027-01-11T16:40Z',
    ],
    [
      'letter',
      'pablo@example.org',
      'Hola, sólo tengo un correo de la profesora que me acoge. ¿Sirve?',
      '2027-01-12T08:05Z',
    ],
    [
      'weeks',
      'irene@example.org',
      'Voy tres semanas en marzo y otras dos en mayo. ¿Pongo cinco?',
      '2027-01-12T11:30Z',
    ],
  ] as const
  for (const [part, email, text, at] of asked) {
    const key = crypto.randomUUID()
    await visitor.request.post(`/api/forms/${slug}/doubts`, { data: { key, version: 1, part, email, text } })
    await database.query('update doubts set asked_at = $2 where id = $1', [key, at])
  }
  await database.query(
    `insert into help_opinions (form_id, version, part, solved, unsolved)
    select id, published_version, 'letter', 41, 23 from forms where slug = $1`,
    [slug],
  )
  await visitor.goto(`/${slug}`)
  await visitor.getByLabel('Universidad o centro de destino').fill('Instituto Superior de Muestra')
  await visitor.getByRole('button', { name: '¿Tienes alguna duda? Pregúntala' }).click()
  await visitor.getByLabel('Sobre qué').selectOption({ label: '¿Cuántas semanas?' })
  await visitor
    .getByRole('textbox', { name: 'Tu duda' })
    .fill('Voy tres semanas en marzo y otras dos en mayo. ¿Pongo cinco?')
  await visitor.getByRole('textbox', { name: 'Tu correo' }).fill('irene@example.org')
  await visitor.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await visitor.mouse.move(0, 0)
  await takePart(visitor.getByRole('region', { name: 'Pregunta tu duda' }), 'ask-doubt')

  await creator.goto(`/manage/${slug}/doubts`)
  await creator.getByRole('button', { name: 'Responder a hugo@example.org', exact: true }).click()
  await creator
    .getByRole('textbox', { name: 'Tu respuesta' })
    .fill('Sí, si lo envían desde una dirección del centro. Guárdalo en PDF, con la fecha a la vista.')
  await creator.getByRole('checkbox', { name: /^pablo/ }).check()
  await creator.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await take(creator, 'doubts', 620)
  // Something that is not in the help yet.
  await creator.getByRole('button', { name: 'Cancelar' }).click()
  await creator.getByRole('button', { name: 'Responder a nuria@example.org', exact: true }).click()
  await creator
    .getByRole('textbox', { name: 'Tu respuesta' })
    .fill('No hace falta. Basta con la firma de quien te acoge.')
  await creator.getByRole('checkbox', { name: 'Añadirla también a la ayuda' }).check()
  await creator.getByRole('button', { name: 'Enviar la respuesta' }).click()
  const help = creator.getByRole('textbox', { name: 'Más ayuda', exact: true })
  await help.getByText('No hace falta. Basta').click()
  await creator.keyboard.press('Home')
  await creator.keyboard.insertText('¿Tiene que llevar sello?')
  await creator.keyboard.press('Enter')
  await creator.keyboard.press('ArrowUp')
  await creator.keyboard.press('Shift+End')
  await creator.keyboard.press('ControlOrMeta+b')
  await creator.keyboard.press('End')
  await creator.evaluate(() => scrollTo(0, 0))
  await take(creator, 'change-help', 892)
  await creator.getByRole('button', { name: 'Cancelar' }).click()
  await database.query('delete from doubts')
  await database.query('delete from help_opinions')
  await letAsk(false)
}

const largeOrSmall = {
  id: 'room',
  type: 'choice',
  label: 'Sala',
  options: [
    { id: 'large', label: 'La grande, para 12 personas' },
    { id: 'small', label: 'La pequeña, para 6' },
  ],
}
const withComputers = {
  ...largeOrSmall,
  options: [...largeOrSmall.options, { id: 'pc', label: 'La de los ordenadores' }],
}
const dayOfRoom = { id: 'day', type: 'date', label: 'Día' }
const peopleInRoom = { id: 'people', type: 'number', label: '¿Cuántas personas sois?' }
const reserveWith = (questions: object[]) =>
  ({
    ...newForm('Reserva de salas de estudio'),
    pages: [{ id: 'p1', title: 'La reserva', blocks: [{ id: 'b1', questions }] }],
  }) as Form

/** A form that has been published several times, by two people. */
async function ofVersions(page: Page) {
  await openAs(page, 'ines', '/manage')
  await page.getByRole('heading', { name: 'Mis formularios' }).waitFor()
  const headers = origin(page)
  const ask = async (method: string, path: string, data?: object) => {
    const response = await page.request.fetch(`/api/manage/forms${path}`, { method, headers, data })
    if (!response.ok()) throw new Error(`${path}: ${response.status()}`)
    return response.json()
  }
  const { slug } = await ask('POST', '', { form: reserveWith([largeOrSmall, dayOfRoom]) })
  await ask('POST', `/${slug}/versions`, { revision: 1 })
  const save = async (questions: object[]) => {
    const { revision } = await ask('GET', `/${slug}/draft`)
    return ask('PUT', `/${slug}/draft`, { form: reserveWith(questions), revision })
  }
  const { revision } = await save([
    withComputers,
    { ...dayOfRoom, label: '¿Qué día la quieres?' },
    peopleInRoom,
  ])
  await ask('POST', `/${slug}/versions`, { revision, note: 'Abre la sala de los ordenadores' })
  await ask('POST', `/${slug}/help`, {
    version: 2,
    texts: [{ place: 'people.moreHelp', text: 'Cuenta también a quien viene sólo un rato.' }],
  })
  const dates = ['2026-10-05T09:12Z', '2026-12-14T10:40Z', '2027-01-08T12:05Z']
  await Promise.all(
    dates.map((at, index) =>
      database.query(
        `update form_versions set published_at = $2,
          published_by = case when number = 2 then (select id from users where name like 'Marcos%' limit 1) else published_by end
        from forms where forms.id = form_id and slug = $1 and number = $3`,
        [slug, at, index + 1],
      ),
    ),
  )
  await page.goto(`/manage/${slug}/versions`)
  await page.getByText('Abre la sala de los ordenadores').waitFor()
  await take(page, 'versions', 560)
}

/** The expenses of a trip, after the aid that was given for it. */
async function ofNextForms(page: Page, sender: Page) {
  await openAs(page, 'ines', '/manage')
  const title = 'Justificar los gastos de una estancia'
  const next = await createForm(page, {
    ...(travelExpenses as Form),
    title,
    audience: 'Quien ha tenido una ayuda de este curso',
    responsible: 'Oficina de Movilidad',
    contact: 'movilidad@example.org',
  })
  const headers = origin(page)
  await page.request.post(`/api/manage/forms/${next}/versions`, { headers, data: { revision: 1 } })
  await page.request.patch(`/api/manage/forms/${next}`, { headers, data: { needsAccount: true } })
  const slug = 'ayudas-estancia'
  await page.goto(`/manage/${slug}/settings/next/${next}`)
  await page.getByLabel('Salida').selectOption('Primer día')
  await page.getByLabel('Vuelta').selectOption('Último día')
  await page.getByLabel('¿Te han adelantado algo?').selectOption('Importe concedido')
  await take(page, 'next-form', 1020)
  await page.getByRole('button', { name: 'Ofrecerlo' }).click()
  await page.getByText('Ya se ofrece').waitFor()

  const number = 'D3HV-7QKP'
  const answers = {
    centre: 'Universidade de Aveiro',
    country: 'Portugal',
    start: '2026-11-02',
    weeks: 4,
    last: '2026-11-29',
  }
  await openAs(sender, 'marcos', '/sent')
  await database.query(
    `insert into submissions (key, form_id, version, answers, number, submitted_at, person_id, state, own_state, team_answers)
    select $1, forms.id, published_version, $2, $3, '2026-10-05T10:20Z', users.id, 'accepted', 'accepted', '{"granted": 600}'
    from forms, users where slug = $4 and email = 'marcos@example.org'`,
    [
      crypto.randomUUID(),
      JSON.stringify({ ...answers, name: 'Marcos Vidal', plan: 'Medir salinas.' }),
      number,
      slug,
    ],
  )
  await database.query(
    `insert into state_changes (submission_id, state, own_state, changed_at, is_told)
    select id, 'accepted', 'accepted', '2026-10-14T09:05Z', true from submissions where number = $1`,
    [number],
  )
  await sender.goto(`/sent/${number}`)
  await sender.getByText('Ahora puedes rellenar').waitFor()
  await take(sender, 'next-offered', 500)
  await sender.getByRole('button', { name: `Empezar: ${title}` }).click()
  await sender.getByText('vienen de').waitFor()
  await take(sender, 'next-begun', 560)
}

/** A form that looks like a trick: who tells it, and who reviews what several people have told. */
/** The home page with two of them, and the page where one is changed. */
async function ofSections(creator: Page, visitor: Page, administrator: Page) {
  await openAs(creator, 'ines', '/manage')
  await openAs(administrator, 'lorena', '/sections')
  const headers = origin(administrator)
  const sections = [
    {
      name: 'Espacios',
      summary: 'Aulas, laboratorios y el material para usarlos.',
      contact: 'espacios@example.org',
      forms: ['aula-curso', 'seguridad-laboratorio', 'encuesta-edificio', 'material-audiovisual'],
    },
    {
      name: 'Estudiantes',
      summary: 'Ayudas, actividades y todo lo que no es una clase.',
      forms: ['ayudas-estancia', 'carrera-popular', 'practicas-laboratorio', 'prueba-nivel'],
    },
  ]
  for (const { name, forms, ...said } of sections) {
    const made = await administrator.request.post('/api/manage/sections', { data: { name }, headers })
    const address = `/api/manage/sections/${(await made.json()).slug}`
    await administrator.request.patch(address, { data: said, headers })
    await administrator.request.post(`${address}/allowlist`, {
      data: { emails: ['ines@example.org'] },
      headers,
    })
    await database.query(
      'update forms set section_id = (select id from sections where name = $1) where is_listed and slug = any($2)',
      [name, forms],
    )
  }
  await visitor.goto('/')
  await visitor.getByRole('region', { name: 'Espacios' }).waitFor()
  await take(visitor, 'home', 500)
  await administrator.goto('/sections/espacios')
  await administrator.getByRole('heading', { name: 'Sus formularios' }).waitFor()
  await take(administrator, 'section', 815)

  const slug = await createForm(creator, newForm('Aviso de una avería'))
  await creator.goto(`/manage/${slug}/settings`)
  await creator.getByRole('checkbox', { name: 'Que salga en la página de inicio' }).click()
  await creator.getByLabel('En qué sección').selectOption('Espacios')
  await creator.getByRole('region', { name: 'Página de inicio' }).getByText('Guardado').waitFor()
  await takeGroup(creator, 'Página de inicio', 'choose-section')
  await database.query('delete from sections')
}

/** A request that somebody has sent with an email, and where it is said that it can be done. */
const daysAgo = (days: number) => `date_trunc('day', now(), 'Europe/Madrid') - interval '${days} days'`

async function ofEmails(page: Page) {
  await openAs(page, 'ines', '/manage')
  const form: Form = {
    ...newForm('Ayudas de matrícula'),
    request: true,
    responsible: 'Servicio de Ayudas',
    contact: 'ayudas@example.org',
  }
  form.pages[0]!.blocks[0]!.questions = [
    { id: 'name', type: 'text', label: 'Tu nombre', required: true },
    { id: 'email', type: 'email', label: 'Tu correo', required: true },
    { id: 'what', type: 'text', label: 'Qué necesitas', required: true, multiline: true },
    { id: 'papers', type: 'file', label: 'Documentos', kinds: ['pdf'], maxFiles: 3 },
  ]
  const slug = await createForm(page, form)
  const headers = origin(page)
  await page.request.post(`/api/manage/forms/${slug}/versions`, { data: { revision: 1 }, headers })
  const answers = { text: 'what', name: 'name', address: 'email', files: 'papers' }
  const byEmail = `/api/manage/forms/${slug}/by-email`
  await page.request.put(byEmail, { data: { isOn: true, answers }, headers })
  await page.goto(`/manage/${slug}/settings`)
  await page.getByText('Qué va a cada pregunta').waitFor()
  await takeGroup(page, 'Solicitudes por correo', 'by-email-settings')

  const pdf = `%PDF-1.4\n${'%'.repeat(182_000)}\n%%EOF`
  await writeTo(slug, {
    from: 'Nuria Ferrer <nuria@example.org>',
    subject: 'Ayuda para el segundo plazo',
    text: 'Hola:\n\nHe perdido el trabajo en noviembre y no puedo pagar el segundo plazo de la matrícula. ¿Puedo pedir todavía alguna ayuda? Adjunto el certificado.\n\nGracias,\nNuria',
    files: [
      { name: 'certificado.pdf', content: pdf },
      { name: 'resguardo.exe', content: 'MZ' },
    ],
  })
  for (;;) {
    const response = await page.request.get(`/api/manage/forms/${slug}/submissions`)
    if ((await response.json()).total > 0) break
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  await database.query(
    `update submissions set number = 'P7KD-3WXN', submitted_at = ${daysAgo(4)} + interval '9 hours 42 minutes'
    where form_id = (select id from forms where slug = $1)`,
    [slug],
  )
  await page.goto(`/manage/${slug}/submissions/P7KD-3WXN`)
  await page.getByText('Correo recibido').waitFor()
  await take(page, 'received-email', 620)
  await ofConversation(page, slug, 'P7KD-3WXN')
  await ofSavedTexts(page, slug, 'P7KD-3WXN')
  await ofJoining(page, slug)
}

/** In the request that is open: what the unit asks, and what who sent it answers by email. */
async function ofConversation(page: Page, slug: string, number: string) {
  const region = page.getByRole('region', { name: 'Mensajes' })
  await region.getByRole('button', { name: 'Escribir' }).click()
  await region
    .getByRole('textbox')
    .fill(
      'Hola, Nuria: sí, la ayuda de emergencia está abierta todo el curso.\n\nPara pedirla nos falta tu último recibo de la matrícula. ¿Nos lo puedes mandar contestando a este correo?',
    )
  await region.getByRole('button', { name: 'Enviar' }).click()
  await region.getByRole('listitem').waitFor()
  const { rows } = await database.query<{ toAnswer: string; toRead: string }>(
    `select email_code as "toAnswer", reply_code as "toRead" from submissions where number = $1`,
    [number],
  )
  const { toAnswer, toRead } = rows[0]!
  await writeTo(`re.${toAnswer.toLowerCase()}`, {
    from: 'Nuria Ferrer <nuria@example.org>',
    subject: 'Re: Te han escrito sobre tu solicitud',
    text: 'Muchas gracias. Aquí va el recibo.',
    files: [{ name: 'recibo.pdf', content: `%PDF-1.4\n${'%'.repeat(96_000)}\n%%EOF` }],
  })
  const address = `/api/manage/forms/${slug}/submissions/${number}`
  for (;;) {
    const response = await page.request.get(address)
    if ((await response.json()).request.isUnanswered) break
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  await database.query(
    `update submission_messages set sent_at = case when is_of_unit then now() end, send_at = null,
      at = case when is_of_unit then ${daysAgo(4)} + interval '11 hours 20 minutes' else ${daysAgo(3)} + interval '8 hours 55 minutes' end
    where submission_id = (select id from submissions where number = $1)`,
    [number],
  )
  await page.reload()
  await region.getByText('Aquí va el recibo').waitFor()
  await takePart(region, 'request-messages')
  await page.goto(`/reply/${toRead}`)
  await region.getByText('Aquí va el recibo').waitFor()
  await takePart(region, 'own-messages')
}

/** In the same request: what the unit says to everybody, and one more that is being written. */
async function ofSavedTexts(page: Page, slug: string, number: string) {
  const texts = {
    'Falta el recibo':
      'Para seguir nos falta tu último recibo de la matrícula. Mándalo contestando a este correo.',
    'Plazo cerrado': 'El plazo de esta ayuda ya ha acabado. La próxima convocatoria sale en septiembre.',
    'Venir a la oficina':
      'Estamos en el edificio de Rectorado, de lunes a viernes, de 9:00 a 14:00. Trae tu carné.',
  }
  for (const [name, text] of Object.entries(texts))
    await page.request.put(`/api/manage/forms/${slug}/texts`, { data: { name, text }, headers: origin(page) })
  await page.goto(`/manage/${slug}/submissions/${number}`)
  const region = page.getByRole('region', { name: 'Mensajes' })
  await region.getByRole('button', { name: 'Contestar', exact: true }).click()
  await region
    .getByRole('textbox')
    .fill('Ya lo tenemos todo. La comisión se reúne el día 20, y te escribiremos ese mismo día.')
  await region.getByRole('button', { name: 'Textos guardados' }).click()
  await region.getByLabel('Guardar lo que has escrito, con el nombre').fill('Ya está todo')
  // All of it has to be above the bar at the foot of the window.
  await page.setViewportSize({ ...page.viewportSize()!, height: 1400 })
  await takePart(region.locator('form'), 'saved-texts')
}

/** The same person writes another email about the same thing. */
async function ofJoining(page: Page, slug: string) {
  await writeTo(slug, {
    from: 'Nuria Ferrer <nuria@example.org>',
    subject: 'Familia numerosa',
    text: 'Hola:\n\nSe me olvidó deciros que tengo el título de familia numerosa, por si cuenta para la ayuda.\n\nNuria',
  })
  const list = `/api/manage/forms/${slug}/submissions`
  let number: string | undefined
  while (!number) {
    const { submissions } = await (await page.request.get(list)).json()
    number = submissions.find((one: { number: string }) => one.number !== 'P7KD-3WXN')?.number
  }
  await database.query(`update submissions set number = 'R5TN-8LHC' where number = $1`, [number])
  await page.goto(`/manage/${slug}/submissions/R5TN-8LHC`)
  await page.getByRole('button', { name: 'Juntarla con ella' }).click()
  await takePart(page.getByRole('dialog'), 'join-requests')
  // As it was before, for the other pictures.
  await page.getByRole('button', { name: 'Juntarlas' }).click()
  await page.getByText('ya está aquí').waitFor()
}

async function ofReports(creator: Page, visitor: Page, administrator: Page) {
  await openAs(creator, 'ines', '/manage')
  await creator.getByRole('heading', { name: 'Mis formularios' }).waitFor()
  const form = newForm('Renueva tu cuenta de la universidad')
  form.pages[0]!.blocks[0]!.questions = [
    { ...newQuestion('email'), label: 'Correo de la universidad', required: true },
    { ...newQuestion('text'), label: 'Contraseña actual', required: true },
    { ...newQuestion('text'), label: 'Repite la contraseña', required: true },
    { ...newQuestion('text'), label: 'Teléfono' },
  ]
  const slug = await createForm(creator, form)
  await creator.request.post(`/api/manage/forms/${slug}/versions`, {
    data: { revision: 1 },
    headers: origin(creator),
  })
  const told = [
    { reasons: ['passwords'] },
    {
      reasons: ['impostor'],
      details: 'He llamado al servicio de informática y me dicen que no es suyo.',
      email: 'hugo@example.org',
    },
    {
      reasons: ['passwords', 'impostor'],
      details: 'Me ha llegado por correo y dice que si no lo relleno hoy me borran la cuenta.',
      email: 'lucia@example.org',
    },
  ]
  for (const report of told)
    await visitor.request.post(`/api/forms/${slug}/reports`, {
      data: { key: crypto.randomUUID(), ...report },
    })
  await visitor.goto(`/${slug}/report`)
  await visitor.getByText('Pide contraseñas, claves o datos del banco').click()
  await take(visitor, 'report', 560)
  await openAs(administrator, 'lorena', `/reports/${slug}`)
  await administrator.getByRole('heading', { name: 'Qué dicen' }).waitFor()
  await take(administrator, 'reports', 590)

  // Most of the times it is only a question that nobody understands.
  const usual = 'material-audiovisual'
  await visitor.request.post(`/api/forms/${usual}/reports`, {
    data: { key: crypto.randomUUID(), reasons: ['personal'] },
  })
  const decide = (decision: object) =>
    administrator.request.put(`/api/reports/${usual}`, {
      data: decision,
      headers: origin(administrator),
    })
  await decide({
    status: 'suspended',
    from: 'pending',
    message: 'Di para qué hace falta el teléfono, o quita esa pregunta.',
  })
  await creator.goto(`/manage/${usual}/settings`)
  await creator.getByText('Cuando lo vuelvan a abrir').waitFor()
  await take(creator, 'suspended', 420)
  await decide({ status: 'fine', from: 'suspended' })
}

async function startServer(): Promise<ChildProcess> {
  const server = spawn('node', ['e2e/server.ts'], {
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  for (;;) {
    if (server.exitCode !== null) throw new Error('The server has not started.')
    if (
      await fetch(`${baseURL}/healthz`).then(
        ({ ok }) => ok,
        () => false,
      )
    )
      return server
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
}

const server = await startServer()
const database = openDatabase(addressOf('kaduforms_e2e'), () => undefined)
const browser = await chromium.launch({ env: { ...process.env, LANGUAGE: 'es' } })
try {
  const usual = { baseURL, locale: 'es-ES', deviceScaleFactor: 1.5 }
  const open = async (width: number, isMobile = false) => {
    const context = await browser.newContext({ ...usual, isMobile, viewport: { width, height: 700 } })
    context.setDefaultTimeout(8000)
    return context.newPage()
  }
  await ofWhoAnswers(await open(1180), 'fill', 580)
  await ofWhoAnswers(await open(360, true), 'fill-phone', 672)
  await ofReadingAids(await open(360, true))
  await ofMatrix(await open(1180))
  await ofImages(await open(1180))
  await ofFiles(await open(1180))
  await ofWhoManages(await open(1180))
  await ofOwnSubmissions(await open(1180))
  await ofDoubts(await open(1180), await open(1180))
  await ofReports(await open(1180), await open(1180), await open(1180))
  await ofSections(await open(1180), await open(1180), await open(1180))
  await ofEmails(await open(1180))
  await ofScore(await open(1180))
  await ofPractice(await open(1180))
  await ofCorrecting(await open(1180))
  await ofRequests(await open(1180), await open(1180), await open(1180))
  await ofOwnStates(await open(1180))
  await ofDeliveries(await open(1180), await open(1180))
  await ofVersions(await open(1180))
  await ofProgress(await open(1180))
  await ofNextForms(await open(1180), await open(1180))
  await ofAnotherUniversity(await open(1180))
} finally {
  await browser.close()
  await database.end()
  server.kill()
  await once(server, 'exit')
}
