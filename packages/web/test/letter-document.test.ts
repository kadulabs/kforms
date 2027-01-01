import { type Form, newForm, newQuestion, type Question } from '@kaduforms/core'
import { describe, expect, test, vi } from 'vitest'
import { gapsIn } from '../src/document/gaps.ts'
import { readLetter } from '../src/document/read-document.ts'
import { aFile, aPdf, aWord, control, paragraph, table } from './a-document.ts'

// A document that somebody already has, as one that the form writes.

// Here there is no address to load it from: Node knows where it is.
vi.mock('../src/document/pdf-worker.ts', () => ({ pdfWorker: '' }))
// The reader of PDF says that it could not draw them. Nobody asks it to.
vi.spyOn(console, 'warn').mockImplementation(() => {})

const ask = (type: Question['type'], id: string, label: string, more = {}) =>
  ({ ...newQuestion(type), id, label, ...more }) as Question
const form: Form = {
  ...newForm('Ayudas para una estancia'),
  request: true,
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'all',
          questions: [
            ask('text', 'name', 'Nombre y apellidos'),
            ask('identity', 'identity', 'DNI, NIE o pasaporte'),
            ask('email', 'mail', 'Correo'),
            ask('text', 'centre', 'Universidad o centro de destino'),
            ask('text', 'country', 'País'),
            ask('date', 'start', 'Primer día'),
            ask('date', 'last', 'Último día'),
            ask('number', 'weeks', '¿Cuántas semanas?'),
          ],
        },
      ],
    },
  ],
  team: {
    id: 'team',
    title: '',
    blocks: [
      {
        id: 'office',
        questions: [
          ask('text', 'file', 'Número de expediente'),
          ask('number', 'granted', 'Importe concedido', { unit: '€' }),
        ],
      },
    ],
  },
}

const read = async (file: File, from = form) => {
  const found = await readLetter(file, from, { signal: new AbortController().signal, onProgress() {} })
  if ('problem' in found) throw new Error(found.problem)
  return { ...found.letter, data: found.data }
}
const word = (...blocks: string[]) => read(aFile('permiso_2027.docx', aWord(...blocks)))
/** Only what a line says. */
const line = async (text: string) => (await word(paragraph(text))).text

test.each([
  ['Nombre: ____', ['____']],
  ['____ y ________', ['____', '________']],
  ['a __ de ________ de 20__', ['__ de ________ de 20__']],
  ['el __/__/____ y el XX/XX/XXXX', ['__/__/____', 'XX/XX/XXXX']],
  ['[NOMBRE], {{dni}}, <<centro>> y <país>', ['[NOMBRE]', '{{dni}}', '<<centro>>', '<país>']],
  ['son XXX €, del siglo XX [1] y [...]', ['XXX']],
  ['el 3 de mayo de 2027, 15/03/2027', []],
])('in «%s» there is %o to fill in', (text, gaps) => {
  expect(gapsIn(text).map(({ from, to }) => text.slice(from, to))).toEqual(gaps)
})

const field = (type: string) => `<w:r><w:fldChar w:fldCharType="${type}"/></w:r>`

