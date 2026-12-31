import { describe, expect, test } from 'vitest'
import {
  acceptedText,
  acceptOf,
  answerLines,
  cellsOf,
  checkAnswer,
  fileProblem,
  formatSize,
  problemText,
  type Question,
  readForm,
} from '../src/index.ts'

type FileQuestion = Extract<Question, { type: 'file' }>
const question = (properties: Partial<FileQuestion> = {}): FileQuestion => ({
  id: 'letter',
  type: 'file',
  label: 'Carta de aceptación',
  ...properties,
})
const idOf = (last: number) => `0f8b6f5e-5c1a-4f0e-9a52-${`${last}`.padStart(12, '0')}`
const file = (name = 'carta.pdf', size = 1000, last = 1) => ({ id: idOf(last), name, size })

describe('what is kept', () => {
  test('its identifier, its name and its size, and nothing else', () => {
    expect(checkAnswer(question(), [{ ...file(), until: '2027-01-07', path: '/etc' }])).toEqual({
      answer: [file()],
    })
  })

  test('without files, it has no answer', () => {
    expect(checkAnswer(question(), [])).toEqual({})
    expect(checkAnswer(question({ required: true }), [])).toEqual({ problem: { code: 'missing' } })
  })

  test('it is read by their names', () => {
    const several = question({ maxFiles: 3 })
    const answer = [file('a.pdf'), file('b, c.pdf', 1, 2)]
    expect(answerLines(several, answer)).toEqual(['a.pdf', 'b, c.pdf'])
    expect(cellsOf(several, answer)).toEqual(['a.pdf / b, c.pdf'])
  })
})

const said = (properties: Partial<FileQuestion>, name: string, size = 1000, limit?: number) => {
  const asked = question(properties)
  const problem = fileProblem(asked, { name, size }, limit)
  return problem && problemText(problem, asked)
}

describe('what is refused', () => {
  test.each([
    ['what is not a file', ['carta.pdf']],
    ['an identifier of another kind', [{ ...file(), id: '../1' }]],
    ['without its size', [{ id: idOf(1), name: 'a.pdf' }]],
    ['a text', 'carta.pdf'],
    ['the same one twice', [file(), file()]],
  ])('%s', (_, value) => {
    expect(checkAnswer(question({ maxFiles: 5 }), value)).toEqual({ problem: { code: 'wrong-kind' } })
  })

  test('more than what is asked for', () => {
    const two = [file(), file('b.pdf', 1, 2)]
    const { problem } = checkAnswer(question(), two)
    expect(problemText(problem!, question())).toBe('Adjunta como mucho 1 fichero.')
    expect(checkAnswer(question({ maxFiles: 2 }), two)).toEqual({ answer: two })
  })

  test('of a kind that is not one of the ones that are asked for', () => {
    expect(said({ kinds: ['pdf', 'image'] }, 'carta.docx')).toBe('Aquí sólo valen PDF e imágenes.')
    expect(said({ kinds: ['pdf'] }, 'carta')).toBe('Aquí sólo valen PDF.')
    expect(said({ kinds: ['pdf', 'image'] }, 'FOTO.JPG')).toBeUndefined()
    expect(said({}, 'datos.sav')).toBeUndefined()
  })

  test('a program, although any kind is accepted', () => {
    expect(said({}, 'notas.pdf.EXE')).toMatch('Los programas no se admiten.')
  })

  test('one that is too heavy, for the question or for the installation', () => {
    expect(said({}, 'a.pdf', 10_000_000)).toBeUndefined()
    expect(said({}, 'a.pdf', 10_000_001)).toBe('El máximo son 10 MB.')
    expect(said({ maxSize: 100 }, 'a.pdf', 50_000_001, 50)).toBe('El máximo son 50 MB.')
  })

  test('one with nothing inside', () => {
    expect(said({}, 'a.pdf', 0)).toBe('Está vacío.')
  })
})

describe('what is said before choosing', () => {
  test.each<[Partial<FileQuestion>, string]>([
    [{ kinds: ['pdf'] }, 'Un PDF, de 10 MB como máximo.'],
    [{ kinds: ['image', 'pdf'], maxSize: 5 }, 'Un PDF o una imagen, de 5 MB como máximo.'],
    [{}, 'Un fichero de cualquier tipo, de 10 MB como máximo.'],
    [{ kinds: [] }, 'Un fichero de cualquier tipo, de 10 MB como máximo.'],
    [{ kinds: ['image'], maxFiles: 5 }, 'Hasta 5 imágenes, de 10 MB como máximo cada una.'],
    [
      { kinds: ['pdf', 'image'], maxFiles: 3 },
      'Hasta 3 ficheros. PDF o imagen, de 10 MB como máximo cada uno.',
    ],
    [{ maxFiles: 2, maxSize: 100 }, 'Hasta 2 ficheros de cualquier tipo, de 50 MB como máximo cada uno.'],
  ])('%o', (properties, expected) => {
    expect(acceptedText(question(properties), 50)).toBe(expected)
  })

  test('the window to choose them only offers the ones that are accepted', () => {
    expect(acceptOf(question({ kinds: ['pdf', 'archive'] }))).toBe('.pdf,.zip,.7z,.rar,.tar,.gz,.tgz')
    expect(acceptOf(question())).toBeUndefined()
  })
})

test.each([
  [0, '0 bytes'],
  [999, '999 bytes'],
  [318_400, '318 kB'],
  [999_600, '1 MB'],
  [1_240_000, '1,2 MB'],
  [212_300_000, '212 MB'],
])('%i bytes are %s', (bytes, expected) => {
  expect(formatSize(bytes)).toBe(expected)
})

test('a definition with a kind that does not exist', () => {
  const page = {
    id: 'p',
    title: '',
    blocks: [{ id: 'b', questions: [question({ kinds: ['pdf', 'word'] })] }],
  }
  expect(readForm({ schemaVersion: 1, language: 'es', title: 'A', pages: [page] })).toEqual({
    mistakes: [{ path: 'pages[0].blocks[0].questions[0].kinds[1]', code: 'wrong-value', detail: 'kinds' }],
  })
})
