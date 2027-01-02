import { readFileSync } from 'node:fs'
import {
  addInside,
  change,
  changeForm,
  changeKey,
  type Form,
  newForm,
  newOption,
  newQuestion,
  type PartChanges,
  type Question,
  questionsOf,
  remove,
  writeForm,
} from '@kaduforms/core'
import { describe, expect, test } from 'vitest'
import { changesOf } from '../src/publish/changes.ts'
import { readFile } from '../src/publish/definition-file.ts'
import { toCorrect, withFiles } from '../src/publish/mistakes.ts'
import { doubtsOfScore } from '../src/publish/score.ts'
import { secretsAskedIn } from '../src/publish/secrets.ts'
import { toFill } from '../src/publish/to-fill.ts'

const content = readFileSync(new URL('../../../examples/material-audiovisual.json', import.meta.url), 'utf8')
const example = JSON.parse(content) as Form
const file = new URL('../../../examples/seguridad-laboratorio.json', import.meta.url)
const quiz = JSON.parse(readFileSync(file, 'utf8')) as Form

describe('what is still between brackets, and where', () => {
  test('nothing, in a form that says everything', () => {
    expect(toFill(example)).toEqual([])
  })

  test('once for each part, with everything that it has', () => {
    const form = structuredClone(example)
    const [first] = form.pages
    const [block] = first!.blocks
    const [question] = block!.questions
    Object.assign(form, { responsible: '[Tu unidad]', contact: '[tu correo]' })
    form.look = { logo: { sha256: 'a'.repeat(64), width: 10, height: 10, alt: '[Qué se ve]' } }
    block!.description = 'Trae [lo que haga falta].'
    question!.help = 'Sólo hay para [cuántos].'
    expect(toFill(form)).toEqual([
      { blanks: ['[Tu unidad]', '[tu correo]'], where: 'Datos del formulario' },
      { blanks: ['[Qué se ve]'], where: 'Aspecto', part: '/look' },
      { blanks: ['[lo que haga falta]'], where: expect.stringContaining('bloque'), part: block!.id },
      { blanks: ['[cuántos]'], where: expect.stringContaining(question!.label), part: question!.id },
    ])
  })

  test('also in what is not of the pages that are answered', () => {
    const asked = { ...newQuestion('text'), id: 'file', label: 'Expediente de [qué unidad]' }
    const form: Form = {
      ...newForm('Permisos'),
      request: true,
      requestStates: [{ id: 'paid', kind: 'accepted', label: '[Cómo se llama]' }],
      letters: [{ id: 'permit', title: 'Permiso', text: '[Cargo], en [dónde]' }],
      team: { id: 'team', title: '', blocks: [{ id: 'office', questions: [asked] }] },
    }
    expect(toFill(form)).toEqual(
      expect.arrayContaining([
        { blanks: ['[Cargo]', '[dónde]'], where: 'Documento «Permiso»', part: '/letters/permit' },
        { blanks: ['[Cómo se llama]'], where: 'Solicitud', part: '/request' },
        { blanks: ['[qué unidad]'], where: expect.stringContaining('Expediente'), part: 'file' },
      ]),
    )
  })
})

/** What is found in a form with only that question. */
const asking = (label: string) => {
  const form = newForm('Una prueba')
  form.pages[0]!.blocks[0]!.questions = [{ ...newQuestion('text'), label }]
  return secretsAskedIn(form)
}