describe('what goes in each gap', () => {
  test.each([
    // By what goes before it.
    ['Nombre: ____', 'Nombre: {name}'],
    ['D./Dña. ____, con DNI ____, tiene permiso', 'D./Dña. {name}, con DNI {identity}, tiene permiso'],
    ['Don/Doña ____', 'Don/Doña {name}'],
    ['D/Dª ____', 'D/Dª {name}'],
    ['el Sr./Sra. ____', 'el Sr./Sra. {name}'],
    ['La persona solicitante, ____, acepta', 'La persona solicitante, {name}, acepta'],
    ['El/la alumno/a ____ irá a ____', 'El/la alumno/a {name} irá a ____'],
    ['con D.N.I. n.º ____', 'con D.N.I. n.º {identity}'],
    ['País: ____ Correo electrónico: ____', 'País: {country} Correo electrónico: {mail}'],
    ['una estancia en la Universidad de ____', 'una estancia en la Universidad de {centre}'],
    ['N.º de expediente ____', 'N.º de expediente {file}'],
    ['del ____ al ____', 'del {start} al {last}'],
    ['desde el __/__/____ hasta el __/__/____', 'desde el {start} hasta el {last}'],
    // By what goes after it.
    ['una ayuda de ____ euros, durante ____ semanas', 'una ayuda de {granted}, durante {weeks} semanas'],
    ['por un importe de XXX €', 'por un importe de {granted}'],
    // By what was written in it.
    ['[NOMBRE Y APELLIDOS], de {País}', '{name}, de {country}'],
    ['{{centro_destino}}', '{centre}'],
    // The day in which it is signed.
    ['En Madrid, a ____ de ____________ de 20__', 'En Madrid, a {$since}'],
    ['firmo este permiso en Madrid a __ de ____ de 20____.', 'firmo este permiso en Madrid a {$since}.'],
    ['Madrid, __/__/____', 'Madrid, {$since}'],
  ])('«%s»', async (said, filled) => {
    expect(await line(said)).toBe(filled)
  })

  test.each([
    ['Firma: ____', 'Firma: ____'],
    // It is who signs it.
    ['D./Dña. ____, Director/a del Servicio', 'D./Dña. ____, Director/a del Servicio'],
    ['Teléfono: ____', 'Teléfono: ____'],
    ['[Nombre del tutor]', '[Nombre del tutor]'],
    ['La fecha es ____', 'La fecha es ____'],
    ['Recibido el __ de ________ de 20__', 'Recibido el __ de ________ de 20__'],
  ])('if it is not clear, nothing: «%s»', async (said, left) => {
    expect(await line(said)).toBe(left)
  })

  test('with several amounts, only the one that is named', async () => {
    const asked = structuredClone(form)
    asked.pages[0]!.blocks[0]!.questions.push(
      ask('number', 'weekly', 'Ayuda por semana', { unit: '€' }),
      ask('number', 'trip', '¿Cuánto cuesta el viaje?', { unit: '€' }),
    )
    const text = ['una ayuda de ____ euros', 'un importe concedido de ____ €', 'durante ____ semanas']
    const found = await read(aFile('a.docx', aWord(...text.map((each) => paragraph(each)))), asked)
    expect(found.text!.split('\n')).toEqual([
      'una ayuda de ____ euros',
      'un importe concedido de {granted}',
      'durante {weeks} semanas',
    ])
  })

  test('without a question of its name, the one of the account', async () => {
    const file = aFile('a.docx', aWord(paragraph('D./D.ª ____, con correo ____')))
    const { text } = await read(file, newForm('Permiso'))
    expect(text).toBe('D./D.ª {$person}, con correo {$email}')
  })
})

