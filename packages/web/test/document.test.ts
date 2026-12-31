import { type Form, reviewForm } from '@kaduforms/core'
import { strToU8, zipSync } from 'fflate'
import { describe, expect, test, vi } from 'vitest'
import { kinds, toForm } from '../src/document/guess.ts'
import { kindOf, readDocument, type Reading } from '../src/document/read-document.ts'
import { aFile, aPdf, aWord, control, paragraph, type PdfPage, table } from './a-document.ts'

// Here there is no address to load it from: Node knows where it is.
vi.mock('../src/document/pdf-worker.ts', () => ({ pdfWorker: '' }))
// The reader of PDF says that it could not draw them. Nobody asks it to.
vi.spyOn(console, 'warn').mockImplementation(() => {})

const read = (file: File, onProgress: (progress: object) => void = () => {}): Promise<Reading> =>
  readDocument(file, { signal: new AbortController().signal, onProgress })

/** What each question is, with its options. */
async function guessesOf(file: File): Promise<string[]> {
  const result = await read(file)
  if (!('understood' in result)) return [JSON.stringify(result)]
  const { title, parts } = result.understood
  return [
    `= ${title}`,
    ...parts.flatMap((part) => [
      ...(part.title ? [`# ${part.title}`] : []),
      ...part.guesses.map(({ kind, label, options = [], rows = [] }) =>
        [
          kind,
          label,
          rows.length > 0 && `[${rows.join(' · ')}]`,
          options.length > 0 && `<${options.map((option) => option.label).join(' · ')}>`,
        ]
          .filter(Boolean)
          .join(' '),
      ),
    ]),
  ]
}

const word = (...blocks: string[]) => guessesOf(aFile('encuesta.docx', aWord(...blocks)))

describe('a document of Word', () => {
  test('its titles, the numbers that Word puts by itself and its tables', async () => {
    expect(
      await word(
        paragraph('El comedor & tú', { style: 'Ttulo' }),
        paragraph('Sobre ti', { style: 'Ttulo1' }),
        paragraph('¿Qué comes?', { list: [1, 0] }),
        paragraph('Menú', { list: [1, 1] }),
        paragraph('Bocadillo', { list: [1, 1] }),
        paragraph('¿Cuándo? Marca todos los que quieras', { list: [1, 0] }),
        paragraph('El lunes', { list: [2, 0] }),
        paragraph('El martes', { list: [2, 0] }),
        paragraph('Di si estás de acuerdo:', { list: [1, 0] }),
        table([
          ['', 'Sí', 'A veces', 'No'],
          ['Es barato', '☐', '☐', '☐'],
          ['Hay sitio', '☐', '☐', '☐'],
        ]),
      ),
    ).toEqual([
      '= El comedor & tú',
      '# Sobre ti',
      'choice ¿Qué comes? <Menú · Bocadillo>',
      'choices ¿Cuándo? Marca todos los que quieras <El lunes · El martes>',
      'matrix Di si estás de acuerdo [Es barato · Hay sitio] <Sí · A veces · No>',
    ])
  })

  test('the controls of one that is filled in with Word', async () => {
    const list = ['Norte', 'Sur'].map((name) => `<w:listItem w:displayText="${name}" w:value="${name}"/>`)
    expect(
      await word(
        paragraph('Inscripción', { isBold: true }),
        paragraph(`Nombre: ${control('<w:showingPlcHdr/><w:text/>')}`),
        paragraph(`Campus: ${control(`<w:dropDownList>${list.join('')}</w:dropDownList>`, 'Norte')}`),
        paragraph(`Día de la visita: ${control('<w:date/>', '3/2/2027')}`),
        paragraph('¿Qué necesitas?'),
        paragraph(`${control('<w14:checkbox/>', '☐')} Rampa`),
        paragraph(`${control('<w14:checkbox/>', '☐')} Intérprete`),
      ),
    ).toEqual([
      '= Inscripción',
      'text Nombre',
      'choice Campus <Norte · Sur>',
      'date Día de la visita',
      'choice ¿Qué necesitas? <Rampa · Intérprete>',
    ])
  })

  test('what somebody has deleted, with changes to be accepted, is not in it', async () => {
    const changed =
      '<w:del><w:r><w:delText>antes</w:delText></w:r></w:del><w:ins><w:r><w:t>ahora?</w:t></w:r></w:ins>'
    expect(await word(paragraph(`¿Dónde comes ${changed}`))).toEqual([
      '= Encuesta',
      'long-text ¿Dónde comes ahora?',
    ])
  })
})

const pdf = (...pages: PdfPage[]) => guessesOf(aFile('encuesta.pdf', aPdf(...pages)))