describe('what nobody should write in a form', () => {
  test.each([
    'Contraseña',
    'Repite la CONTRASEÑA actual:',
    'Usuario y contraseña del campus virtual',
    'La teva contrasenya',
    'Contrasinal da conta',
    'Zure pasahitza',
    'Your current password',
    'Clave',
    'Escribe tu clave',
    'Clave de acceso al correo',
    'Clau d’accés',
    'PIN de la tarjeta',
    'Número de la tarjeta y CVV',
    'Código de verificación que te ha llegado',
  ])('«%s» asks for it', (label) => {
    expect(asking(label)).toEqual([{ label, where: 'Página 1', part: expect.any(String) }])
  })

  test.each([
    'Nombre y apellidos',
    'Palabras clave',
    'Clave de la asignatura',
    'Puntos clave de la sesión',
    '¿Quieres un pin de recuerdo?',
    'Opinión sobre el código de conducta',
    'Número de la tarjeta universitaria',
    'Spinoza',
  ])('«%s» does not', (label) => {
    expect(asking(label)).toEqual([])
  })

  test('in a row of a table, and not in what is explained', () => {
    const form = structuredClone(example)
    const [question] = form.pages[0]!.blocks[0]!.questions
    question!.help = 'No escribas tu contraseña.'
    expect(secretsAskedIn(form)).toEqual([])
    const table = newQuestion('matrix')
    Object.assign(table, { label: 'Tus datos', rows: [newOption('Usuario'), newOption('Contraseña')] })
    form.pages[0]!.blocks[0]!.questions.push(table)
    expect(secretsAskedIn(form)).toEqual([
      { label: 'Contraseña', where: expect.stringContaining('«Tus datos»'), part: table.id },
    ])
  })
})

const column = (id: string, type: string, label: string, more: object = {}) => ({
  id,
  type,
  label,
  ...more,
})
const withColumns = (...columns: object[]) => {
  const form = structuredClone(example)
  const table = { ...newQuestion('table'), id: 'costs', label: 'Gastos', columns } as Question
  form.pages[0]!.blocks[0]!.questions.push(table)
  return form
}

const result = (formula: string) => column('result', 'number', 'Importe', { calculation: { formula } })

describe('the columns of a table', () => {
  const kind = (...options: string[]) =>
    column('kind', 'choice', 'Tipo', { options: options.map((label, index) => ({ id: `k${index}`, label })) })

  test.each([
    [[], 'No tiene columnas', undefined],
    [[column('one', 'text', '')], 'Una de sus columnas no tiene nombre', 'edited-column-one'],
    [
      [column('one', 'text', 'Nombre'), column('two', 'email', 'Nombre')],
      'La columna «Nombre» está repetida',
      'edited-column-two',
    ],
    [
      [column('one', 'number', 'Importe', { min: 3, max: 1 })],
      'En la columna «Importe», el mínimo va después del máximo',
      'edited-column-one-min',
    ],
    [[kind('Tren', '')], 'En la columna «Tipo» falta escribir las opciones', 'edited-option-k1'],
    [[kind('Tren', 'Tren')], 'En la columna «Tipo» hay una opción repetida', 'edited-option-k1'],
    [[kind()], 'En la columna «Tipo» falta escribir las opciones', 'edited-column-kind'],
    [
      [column('one', 'text', 'Nombre'), result('')],
      'Columna «Importe». Falta decir cómo se calcula',
      'edited-column-result-formula',
    ],
    [
      [column('one', 'text', 'Nombre'), result('{one} * 2')],
      'Columna «Importe». Con «*» hace falta un número, y hay un texto',
      'edited-column-result-formula',
    ],
    [[result('1')], 'Todas sus columnas se calculan: no hay nada que rellenar', undefined],
  ])('%j', (columns, what, field) => {
    expect(toCorrect(withColumns(...columns))).toEqual([
      { what, where: 'Tus datos, «Gastos»', part: 'costs', ...(field && { field }) },
    ])
  })

  test('there is no room for more than ten', () => {
    const many = Array.from({ length: 11 }, (_, index) => column(`c${index}`, 'text', `Columna ${index}`))
    expect(toCorrect(withColumns(...many))).toMatchObject([
      { what: 'Tiene más de diez columnas, y no caben' },
    ])
  })

  test('one that asks for a password, and one that is different', () => {
    const before = withColumns(column('user', 'text', 'Usuario'))
    const after = withColumns(column('user', 'text', 'Usuario'), column('key', 'text', 'Contraseña'))
    expect(secretsAskedIn(after)).toMatchObject([{ label: 'Contraseña', part: 'costs' }])
    expect(changesOf(before, after, 0)).toMatchObject([
      { kind: 'Cambia', name: '«Gastos»', detail: 'cambian sus columnas.' },
    ])
  })
})