describe('what it says', () => {
  test('of Word, with its look, its lists and its title', async () => {
    const found = await word(
      paragraph('Universidad de Ejemplo'),
      paragraph('PERMISO DE SALIDA', { isBold: true }),
      paragraph(''),
      paragraph(''),
      paragraph('El Servicio de Movilidad autoriza a'),
      `<w:p><w:r><w:t xml:space="preserve">D./Dña. </w:t></w:r><w:r><w:rPr><w:b/><w:u w:val="single"/></w:rPr><w:t>____________</w:t></w:r><w:r><w:t>, </w:t></w:r><w:r><w:rPr><w:i/></w:rPr><w:t>si cumple lo de abajo</w:t></w:r><w:r><w:t>.</w:t></w:r></w:p>`,
      paragraph('Condiciones', { style: 'Ttulo1' }),
      paragraph('Traer los billetes', { list: [1, 0] }),
      paragraph('Escribir un informe', { list: [1, 0] }),
      paragraph('a) Uno', {}),
    )
    expect(found.title).toBe('PERMISO DE SALIDA')
    expect(found.text).toBe(
      [
        'Universidad de Ejemplo',
        '',
        'El Servicio de Movilidad autoriza a',
        'D./Dña. {name}, si cumple lo de abajo.',
        '',
        'Condiciones',
        '',
        '1. Traer los billetes',
        '2. Escribir un informe',
        '',
        'a) Uno',
      ].join('\n'),
    )
    const looks = found.format!.text!.map(({ from, to, ...look }) => [found.text!.slice(from, to), look])
    expect(looks).toEqual([
      ['{name}', { bold: true }],
      ['si cumple lo de abajo', { italic: true }],
      ['Condiciones', { bold: true, size: 'large' }],
    ])
    expect(found.data).toBe(1)
  })

  test('a table is a line for each row, and without a title it is the name of the file', async () => {
    const { title, text } = await word(
      paragraph('Con los datos siguientes:'),
      table([
        ['Nombre', ''],
        ['DNI:', '____'],
        ['Teléfono', ''],
        ['', ''],
      ]),
      table([
        ['Curso', 'Horas', 'Nota'],
        ['Latín', '30', '8'],
      ]),
    )
    expect(title).toBe('Permiso 2027')
    expect(text).toBe(
      [
        'Con los datos siguientes:',
        '',
        'Nombre: {name}',
        'DNI: {identity}',
        'Teléfono: ____',
        '',
        'Curso · Horas · Nota',
        'Latín · 30 · 8',
      ].join('\n'),
    )
  })

  test('the fields of a letter that is written for each row of a spreadsheet, and what is filled in with Word', async () => {
    const merged = `<w:p><w:r><w:t xml:space="preserve">Don/Doña </w:t></w:r>${field('begin')}<w:r><w:instrText> MERGEFIELD Nombre_y_apellidos \\* MERGEFORMAT </w:instrText></w:r>${field('separate')}<w:r><w:t>«Nombre»</w:t></w:r>${field('end')}<w:r><w:t xml:space="preserve">, tutor: </w:t></w:r><w:fldSimple w:instr=" MERGEFIELD Tutor "><w:r><w:t>«Tutor»</w:t></w:r></w:fldSimple></w:p>`
    const { text } = await word(
      merged,
      paragraph(`En ${control('<w:alias w:val="País"/><w:showingPlcHdr/>')}`),
      paragraph(`Día ${control('<w:date/>')}`),
    )
    expect(text).toBe('Don/Doña {name}, tutor: [Tutor]\nEn {country}\nDía ____')
  })

  test('of a PDF', async () => {
    const pdf = aPdf({
      texts: [
        [200, 80, 'CERTIFICADO', { size: 16, isBold: true }],
        [60, 130, 'El Servicio de Movilidad certifica que D./Dña. ______________, con documento de'],
        [60, 144, 'identidad ____________, tiene una ayuda de ________ euros para pasar una parte de'],
        [60, 158, 'este curso fuera.'],
      ],
    })
    const { title, text } = await read(aFile('certificado.pdf', pdf))
    expect(title).toBe('CERTIFICADO')
    expect(text).toBe(
      'El Servicio de Movilidad certifica que D./Dña. {name}, con documento de identidad {identity}, tiene una ayuda de {granted} para pasar una parte de este curso fuera.',
    )
  })

  test.each([
    ['with more than what fits', 'Una frase larga. '.repeat(700), 'too-long'],
    ['without letters', ' ', 'scanned'],
  ])('%s, it is said', async (_why, said, problem) => {
    const options = { signal: new AbortController().signal, onProgress() {} }
    expect(await readLetter(aFile('otro.docx', aWord(paragraph(said))), form, options)).toEqual({ problem })
  })

  test('the one that is signed when it is accepted is read then', async () => {
    const signed = aWord(paragraph('En Madrid, a __ de ____ de 20__'))
    expect(await read(aFile('permiso.docx', signed))).toMatchObject({ forStates: ['accepted'] })
    const { request: _request, ...survey } = form
    expect(await read(aFile('permiso.docx', signed), survey)).toMatchObject({
      text: 'En Madrid, a {$sent}',
    })
    expect(await read(aFile('permiso.docx', signed), survey)).not.toHaveProperty('forStates')
  })
})