const page = (number: number, questions: string[]): PdfPage => ({
  texts: [
    [60, 30, 'Servicio de Biblioteca'],
    ...questions.map((text, at) => [60, 100 + at * 40, text] as [number, number, string]),
    [280, 810, `Página ${number} de 3`],
  ],
})

describe('a PDF', () => {
  test('its titles by the size of their letters, and its columns by where they are', async () => {
    expect(
      await pdf({
        texts: [
          [60, 60, 'Encuesta del comedor', { size: 20, isBold: true }],
          [60, 100, 'Sobre ti', { size: 14, isBold: true }],
          [60, 130, '1. ¿Qué comes casi todos los días, contando también los que sólo vienes a'],
          [60, 144, 'estudiar a la biblioteca?'],
          [72, 160, 'a) Menú'],
          [72, 174, 'b) Bocadillo'],
          [60, 200, '2. ¿Hasta qué punto estás de acuerdo?'],
          [250, 220, 'Nada'],
          [330, 220, 'Algo'],
          [410, 220, 'Mucho'],
          [60, 236, 'Es barato'],
          [60, 252, 'Hay sitio'],
          [60, 280, '3. Observaciones'],
        ],
      }),
    ).toEqual([
      '= Encuesta del comedor',
      '# Sobre ti',
      'choice ¿Qué comes casi todos los días, contando también los que sólo vienes a estudiar a la biblioteca? <Menú · Bocadillo>',
      'matrix ¿Hasta qué punto estás de acuerdo? [Es barato · Hay sitio] <Nada · Algo · Mucho>',
      'long-text Observaciones',
    ])
  })

  test('what is above and under every page is not of the form', async () => {
    // The first time, it can be the name of who asks: it goes under the title.
    expect(
      await pdf(
        page(1, ['Encuesta de acogida', '1. ¿Cómo te llamas?', '2. ¿Dónde estudias?']),
        page(2, ['3. ¿Cuántos años tienes?']),
        page(3, ['4. ¿Qué mejorarías?']),
      ),
    ).toEqual([
      '= Encuesta de acogida',
      'long-text ¿Cómo te llamas?',
      'long-text ¿Dónde estudias?',
      'number ¿Cuántos años tienes?',
      'long-text ¿Qué mejorarías?',
    ])
  })

  test('the fields of one that can be filled in', async () => {
    expect(
      await pdf({
        texts: [
          [60, 60, 'Solicitud de sala', { size: 18, isBold: true }],
          [60, 100, 'Nombre'],
          [60, 130, 'Campus'],
          [60, 160, '¿Qué necesitas?'],
          [80, 180, 'Proyector'],
          [80, 200, 'Micrófono'],
          [60, 230, 'Motivo'],
        ],
        fields: [
          [130, 100, 200, 'text'],
          [130, 130, 200, 'list', ['Norte', 'Sur']],
          [62, 180, 10, 'square'],
          [62, 200, 10, 'square'],
          [130, 230, 300, 'long-text'],
        ],
      }),
    ).toEqual([
      '= Solicitud de sala',
      'text Nombre',
      'choice Campus <Norte · Sur>',
      'choice ¿Qué necesitas? <Proyector · Micrófono>',
      'long-text Motivo',
    ])
  })

  test('it says which page it is reading', async () => {
    const seen: object[] = []
    const file = aFile('dos.pdf', aPdf({ texts: [[60, 60, '1. ¿Qué tal estás?']] }, { texts: [] }))
    await read(file, (progress) => seen.push(progress))
    expect(seen).toEqual([
      { page: 1, pages: 2 },
      { page: 2, pages: 2 },
    ])
  })
})

describe('what cannot be read, and why', () => {
  const old = Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0])
  const locked = new Uint8Array([
    ...old,
    ...[...'EncryptedPackage'].flatMap((letter) => [letter.codePointAt(0)!, 0]),
  ])

  test.each([
    ['it is too heavy', new Uint8Array(10_000_001), 'too-heavy'],
    ['it is a photo', Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]), 'other-kind'],
    ['it is empty', new Uint8Array(), 'other-kind'],
    ['it is of Word before 2007', old, 'old-word'],
    ['it is of Word and has a password', locked, 'password'],
    ['it is a spreadsheet', zipSync({ 'xl/workbook.xml': strToU8('<workbook/>') }), 'other-kind'],
    ['it is a half of a document of Word', aWord(paragraph('¿Qué?')).subarray(0, 300), 'broken'],
    ['it only begins as a PDF', '%PDF-1.7 and nothing else', 'broken'],
    ['its pages have nothing to read', aPdf({ texts: [] }, { texts: [[10, 10, '2']] }), 'scanned'],
    ['it asks nothing', aWord(paragraph('Acta de la reunión.')), 'no-questions'],
  ])('%s', async (_, content, problem) => {
    expect(await read(aFile('algo.docx', content))).toEqual({ problem })
  })

  test('the definition of a form is one of the things that somebody can choose', () => {
    expect(kindOf(strToU8('\uFEFF{ "title": "Una encuesta" }'))).toBe('definition')
  })

  test('who cancels it hears nothing else', async () => {
    const stop = new AbortController()
    const file = aFile('dos.pdf', aPdf({ texts: [[60, 60, '1. ¿Qué tal?']] }, { texts: [] }))
    const reading = readDocument(file, { signal: stop.signal, onProgress: () => stop.abort() })
    await expect(reading).rejects.toThrow('aborted')
  })
})