const off = (label: string, more: object = {}) => ({ id: 'off', label, ...more })
describe('the days of a schedule', () => {
  test.each([
    [{ days: [] }, 'No deja elegir ningún día de la semana', undefined],
    [
      { daysOff: [off(' ', { from: '2027-03-22' })] },
      'A unos días que no se cuentan les falta el nombre',
      'edited-day-off-off',
    ],
    [{ daysOff: [off('Navidad')] }, 'Falta la fecha de «Navidad»', 'edited-day-off-off-from'],
    [
      { daysOff: [off('Navidad', { from: '2027-12-23', to: '2027-01-07' })] },
      '«Navidad» acaba antes de empezar',
      'edited-day-off-off-from',
    ],
    [{ min: '2027-05-01', max: '2027-02-01' }, expect.stringMatching(/fecha/), expect.stringMatching(/./)],
    [{ earliest: '20:00', latest: '08:00' }, expect.stringMatching(/hora/), expect.stringMatching(/./)],
  ])('%j', (more, what, field) => {
    const form = structuredClone(example)
    const schedule = { ...newQuestion('schedule'), id: 'weeks', label: 'Cuándo', ...more } as Question
    form.pages[0]!.blocks[0]!.questions.push(schedule)
    expect(toCorrect(form)).toEqual([
      { what, where: expect.stringContaining('«Cuándo»'), part: 'weeks', ...(field && { field }) },
    ])
  })
})

describe('what is worth a look before publishing a questionnaire', () => {
  test('what a person has to correct', () => {
    expect(doubtsOfScore(quiz)).toEqual([
      {
        what: '2 preguntas las corrige una persona',
        where:
          '«Alguien se quema con un producto. Cuenta qué harías.» y «Haz una foto de tu mesa al acabar la práctica».',
        part: 'burn',
      },
    ])
    expect(doubtsOfScore({ ...quiz, quiz: false })).toEqual([])
    expect(doubtsOfScore(example)).toEqual([])
  })

  test('that nobody has said which one is right, or that it is worth nothing', () => {
    let form = remove(remove(quiz, 'burn'), 'photo')
    form = changeKey(form, 'spill', { right: undefined })
    form = changeKey(form, 'bins', { right: { glass: 'glass' } })
    form = changeKey(form, 'sheet', { right: [''] })
    form = change(form, 'drink', { points: 0 })
    // In what is put in order there is always a right one, so it says nothing.
    form = change(form, 'alarm', { points: undefined })
    expect(doubtsOfScore(form)).toEqual([
      {
        what: 'Falta marcar la correcta',
        where:
          'Antes de empezar, «Se derrama un ácido en la mesa. ¿Qué haces primero?». Si se queda así, la corrige una persona.',
        part: 'spill',
        field: 'right-tell',
      },
      {
        what: 'Falta escribir la correcta',
        where: expect.stringContaining('¿Cómo se llama el documento'),
        part: 'sheet',
        field: 'right',
      },
      {
        what: 'Falta marcar la correcta',
        where: expect.stringContaining('¿Dónde se tira cada cosa?'),
        part: 'bins',
        field: 'right-gloves',
      },
      {
        what: 'Tiene respuesta correcta y no tiene puntos',
        where: 'Antes de empezar, «¿Puedes beber agua si la mesa está limpia?». No cuenta para la nota.',
        part: 'drink',
        field: 'worth',
      },
    ])
  })
})

const formula = (text: string) =>
  toCorrect(change(example, 'people', { calculation: { formula: text } } as PartChanges))
