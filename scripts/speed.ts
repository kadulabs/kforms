// How long the pages of who manages a form take when it has received a lot. It is not a test: it depends on the machine.
//
//   node scripts/speed.ts [submissions, 20000] [other forms of the same person, 300]
import { type Form, newForm, type Question } from '../packages/core/src/index.ts'
import { migrate, openDatabase } from '../packages/server/src/database.ts'
import { keepPerson } from '../packages/server/src/people.ts'
import { publishForm } from '../packages/server/src/publishing.ts'
import { createDatabase, startServices } from '../packages/server/test/database.ts'
import { headersOf, ines, startApp } from '../packages/server/test/start-app.ts'

const [submissions, others] = [process.argv[2] ?? 20_000, process.argv[3] ?? 300].map(Number)

const options = (total: number, name: string) =>
  Array.from({ length: total }, (_, index) => ({ id: `${name}${index}`, label: `Opción ${index}` }))
const questions: Question[] = [
  { id: 'centre', type: 'choice', label: 'Centro', options: options(12, 'c') },
  { id: 'group', type: 'choice', label: 'Grupo', options: options(200, 'g') },
  { id: 'days', type: 'choices', label: 'Días', options: options(7, 'd') },
  { id: 'title', type: 'text', label: 'Para qué es' },
  { id: 'why', type: 'text', label: 'Por qué', multiline: true },
  { id: 'people', type: 'number', label: 'Personas' },
  { id: 'date', type: 'date', label: 'Qué día' },
]
function aForm(title: string, isRequest = false): Form {
  const form = newForm(title)
  form.pages[0]!.blocks[0]!.questions = questions
  return { ...form, ...(isRequest && { request: true }) }
}

startServices('database')
const { url, drop } = await createDatabase()
const database = openDatabase(url, (error) => process.stderr.write(`${error.message}\n`))
try {
  await migrate(database)
  const app = startApp(database)
  const owner = await keepPerson(database, ines)
  await publishForm(database, 'aulas', aForm('Solicitud de un aula', true), owner)
  // oxlint-disable-next-line no-await-in-loop -- It is only to prepare it.
  for (let index = 0; index < others!; index++)
    await publishForm(database, `otro-${index}`, aForm('Otro'), owner)
  await database.query(
    `insert into users (subject, name, email, is_email_verified)
      select 'p' || i, 'Persona ' || i, 'p' || i || '@example.org', true from generate_series(1, 3000) as i`,
  )
  await database.query(
    `insert into submissions (form_id, version, number, answers, key, submitted_at, person_id, state)
      select forms.id, 1, 'KF-' || i, jsonb_build_object('centre', jsonb_build_object('option', 'c' || i % 12),
        'group', jsonb_build_object('option', 'g' || i % 200), 'days', jsonb_build_array(jsonb_build_object('option', 'd' || i % 7)),
        'title', 'Curso número ' || i, 'why', repeat('Porque hace falta. ', 12), 'people', i % 90, 'date', '2027-03-15'),
        gen_random_uuid(), now() - i * interval '10 minutes', users.id, (array['received', 'accepted'])[1 + i % 2]
      from generate_series(1, $1::integer) as i join forms on slug = 'aulas' join users on subject = 'p' || 1 + i % 3000`,
    [submissions],
  )
  await database.query(
    `insert into state_changes (submission_id, state, changed_at, is_told)
      select id, state, submitted_at + interval '3 days', true from submissions where state <> 'received'`,
  )
  await database.query('analyze')

  const headers = await headersOf(database, ines)
  const look = async (name: string, address: string) => {
    const times: number[] = []
    for (let time = 0; time < 3; time++) {
      const start = performance.now()
      // oxlint-disable-next-line no-await-in-loop -- One after another: they are being measured.
      const { statusCode } = await app.inject({ url: address, headers })
      if (statusCode !== 200) throw new Error(`${address}: ${statusCode}`)
      times.push(performance.now() - start)
    }
    process.stdout.write(
      `${name.padEnd(30)}${Math.round(Math.min(...times))
        .toString()
        .padStart(6)} ms\n`,
    )
  }
  const form = '/api/manage/forms/aulas'
  for (const [name, address] of Object.entries({
    'Página de inicio': '/api/forms',
    'Mis formularios': '/api/manage/forms',
    'Por revisar': '/api/manage/requests',
    Respuestas: `${form}/submissions`,
    'Respuestas, buscando': `${form}/submissions?search=curso%2077`,
    'Una respuesta': `${form}/submissions/KF-77`,
    Resumen: `${form}/results`,
    'Hoja de cálculo': `${form}/submissions.xlsx`,
    'Responder el formulario': '/api/forms/aulas',
  }))
    // oxlint-disable-next-line no-await-in-loop -- The same.
    await look(name, address)
  await app.close()
} finally {
  await database.end()
  await drop()
}