const shape = ({ title, description, pages }: Form) => ({
  title,
  description,
  blocks: pages.flatMap(({ blocks }) =>
    blocks.map((block) => [block.title, block.description, block.questions.map(({ label }) => label)]),
  ),
})

describe('the form that comes out of it', () => {
  const parts = [
    {
      title: 'Sobre ti',
      guesses: [
        { kind: 'note' as const, label: 'Piensa en el último mes.' },
        ...kinds.filter((kind) => kind !== 'note').map((kind) => ({ kind, label: `Una de ${kind}` })),
        { kind: 'note' as const, label: 'Ya queda poco.' },
        { kind: 'text' as const, label: 'La última' },
      ],
    },
  ]

  test('each title begins a block, and so does what is only read', () => {
    const form = toForm({ title: 'Encuesta', description: 'Es anónima.', parts })
    const names = kinds.filter((kind) => kind !== 'note').map((kind) => `Una de ${kind}`)
    expect(shape(form)).toEqual({
      title: 'Encuesta',
      description: 'Es anónima.',
      blocks: [
        ['Sobre ti', 'Piensa en el último mes.', names],
        [undefined, 'Ya queda poco.', ['La última']],
      ],
    })
  })

  test('what the document says goes to it, and what it does not say stays as in a new one', () => {
    const [option, other] = [{ label: 'Menú' }, { label: 'Otro', asksWhich: true }]
    const form = toForm({
      title: 'Encuesta',
      parts: [
        {
          title: '',
          guesses: [
            {
              kind: 'choices',
              label: 'Comidas',
              options: [option, option, other],
              most: 2,
              isRequired: true,
            },
            { kind: 'rating', label: 'Nota', scale: { min: 1, max: 7, low: 'Mal', high: 'Bien' } },
            { kind: 'number', label: 'Días', scale: { min: 0, max: 5 } },
            { kind: 'matrix', label: 'Frases', rows: ['Una'], options: [option, other] },
            { kind: 'long-text', label: 'Más', help: 'Lo que quieras.' },
            { kind: 'identity', label: 'DNI, NIE o pasaporte' },
            { kind: 'identity', label: 'DNI' },
          ],
        },
      ],
    })
    const [choices, rating, number, matrix, long, anybody, resident] = form.pages[0]!.blocks[0]!.questions
    expect(choices).toMatchObject({
      required: true,
      maxChoices: 2,
      options: [{ label: 'Menú' }, { label: 'Menú' }, { label: 'Otro', asksWhich: true }],
    })
    expect(rating).toMatchObject({ levels: 7, symbol: 'number', lowLabel: 'Mal', highLabel: 'Bien' })
    expect(number).toMatchObject({ min: 0, max: 5 })
    expect(matrix).toMatchObject({
      rows: [{ label: 'Una' }],
      options: [{ label: 'Menú' }, { label: 'Otro' }],
    })
    expect(long).toMatchObject({ multiline: true, help: 'Lo que quieras.' })
    expect(anybody).toMatchObject({ type: 'identity', passport: true })
    expect(resident).not.toHaveProperty('passport')
  })

  test('a text that is too long goes under the question', () => {
    const long = 'Explica todo lo que ha pasado, con calma. '.repeat(20)
    const { questions } = toForm({
      title: 'x'.repeat(600),
      parts: [{ title: '', guesses: [{ kind: 'text', label: `${long}¿Qué hiciste?` }] }],
    }).pages[0]!.blocks[0]!
    expect(questions[0]).toMatchObject({ label: '¿Qué hiciste?', help: long.trim() })
  })

  test('nothing in it is wrong, if the document says what is needed', async () => {
    const result = await read(
      aFile(
        'encuesta.docx',
        aWord(
          paragraph('1. ¿Qué comes?'),
          paragraph('a) Menú'),
          paragraph('b) Bocadillo'),
          paragraph('2. ¿Cómo valoras el precio, del 1 al 5?'),
          paragraph('3. Nombre: ______'),
        ),
      ),
    )
    expect('understood' in result && reviewForm(toForm(result.understood))).toEqual([])
  })
})