describe('what there is to correct, and where', () => {
  test('a questionnaire without points, or with a right answer that nobody can give', () => {
    const without = questionsOf(quiz.pages).reduce(
      (form, { id }) => (id === 'labs' ? form : change(form, id, { points: undefined })),
      quiz,
    )
    expect(toCorrect(without)).toEqual([
      {
        what: 'Es un cuestionario y ninguna pregunta tiene puntos',
        where: 'Pon puntos a alguna, o quita «Es un cuestionario».',
        part: '/quiz',
        field: 'property-first',
      },
    ])
    expect(toCorrect(change(quiz, 'acid', { max: 4 }))).toEqual([
      {
        what: 'Nadie puede dar su respuesta correcta: está fuera de sus límites',
        where: expect.stringContaining('mililitros'),
        part: 'acid',
        field: 'right',
      },
    ])
  })

  test('nothing, in a form that can be published', () => {
    expect(toCorrect(example)).toEqual([])
  })

  test('a form that has just been created', () => {
    const form = newForm(' ')
    expect(toCorrect(form)).toEqual([
      { what: 'No tiene título', where: 'Datos del formulario', field: 'property-first' },
      { what: 'No tiene ninguna pregunta', where: 'Todo el formulario', part: form.pages[0]!.id },
    ])
  })

  test('a question of files, where nothing can be attached', () => {
    const form = structuredClone(example)
    expect(withFiles(form)).toEqual([])
    form.pages[1]!.blocks[0]!.questions.push({ ...newQuestion('file'), id: 'photo', label: 'Foto' })
    expect(withFiles(form)).toEqual([
      { what: 'Pide un fichero, y aquí no se pueden adjuntar', where: 'El préstamo, «Foto»', part: 'photo' },
    ])
  })

  test('how a question is calculated, in the field where it is written', () => {
    expect(formula('')).toMatchObject([
      { what: 'Falta decir cómo se calcula', part: 'people', field: 'formula' },
    ])
    expect(formula('2 *')).toMatchObject([
      { what: expect.stringMatching(/^Está sin terminar/), part: 'people', field: 'formula' },
    ])
  })

  test('a page', () => {
    const [first, ...rest] = example.pages
    const empty = { id: 'empty', title: '', blocks: [] }
    expect(toCorrect({ ...example, pages: [first!, empty, ...rest] })).toEqual([
      { what: 'Le falta el título', where: 'Página 2', part: 'empty', field: 'property-first' },
      { what: 'No tiene ninguna pregunta', where: 'Página 2', part: 'empty' },
    ])
  })

  test.each([
    ['text', { label: '' }, 'Le falta el texto', 'property-first'],
    ['text', { minLength: 9, maxLength: 5 }, 'El mínimo es mayor que el máximo', 'min-length'],
    ['number', { min: 10, max: 5 }, 'El mínimo es mayor que el máximo', 'min'],
    ['date', { min: '2027-02-01', max: '2027-01-01' }, 'La primera fecha es posterior a la última', 'min'],
    ['choice', { options: [] }, 'No tiene opciones', undefined],
    [
      'choice',
      { options: [{ id: 'a', label: '' }] },
      'Una de sus opciones no tiene texto',
      'edited-option-a',
    ],
    [
      'choice',
      { options: ['a', 'b'].map((id) => ({ id, label: 'Norte' })) },
      'La opción «Norte» está repetida',
      'edited-option-b',
    ],
    ['matrix', { rows: [], options: [{ id: 'a', label: 'Sí' }] }, 'No tiene filas', undefined],
    ['matrix', { rows: [{ id: 'a', label: 'El aula' }], options: [] }, 'No tiene opciones', undefined],
    [
      'matrix',
      { rows: [{ id: 'a', label: '' }], options: [{ id: 'a', label: 'Sí' }] },
      'Una de sus filas no tiene texto',
      'edited-row-a',
    ],
    [
      'matrix',
      {
        rows: [{ id: 'a', label: 'El aula' }],
        options: Array.from({ length: 8 }, (_, id) => ({ id: `${id}`, label: `${id}` })),
      },
      'Tiene más de siete opciones, y no caben',
      undefined,
    ],
    [
      'choices',
      { options: [{ id: 'a', label: 'Norte' }], minChoices: 2 },
      'Pide marcar más opciones de las que tiene',
      'min-choices',
    ],
  ] as const)('a question of %s with %j', (type, changes, what, field) => {
    const form = newForm('Título')
    const question = { ...newQuestion(type), label: 'Pregunta', ...changes }
    const block = form.pages[0]!.blocks[0]!
    block.questions = [question as (typeof block.questions)[number]]
    const where = `«${question.label || 'Pregunta sin texto'}»`
    expect(toCorrect(form)).toEqual([{ what, where, part: question.id, ...(field && { field }) }])
  })

  test('an image that does not say what is seen, in a question or in a block', () => {
    const image = { sha256: 'a'.repeat(64), width: 800, height: 600 }
    const [what, field] = ['No dice qué se ve en su imagen', 'image-alt']
    expect(toCorrect(change(example, 'people', { image }))).toEqual([
      { what, where: 'El préstamo, «¿Cuántas personas participan?»', part: 'people', field },
    ])
    expect(toCorrect(change(example, 'activity', { image }))).toEqual([
      { what, where: 'El préstamo, bloque «La actividad»', part: 'activity', field },
    ])
    expect(toCorrect(change(example, 'activity', { image: { ...image, decorative: true } }))).toEqual([])
  })

  test('a document that does not say what it is, and too many of them', () => {
    const documents = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ ...model, id }))
    const [where, part] = ['El préstamo, «¿Cuántas personas participan?»', 'people']
    expect(
      toCorrect(change(example, part, { documents: [documents[0]!, { ...documents[1]!, title: ' ' }] })),
    ).toEqual([{ what: 'Uno de sus documentos no dice qué es', where, part, field: 'document-b' }])
    expect(toCorrect(change(example, part, { documents }))).toEqual([
      { what: 'Tiene más de 5 documentos', where, part, field: 'document-f' },
    ])
    expect(toCorrect(change(example, 'activity', { documents }))).toMatchObject([
      { where: 'El préstamo, bloque «La actividad»', part: 'activity' },
    ])
  })

  test('a video that does not say where it is, or what it is about', () => {
    const video = { url: 'video.example.org/a', title: '' }
    expect(toCorrect(change(example, 'people', { video }))).toMatchObject([
      {
        what: 'A su vídeo le falta la dirección, o no empieza por «https://»',
        part: 'people',
        field: 'video-url',
      },
      { what: 'No dice de qué trata su vídeo', part: 'people', field: 'video-title' },
    ])
  })

  test('with the name of its page, if it has one', () => {
    const [{ where }] = toCorrect(change(example, 'people', { label: '' })) as [{ where: string }]
    expect(where).toBe('El préstamo, «Pregunta sin texto»')
  })
})

describe('what changes for who answers', () => {
  const question = { ...newQuestion('text'), label: 'Aula' }

  test('questions that are new, and that go away', () => {
    const after = remove(addInside(example, 'activity', question), 'people')
    expect(changesOf(example, after, 0)).toMatchObject([
      { kind: 'Nueva', name: '«Aula»', detail: '' },
      { kind: 'Se quita', name: '«¿Cuántas personas participan?»', detail: '' },
    ])
    // What happens with the submissions is only said if there are some.
    expect(changesOf(example, after, 3).map(({ detail }) => detail)).toEqual([
      'saldrá sin responder en las respuestas que ya tienes.',
      'Lo que ya te respondieron se conserva.',
    ])
  })

  test('all that is different in a question', () => {
    const changed = change(example, 'people', { label: 'Personas', required: false, help: 'Más o menos.' })
    expect(changesOf(example, changed, 0)).toMatchObject([
      {
        kind: 'Cambia',
        name: '«Personas»',
        detail: 'antes decía «¿Cuántas personas participan?»; ya no es obligatoria; cambia su ayuda.',
      },
    ])
  })

  test('that it is only required with some answers', () => {
    const requiredIf = { question: 'activity', answered: true }
    const changed = change(example, 'people', { required: undefined, requiredIf })
    const [{ detail }] = changesOf(example, changed, 0) as [{ detail: string }]
    expect(detail).toBe('es obligatoria sólo con algunas respuestas a otra pregunta.')
  })

  test('how it is calculated', () => {
    const calculation = { formula: '2 * 3' }
    const [{ detail }] = changesOf(
      example,
      change(example, 'people', { calculation, required: undefined } as PartChanges),
      0,
    ) as [{ detail: string }]
    expect(detail).toBe('ya no es obligatoria; cambia cómo se calcula.')
  })

  test('an image', () => {
    const image = { sha256: 'a'.repeat(64), width: 800, height: 600, alt: 'Un plano' }
    const [{ detail }] = changesOf(example, change(example, 'people', { image }), 0) as [{ detail: string }]
    expect(detail).toBe('cambia su imagen.')
  })

  test('a document', () => {
    const [{ detail }] = changesOf(example, change(example, 'people', { documents: [model] }), 0) as [
      { detail: string },
    ]
    expect(detail).toBe('cambian sus documentos.')
  })

  test('a video', () => {
    const video = { url: 'https://video.example.org/a', title: 'Un paseo' }
    const [{ detail }] = changesOf(example, change(example, 'people', { video }), 0) as [{ detail: string }]
    expect(detail).toBe('cambia su vídeo.')
  })

  test('the options', () => {
    const before = newForm('Título')
    const options = ['Norte', 'Sur'].map((label) => ({ ...newOption(), label }))
    const choice = { ...newQuestion('choice'), label: 'Lugar', options }
    before.pages[0]!.blocks[0]!.questions = [choice]
    const detailWith = (...labels: string[]) => {
      const kept = options.filter(({ label }) => labels.includes(label))
      const added = labels
        .filter((label) => !options.some((option) => option.label === label))
        .map((label) => ({ ...newOption(), label }))
      return changesOf(before, change(before, choice.id, { options: [...kept, ...added] }), 0)[0]!.detail
    }
    expect(detailWith('Norte', 'Sur', 'Este')).toBe('tiene una opción más, «Este».')
    expect(detailWith('Norte', 'Sur', 'Este', 'Oeste')).toBe('tiene 2 opciones más.')
    expect(detailWith('Sur')).toBe('ya no tiene la opción «Norte».')
    expect(detailWith('Norte', 'Este')).toBe('tiene una opción más, «Este»; ya no tiene la opción «Sur».')
  })

  test('what is not in a question', () => {
    expect(changesOf(example, changeForm(example, { title: 'Otro' }), 0)).toMatchObject([
      { kind: 'Cambia', name: 'Los datos del formulario', detail: '' },
    ])
  })
})

const problemOf = (written: string) => (readFile(written) as { problem: string }).problem

describe('what changes in a questionnaire', () => {
  test('the points and the right answer of a question', () => {
    const after = changeKey(change(quiz, 'spill', { points: 1.5 }), 'spill', { right: ['water'] })
    expect(changesOf(quiz, after, 0)).toEqual([
      {
        id: 'spill',
        kind: 'Cambia',
        name: '«Se derrama un ácido en la mesa. ¿Qué haces primero?»',
        detail: 'vale 1,5\u00a0puntos; cambia su respuesta correcta, o lo que se dice de ella.',
      },
    ])
    const [change0] = changesOf(quiz, change(quiz, 'drink', { points: 0 }), 0)
    expect(change0!.detail).toBe('ya no tiene puntos.')
  })

  test('that it is one, once and not in each question', () => {
    const plain = { ...quiz, quiz: false }
    expect(changesOf(plain, quiz, 0)).toMatchObject([{ name: 'Pasa a ser un cuestionario' }])
    expect(changesOf(quiz, plain, 0)).toMatchObject([{ name: 'Deja de ser un cuestionario' }])
  })
})

/** To download. */
const model = { id: 'model', title: 'El modelo', name: 'modelo.pdf', size: 4, sha256: 'b'.repeat(64) }

describe('a form that comes in a file', () => {
  test('is the one that was written', () => {
    expect(readFile(writeForm(example))).toEqual({ form: example, images: {}, documents: {} })
    const form = change(example, 'people', { documents: [model] })
    const documents = { [model.sha256]: 'data:application/pdf;base64,JVBERg==' }
    expect(readFile(writeForm(form, {}, documents))).toEqual({ form, images: {}, documents })
    expect(problemOf(writeForm(form))).toMatch(/documents\[0\]/)
  })

  test('something that is not a form', () => {
    expect(problemOf(content.slice(0, 200))).toContain('le falta un trozo')
    for (const written of ['{"name": "kaduforms"}', '[]', 'null', '3'])
      expect(problemOf(written)).toBe('Ese fichero no es la definición de un formulario.')
  })

  test('a form that has something wrong: it says what, without a list that does not end', () => {
    expect(problemOf(writeForm({ ...example, title: 3 as unknown as string }))).toBe(
      'Esa definición tiene algo mal escrito. title: tiene que ser un texto.',
    )
    const wrong = { ...example, one: 1, two: 2, three: 3, four: 4, five: 5 }
    expect(problemOf(writeForm(wrong))).toMatch(/ Y 2 cosas más\.$/)
  })

  test('a form of a newer Kadu Forms', () => {
    expect(problemOf(content.replace('"schemaVersion": 1', '"schemaVersion": 99'))).toMatch(
      /^Está escrito con la versión 99 .* Hace falta una versión más nueva de Kadu Forms\.$/,
    )
  })
})
